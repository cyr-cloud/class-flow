// 움직이는 교안 통과증 (CLS-59, 2026-12-07 사용자 「응 올려」).
//
// 교안 파일(업스테이지 자료 등)은 git에 올리지 않는다(LEGAL-21). 운영에서는 비공개 저장소(Supabase Storage
// lecture-decks 버킷)에 두고, /lectures/<교안>/… 주소는 «통과증» 쿠키가 있는 사람에게만 내준다.
// 통과증은 /api/lecture-pass 가 «그 교안을 쓰는 실시간 수업 코드» 또는 «그 교안이 걸린 과정 일자를 볼 수 있는 사람»
// 에게만 12시간짜리로 준다. 쿠키 값은 만료 시각과 서명뿐이라 다른 교안·다른 사람에게 옮겨 쓸 수 없다(교안 이름이 서명에 들어감).

import { createHmac, timingSafeEqual } from "node:crypto";

export const PASS_TTL_MS = 12 * 60 * 60 * 1000;

/** /lectures/<이름>/… 에서 교안 이름. 이름 규칙은 lib/course/days.ts lectureIndex와 같다 */
export function deckNameOf(path: string): string | null {
  const m = /^\/lectures\/([a-z0-9][a-z0-9-]{0,60})\//.exec(path);
  return m ? m[1] : null;
}

/** 통과증 뒤에 갈 수 있는 주소: 그 교안 폴더 안의 파일, 끝에 ?live=1만 허용 */
export function cleanPassTarget(raw: unknown): string | null {
  if (typeof raw !== "string" || raw.length > 300) return null;
  const m = /^(\/lectures\/[a-z0-9][a-z0-9-]{0,60}\/(?:[A-Za-z0-9_][A-Za-z0-9_.-]{0,120}\/)*(?:[A-Za-z0-9_][A-Za-z0-9_.-]{0,120})?)(\?live=1)?$/.exec(raw);
  if (!m || m[1].split("/").some((p) => p === ".." || p.startsWith("."))) return null;
  return raw;
}

export const passCookieName = (deck: string) => `cf_lec_${deck.replace(/-/g, "_")}`;

const sign = (secret: string, deck: string, exp: number) =>
  createHmac("sha256", secret).update(`lecture-pass:${deck}:${exp}`).digest("base64url");

export function makePass(secret: string, deck: string, now = Date.now(), ttl = PASS_TTL_MS): string {
  const exp = now + Math.min(ttl, PASS_TTL_MS);
  return `${exp}.${sign(secret, deck, exp)}`;
}

export function checkPass(secret: string, deck: string, value: string | undefined | null, now = Date.now()): boolean {
  const m = typeof value === "string" ? /^(\d{10,16})\.([A-Za-z0-9_-]{20,100})$/.exec(value) : null;
  if (!m) return false;
  const exp = Number(m[1]);
  if (!(exp > now) || exp > now + PASS_TTL_MS + 60_000) return false;
  const want = Buffer.from(sign(secret, deck, exp));
  const got = Buffer.from(m[2]);
  return want.length === got.length && timingSafeEqual(want, got);
}
