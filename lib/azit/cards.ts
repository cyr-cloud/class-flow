import { AZIT_URL } from './model.ts';

// 유코의 아지트 prompts.json의 카드 정보 (GAL-13): 날짜, 이달의 추천, 유코 그림, 유코의 결과. 두 사이트가 같은 순서와 그림을 보여 주는 데 쓴다.
export interface PromptSample { kind: 'image' | 'video' | 'text'; image: string | null; href: string }
export interface PromptCard { code: string; date: string; pick: boolean; needs: string; art: string | null; sample: PromptSample | null }

// 아지트 안의 그림과 결과 주소만 받는다
const asset = (v: unknown, ok: RegExp) => (typeof v === 'string' && ok.test(v) ? AZIT_URL + v : null);
const IMAGE = /^\/(?:art|samples)\/[a-z0-9-]{1,60}\.webp$/;
const RESULT = /^\/samples\/[a-z0-9-]{1,60}(?:\.webp|\/)$/;

export function parsePromptCards(raw: unknown): Map<string, PromptCard> {
  const out = new Map<string, PromptCard>();
  if (!Array.isArray(raw)) return out;
  for (const r of raw.slice(0, 500)) {
    if (!r || typeof r !== 'object') continue;
    const { code, date, pick, needs, art, sample } = r as Record<string, unknown>;
    if (typeof code !== 'string' || !/^p\d{7,8}$/.test(code) || typeof date !== 'string' || !/^20\d\d-\d\d-\d\d$/.test(date)) continue;
    const s = sample && typeof sample === 'object' ? (sample as Record<string, unknown>) : null;
    const href = s && asset(s.href, RESULT);
    out.set(code, {
      code, date, pick: pick === true, needs: typeof needs === 'string' ? needs.slice(0, 60) : '', art: asset(art, IMAGE),
      sample: s && href && (s.kind === 'image' || s.kind === 'video' || s.kind === 'text') ? { kind: s.kind, image: asset(s.image, IMAGE), href } : null,
    });
  }
  return out;
}

// 아지트와 같은 순서: 이달의 추천이 맨 위, 나머지는 최근 글부터(같은 날은 글에 실린 순서). 아지트에 없는 차시는 맨 뒤.
export function orderPrompts<T extends { number: number; short_code: string | null }>(lessons: T[], cards: Map<string, PromptCard>): T[] {
  const card = (l: T) => cards.get(l.short_code ?? '');
  return [...lessons].sort((a, b) => {
    const x = card(a), y = card(b);
    if (!x || !y) return x ? -1 : y ? 1 : b.number - a.number;
    return Number(y.pick) - Number(x.pick) || y.date.localeCompare(x.date) || Number(x.code.slice(7)) - Number(y.code.slice(7));
  });
}

// 1분 저장. 못 읽으면 빈 목록 → 화면은 예전처럼 차시만 보여 준다.
export async function promptCards(): Promise<Map<string, PromptCard>> {
  try {
    const res = await fetch(`${AZIT_URL}/prompts.json`, { next: { revalidate: 60 }, signal: AbortSignal.timeout(4000) });
    return res.ok ? parsePromptCards(await res.json()) : new Map();
  } catch { return new Map(); }
}
