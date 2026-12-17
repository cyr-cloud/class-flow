// 그림 주소 고정(PERF-01, 2026-12-17 사용자 「만들어」): Supabase 전송량 초과의 원인이 「주소가 서버마다 · 2시간마다 바뀌어
// 브라우저가 같은 그림을 매번 다시 받는 것」이라, 서명 주소를 묶음으로 나눠 모든 서버가 같이 쓰는 저장소에 일주일쯤 둔다.
// · 묶음은 경로 글자로 정해져서(해시 % BUCKETS) 그림을 새로 더해도 그 그림이 든 묶음 하나만 주소가 바뀐다.
// · 저장소가 고장 나면 예전처럼 그 자리에서 바로 서명한다(마을은 열려야 한다).
/** 서명 주소가 살아 있는 시간(초) */
export const SIGN_TTL = 60 * 60 * 24 * 8;
/** 같이 쓰는 저장소에서 새로 만들 때(초). TTL보다 이틀 짧다 */
export const SIGN_KEEP = 60 * 60 * 24 * 6;
/** 이보다 오래된 주소는 곧 죽으므로 쓰지 않고 바로 새로 서명한다(밀리초) */
export const SIGN_MAX_AGE = 1000 * 60 * 60 * 24 * 7;
export const BUCKETS = 32;

export type Pair = [path: string, url: string];
export interface Signed { at: number; urls: Pair[] }
/** 경로들을 서명해 [경로, 주소]로 돌려준다. 저장소에 없는 경로는 빠진다. 요청이 실패하면 던진다 */
export type Signer = (paths: string[]) => Promise<Pair[]>;
/** 열쇠가 같으면 모든 서버가 같은 값을 받는 저장소. make는 값이 없을 때만 불린다 */
export type Shared = (key: string[], make: () => Promise<Signed>) => Promise<Signed>;

/** 글자를 고르게 흩는 작은 해시(FNV-1a, 32비트) */
export function hash(text: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) { h ^= text.charCodeAt(i); h = Math.imul(h, 0x01000193); }
  return h >>> 0;
}

/** 경로를 묶음으로 나눈다. 같은 경로는 언제나 같은 묶음, 묶음 안은 글자순 */
export function split(paths: readonly string[], buckets = BUCKETS): string[][] {
  const out: string[][] = Array.from({ length: buckets }, () => []);
  for (const p of new Set(paths)) out[hash(p) % buckets].push(p);
  return out.map((b) => b.sort());
}

/** 묶음마다 같이 쓰는 저장소에서 꺼내고, 없거나 낡았거나 저장소가 고장 났으면 그 자리에서 서명한다 */
export async function stableSigned(paths: readonly string[], sign: Signer, shared: Shared, now = Date.now()): Promise<Pair[]> {
  const groups = split(paths).filter((g) => g.length);
  const fresh = async (g: string[]): Promise<Signed> => ({ at: Date.now(), urls: await sign(g) });
  const parts = await Promise.all(groups.map(async (g, i) => {
    let got: Signed | null = null;
    try { got = await shared(['v1', String(i), String(hash(g.join('\n'))), String(g.length)], () => fresh(g)); } catch { got = null; }
    const ok = got && Array.isArray(got.urls) && now - got.at < SIGN_MAX_AGE && now >= got.at - 60_000;
    const urls = (ok ? got! : await fresh(g)).urls;
    // 저장소에 없어서 빠졌던 그림은 그것만 다시 서명해 본다(나중에 올린 그림이 6일 동안 안 보이지 않게). 여전히 없으면 그대로 둔다
    const have = new Set(urls.map(([p]) => p)), missing = g.filter((p) => !have.has(p));
    if (!ok || !missing.length) return urls;
    return [...urls, ...await sign(missing).catch((): Pair[] => [])];
  }));
  return parts.flat();
}
