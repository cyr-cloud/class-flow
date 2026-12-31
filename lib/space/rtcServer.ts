// Cloudflare 중계(팀 통화 GAME-357, 강의 방송 CLS-144)에 대신 말해 주는 곳. 비밀 키는 서버 밖으로 나가지 않고, 소리와 화면은 여기를 지나지 않는다.
const API = 'https://rtc.live.cloudflare.com/v1/apps';
export type Track = { mid?: string; trackName?: string; errorCode?: string };
export const rtcReady = () => !!process.env.CF_REALTIME_APP_ID && !!process.env.CF_REALTIME_APP_SECRET;
export async function rtc(path: string, method: string, body?: unknown): Promise<Record<string, unknown>> {
  const r = await fetch(`${API}/${process.env.CF_REALTIME_APP_ID}/${path}`, { method, headers: { authorization: `Bearer ${process.env.CF_REALTIME_APP_SECRET}`, 'content-type': 'application/json' }, body: body === undefined ? undefined : JSON.stringify(body), signal: AbortSignal.timeout(12_000), cache: 'no-store' });
  const j = await r.json().catch(() => ({})) as Record<string, unknown>;
  // 한동안 아무것도 안 오가면 중계가 연결을 닫는다(410). 화면이 새로 만들어 잇는다
  if (!r.ok || j.errorCode) throw Error(r.status === 410 ? '닫힌 연결' : `중계 ${r.status} ${String(j.errorCode ?? '')}`);
  return j;
}
export const sdpOk = (s: unknown): s is string => typeof s === 'string' && s.length > 10 && s.length < 200_000;
export const midOk = (m: unknown): m is string => typeof m === 'string' && /^[\w-]{1,16}$/.test(m);
export const sessionOk = (s: unknown): s is string => typeof s === 'string' && /^[\w-]{16,80}$/.test(s);
export const turnOk = (n: unknown): n is number => Number.isInteger(n) && (n as number) > 0 && (n as number) < 1e6;
