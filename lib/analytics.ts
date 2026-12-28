// 단계별 지표(STAT-01, 2026-12-04 사용자 요청 「STAT-01 단계별 지표도 심어줘」).
// 가입 → 알 → 대표 → 마을 → 첫 안내 5단계 → 집중 → 다시 방문, 수업 참여, 결과물 올리기를 GA4 이벤트로 센다.
// GTM 안의 Google 태그(G-4F6TGGFW1L)가 gtag 명령을 그대로 받으므로 gtag("event", 이름, 값) 꼴로 dataLayer에 넣는다(GTM에 태그를 더 만들 필요 없음, 2026-12-04 운영에서 확인).
// 개인정보는 보내지 않는다: 이메일·닉네임·세션 코드·학생 이름·자유 글은 받지 않고, 정해 둔 이름과 짧은 숫자·고정 값만 보낸다.
// 운영 주소에서 GTM이 불러와졌을 때만 쌓인다(GoogleTagManager.tsx). 미리보기·로컬에서는 dataLayer만 채워지고 어디로도 가지 않는다.

export const STAT_EVENTS = [
  "sign_up", // 처음 로그인(가입)
  "egg_open", // 알을 열었다
  "character_pick", // 대표 캐릭터를 정했다
  "village_enter", // 마을에 들어왔다
  "guide_step", // 첫 안내 단계 하나를 마쳤다(step 1~5)
  "guide_done", // 첫 안내 5단계를 모두 마쳤다
  "focus_start", // 집중을 시작했다(plan 25·50)
  "focus_end", // 집중을 끝냈다(mins)
  "class_join", // 수업에 참여했다
  "result_upload", // 결과물을 올렸다
  // AUTH-07e 로그인 화면(2026-12-23): 어디서 빠지는지 본다. 값은 inapp·os·method·how 고정 낱말만
  "login_view", // 로그인 화면을 열었다(inapp 참거짓, os android|ios|other)
  "login_click", // 로그인 방법을 눌렀다(method google|naver|email)
  "login_escape", // 앱 안 브라우저에서 크롬·사파리로 넘기기를 눌렀다(how open|copy|auto)
  "login_email_sent", // 로그인 메일을 받았다
  // APP-01 홈 화면 앱: 몇 명이나 추가해 쓰는지
  "app_add", // 홈 화면에 추가를 눌렀다(how prompt|guide, ok 추가했는지)
  "app_open", // 홈 화면에 추가한 앱으로 열었다(os)
  "login_done", // 로그인을 마치고 다음 화면에 왔다(method google|naver|email, 다시 로그인 포함)
] as const;
export type StatEvent = (typeof STAT_EVENTS)[number];

/** 보낼 수 있는 값: 짧은 숫자·참거짓·정해 둔 짧은 낱말만(글자는 영문 소문자·숫자·_- 30자까지) */
type Param = number | boolean | string;
const SAFE = /^[a-z0-9_-]{1,30}$/;

export function cleanParams(params: Record<string, Param> = {}): Record<string, number | boolean | string> {
  const out: Record<string, number | boolean | string> = {};
  for (const [k, v] of Object.entries(params)) {
    if (!/^[a-z_]{1,24}$/.test(k)) continue;
    if (typeof v === "number" && Number.isFinite(v) && Math.abs(v) < 1e6) out[k] = Math.round(v * 100) / 100;
    else if (typeof v === "boolean") out[k] = v;
    else if (typeof v === "string" && SAFE.test(v)) out[k] = v;
  }
  return out;
}

/** GA4로 단계 이벤트 하나를 보낸다. 실패해도 화면에는 아무 영향이 없다 */
export function track(event: StatEvent, params?: Record<string, Param>) {
  if (typeof window === "undefined") return;
  try {
    const w = window as unknown as { dataLayer?: unknown[] };
    const dl = (w.dataLayer = w.dataLayer || []);
    // gtag와 같은 꼴: 배열이 아니라 arguments 객체를 넣어야 Google 태그가 명령으로 읽는다
    // eslint-disable-next-line prefer-rest-params, @typescript-eslint/no-unused-vars
    (function gtag(..._args: unknown[]) { dl.push(arguments); })("event", event, cleanParams(params));
  } catch { /* 통계는 덤이다 */ }
}

/** 한 브라우저에서 한 번만 보내는 단계(가입·첫 알·첫 마을 등) */
export function trackOnce(event: StatEvent, key: string, params?: Record<string, Param>) {
  if (typeof window === "undefined") return;
  try {
    const k = `stat:${key}`;
    if (localStorage.getItem(k)) return;
    localStorage.setItem(k, "1");
  } catch { /* 저장소를 못 쓰면 그냥 보낸다 */ }
  track(event, params);
}
