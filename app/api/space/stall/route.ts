import { authConfig } from '@/lib/auth/config';
import { checkGame } from '@/lib/auth/game';
import { isStallKind, STALL_ART } from '@/lib/space/stallModel';
import { applyStall, buyStall, readBrand, readRank, readStalls, withdrawStall, type Art } from '@/lib/space/stalls';
import { webpSize } from '@/lib/space/stickerFile';

export const dynamic = 'force-dynamic';
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const no = (message: string, status: number) => Response.json({ message }, { status });
const yes = (body: object) => Response.json(body, { headers: { 'Cache-Control': 'private, no-store' } });

async function art(v: FormDataEntryValue | null, limit: number): Promise<Art | null> {
  if (!(v instanceof Blob) || !v.size || v.size > STALL_ART.BYTES) return null;
  const bytes = new Uint8Array(await v.arrayBuffer()), size = webpSize(bytes);
  return size && size.w <= limit && size.h <= limit ? { bytes, type: size.type } : null;
}

// 학생이 여는 천막(GAME-309). 글(JSON)이면 보기, 예약, 거두기, 브랜드. 파일이 있으면 입점 신청
export async function POST(request: Request) {
  const origin = request.headers.get('origin');
  if (!origin || origin !== new URL(process.env.NEXT_PUBLIC_SITE_URL || request.url).origin) return no('사이트에서 다시 시도해주세요.', 403);
  if (!authConfig()) return no('준비 중입니다.', 503);
  if (Number(request.headers.get('content-length') ?? 0) > STALL_ART.BYTES * 4 + 32 * 1024) return no('그림이 너무 커요.', 413);
  const form = request.headers.get('content-type')?.startsWith('multipart/form-data');
  try {
    if (form) {
      const me = await checkGame({ readOnly: false });
      if (!me.open || !me.userId) return no('아직 쓸 수 없어요.', 403);
      const f = await request.formData(), text = (k: string) => { const v = f.get(k); return typeof v === 'string' ? v.slice(0, 300) : ''; };
      const kinds = [1, 2, 3].map((n) => text(`kind${n}`)).filter(isStallKind), logoIn = f.get('logo');
      if (kinds.length !== 3) return no('세 개를 모두 옷, 탈것, 꾸미기 중에 골라 주세요.', 400);
      if (text('agree') !== 'yes') return no('약속에 동의해 주세요.', 400);
      const [arts, logo] = await Promise.all([Promise.all([1, 2, 3].map((n) => art(f.get(`file${n}`), STALL_ART.MAX))), art(logoIn, STALL_ART.LOGO)]);
      if (arts.some((a) => !a) || (logoIn && !logo)) return no('그림을 다시 골라 주세요.', 415);
      const bad = await applyStall({ brand: text('brand'), brandAbout: text('brandAbout'), pieces: arts.map((a, i) => ({ kind: kinds[i], art: a!, title: text(`title${i + 1}`), character: kinds[i] === 'costume' ? Number(text(`character${i + 1}`)) || null : null })), title: text('title'), about: text('about'), logo }, me.userId);
      return bad ? no(bad, 409) : yes({ board: await readStalls() });
    }
    const b = await request.json().catch(() => null) as { do?: string; id?: unknown; expected?: unknown; user?: unknown } | null;
    if (!b) return no('잘못된 요청입니다.', 400);
    if (b.do === 'rank') { const rank = await readRank(); return rank ? yes({ rank }) : no('랭킹을 불러오지 못했어요. 잠시 뒤 다시 해 주세요.', 503); }
    if (b.do === 'brand') { const brand = typeof b.user === 'string' && UUID.test(b.user) ? await readBrand(b.user) : null; return brand ? yes({ brand }) : no('브랜드를 찾지 못했어요.', 404); }
    if (b.do === 'buy' || b.do === 'withdraw') {
      if (!Number.isSafeInteger(b.id) || (b.do === 'buy' && !Number.isSafeInteger(b.expected))) return no('잘못된 요청입니다.', 400);
      const bad = b.do === 'buy' ? await buyStall(b.id as number, b.expected as number) : await withdrawStall(b.id as number);
      if (bad) return no(bad, 409);
    }
    return yes({ board: await readStalls() });   // 아직 안 열렸으면 null: 화면은 안내만 보여 준다
  } catch { return no('연결하지 못했어요. 잠시 뒤 다시 해 주세요.', 503); }
}
