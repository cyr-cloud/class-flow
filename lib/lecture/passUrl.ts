// 화면(브라우저)에서 쓰는 통과증 주소 — 서명 코드(lib/lecture/pass.ts, node:crypto)는 불러오지 않는다 (CLS-59)

/** 화면에서 교안 파일을 열 때 쓰는 주소 — 통과증을 받고 그 파일로 넘어간다 */
export function lecturePassUrl(to: string, via: { code: string } | { course: string; day: string; key?: string | null }): string {
  const q = new URLSearchParams("code" in via ? { code: via.code } : { course: via.course, day: via.day, ...(via.key ? { key: via.key } : {}) });
  q.set("to", to);
  return `/api/lecture-pass?${q.toString()}`;
}
