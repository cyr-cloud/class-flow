// 실습 결과물 이미지 올리기.
//
// 브라우저에서 이미 줄여서(긴 변 1600px · webp) 보내온 바이트를 공유 저장소에 넣고
// 주소를 돌려준다. 그래야 다른 기기에서도 같은 이미지가 보인다.
// IndexedDB에 두면 올린 사람 브라우저에서만 보여서 실습 갤러리가 성립하지 않는다.

import { detectImageType, IMAGE_CONTENT_TYPE } from "@/lib/gallery/model";
import { kv } from "@/lib/live/storage";
import { readSession } from "@/lib/live/server";
import { limitPerHour, limitShared, rejectCrossSite } from "@/lib/rateLimit";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// 브라우저에서 줄인 결과가 이보다 크면 받지 않는다 (공유 저장소 한 건 한도를 넘지 않게)
const MAX_BYTES = 700 * 1024;
const TYPES: Record<string, string> = { webp: "image/webp", jpeg: "image/jpeg", png: "image/png" };

export async function POST(request: Request) {
  // SEC-02 ③: 우리 화면에서, 실제로 있는 수업에만 올린다. 전에는 주소만 알면 누구나 저장소를 채울 수 있었다
  const crossSite = rejectCrossSite(request);
  if (crossSite) return crossSite;
  const type = request.headers.get("content-type") ?? "";
  const ext = Object.keys(TYPES).find((k) => type === TYPES[k]);
  if (!ext) return Response.json({ error: "webp, jpeg, png 이미지만 올릴 수 있어요." }, { status: 400 });

  // 한 반 40명이 학교 IP 하나를 같이 쓴다
  const limited = await limitPerHour(request, "image", "IMAGE_RATE_PER_HOUR", 300);
  if (limited) return limited;
  const sessionId = new URL(request.url).searchParams.get("sessionId") ?? "";
  if (!(await readSession(sessionId))) return Response.json({ error: "수업을 찾지 못했어요. 수업 화면을 새로 고친 뒤 다시 올려 주세요." }, { status: 404 });
  // 한 반 40명이 실습 여러 번 올려도 남는 양. 수업 하나와 사이트 전체를 따로 묶는다
  const capped = (await limitShared(`image-${sessionId}`, "hour", "IMAGE_SESSION_PER_HOUR", 400))
    ?? (await limitShared("image-all", "day", "IMAGE_DAILY_CAP", 1500));
  if (capped) return capped;
  if (Number(request.headers.get("content-length") ?? 0) > MAX_BYTES)
    return Response.json({ error: "이미지가 너무 커요. 조금 더 작은 화면으로 캡처해 주세요." }, { status: 413 });

  const bytes = new Uint8Array(await request.arrayBuffer());
  if (bytes.byteLength === 0) return Response.json({ error: "빈 파일이에요." }, { status: 400 });
  if (bytes.byteLength > MAX_BYTES)
    return Response.json({ error: "이미지가 너무 커요. 조금 더 작은 화면으로 캡처해 주세요." }, { status: 413 });

  // 알려 준 형식은 믿지 않고 앞부분 바이트로 확인한다
  const real = detectImageType(bytes);
  if (!real || IMAGE_CONTENT_TYPE[real] !== type)
    return Response.json({ error: "이미지 파일이 아니거나 형식이 확장자와 달라요. 화면을 다시 캡처해 올려 주세요." }, { status: 400 });

  const id = `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 10)}`;
  const body = `${ext}:${Buffer.from(bytes).toString("base64")}`;
  if (!(await kv().compareAndSet(`img:${id}`, null, body)))
    return Response.json({ error: "이미지를 저장하지 못했어요. 다시 시도해 주세요." }, { status: 500 });

  return Response.json({ url: `/api/image/${id}` }, { headers: { "X-Content-Type-Options": "nosniff" } });
}
