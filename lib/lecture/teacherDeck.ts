// 강사가 직접 올린 웹교안(zip) — 2026-12-21 사용자 「규격 프롬프트로 본인 클로드에서 다듬어 HTML 업로드」
//
// 이름은 t-<12자>로, 클래스플로우가 만든 교안(새싹 등)과 구분한다.
// 남이 만든 HTML · 스크립트라 «격리»해서 띄운다:
//  - 응답에 CSP sandbox(allow-same-origin 없음)를 붙여 문서를 «이름 없는 출처»로 만든다 → 클래스플로우의 localStorage(강사 토큰) ·
//    쿠키를 읽지 못하고, 이 문서가 보내는 요청은 사이트 밖 요청으로 취급돼 로그인 쿠키(SameSite=Lax)가 따라가지 않는다
//  - 그래서 통과증도 쿠키가 아니라 주소 안에 넣는다: /lectures/t-xxxx/~<통과증>/index.html — 그림 같은 상대 경로가 같은 통과증을 그대로 달고 간다

export const TEACHER_DECK_RE = /^t-[a-z0-9]{12}$/;
export const isTeacherDeck = (name: string | null | undefined): boolean => !!name && TEACHER_DECK_RE.test(name);

/** 올릴 수 있는 zip · 파일 한도 */
export const TEACHER_DECK_LIMITS = {
  zipBytes: 50 * 1024 * 1024,
  totalBytes: 120 * 1024 * 1024,
  fileBytes: 40 * 1024 * 1024,
  files: 300,
};

/** zip 안에 둘 수 있는 확장자 — 교안 파일 라우트(app/lectures)가 내주는 종류와 같다 */
export const TEACHER_DECK_TYPES = [".html", ".css", ".js", ".json", ".svg", ".png", ".jpg", ".jpeg", ".webp", ".gif", ".mp4", ".webm", ".mp3", ".woff2", ".pdf"];

/** 격리 문서에 붙이는 CSP — 스크립트 · 새 창(링크)은 되지만 같은 출처 권한은 없다 */
export const TEACHER_DECK_CSP = "sandbox allow-scripts allow-popups allow-popups-to-escape-sandbox allow-downloads allow-modals; frame-ancestors 'self'";

/** iframe에 같이 거는 sandbox 속성(응답 CSP와 같은 뜻) */
export const TEACHER_DECK_IFRAME_SANDBOX = "allow-scripts allow-popups allow-popups-to-escape-sandbox allow-downloads allow-modals";

/** 주소 안 통과증 조각: ~<만료>.<서명> */
export const PATH_PASS_RE = /^~(\d{10,16}\.[A-Za-z0-9_-]{20,100})$/;

/** /lectures/t-xxxx/… → /lectures/t-xxxx/~<pass>/… */
export function withPathPass(to: string, pass: string): string {
  return to.replace(/^\/lectures\/(t-[a-z0-9]{12})\//, (_m, d) => `/lectures/${d}/~${pass}/`);
}

/** zip 안 경로를 검사해 교안 폴더 안 상대 경로로 바꾼다. 안 되면 null */
export function cleanZipPath(raw: string): string | null {
  const p = raw.replace(/\\/g, "/").replace(/^\.\/+/, "");
  if (!p || p.endsWith("/") || p.length > 240) return null;
  const parts = p.split("/");
  if (parts.length > 6 || parts.some((x) => !/^[A-Za-z0-9_][A-Za-z0-9_.-]{0,120}$/.test(x))) return null;
  const ext = p.slice(p.lastIndexOf(".")).toLowerCase();
  return TEACHER_DECK_TYPES.includes(ext) ? p : null;
}

/** zip이 폴더 하나로 감싸져 있으면(예: my-deck/index.html) 그 폴더를 벗긴다 */
export function stripCommonFolder(paths: string[]): string {
  if (paths.some((p) => p === "index.html")) return "";
  const tops = new Set(paths.map((p) => p.split("/")[0]));
  if (tops.size === 1) {
    const top = [...tops][0];
    if (paths.includes(`${top}/index.html`)) return `${top}/`;
  }
  return "";
}
