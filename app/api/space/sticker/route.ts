import { checkGame } from '@/lib/auth/game';
import { authConfig } from '@/lib/auth/config';
import { readDeco, uploadFriendDeco } from '@/lib/space/decos';
import { FRIEND_PRICES } from '@/lib/space/decoList';
import { STICKER_MAX_BYTES, STICKER_SIZE, webpSize } from '@/lib/space/stickerFile';

export const dynamic = 'force-dynamic';

// 친구 스티커 올리기(GAME-245). 그림은 분장실 그림판 · 파일 올리기에서 브라우저가 256칸 이하 투명 webp(안 되면 png)로 만들어 보낸다.
// 여기서는 진짜 webp · png인지 · 크기 · 용량만 다시 본다. 하루 3개 · 동의 · 반복 위반 막기 · 값은 DB(create_user_deco)가 정한다.
export async function POST(request: Request) {
  const origin = request.headers.get('origin');
  if (!origin || origin !== new URL(process.env.NEXT_PUBLIC_SITE_URL || request.url).origin) return Response.json({ message: '사이트에서 다시 시도해주세요.' }, { status: 403 });
  if (!authConfig()) return Response.json({ message: '준비 중입니다.' }, { status: 503 });
  if (Number(request.headers.get('content-length') ?? 0) > STICKER_MAX_BYTES + 16 * 1024) return Response.json({ message: '그림이 너무 커요.' }, { status: 413 });
  const me = await checkGame({ readOnly: false });
  if (!me.open || !me.userId) return Response.json({ message: '아직 쓸 수 없어요.' }, { status: 403 });
  try {
    const form = await request.formData();
    const file = form.get('file'), name = form.get('name'), price = Number(form.get('price')), agree = form.get('agree');
    if (!(file instanceof Blob) || file.size > STICKER_MAX_BYTES) return Response.json({ message: '그림이 너무 커요.' }, { status: 413 });
    if (typeof name !== 'string' || !name.trim() || name.trim().length > 20) return Response.json({ message: '이름은 1~20자로 써 주세요.' }, { status: 400 });
    if (!(FRIEND_PRICES as readonly number[]).includes(price)) return Response.json({ message: '값은 10 · 20 · 50 중에 골라 주세요.' }, { status: 400 });
    if (agree !== 'yes') return Response.json({ message: '올리기 약속에 동의해 주세요.' }, { status: 400 });
    const bytes = new Uint8Array(await file.arrayBuffer());
    const size = webpSize(bytes);
    if (!size || size.w > STICKER_SIZE || size.h > STICKER_SIZE) return Response.json({ message: '그림을 다시 만들어 주세요.' }, { status: 415 });
    const made = await uploadFriendDeco(name.trim(), price, bytes, size.type);
    if ('message' in made) return Response.json({ message: made.message }, { status: 409 });
    const deco = await readDeco();
    return Response.json({ id: made.id, deco }, { headers: { 'Cache-Control': 'private, no-store' } });
  } catch {
    return Response.json({ message: '스티커를 올리지 못했어요. 잠시 뒤 다시 해 주세요.' }, { status: 503 });
  }
}
