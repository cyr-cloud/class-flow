import 'server-only';

// 설문을 보낸 사람에게 안내 메일 (CLS-122). 메일은 강사 Gmail의 Apps Script가 보낸다(11월까지 쓰던 방식).
// 앱은 «서명된 답 표시»만 넘기고, 스크립트가 /api/day-survey/mail 에서 받는 주소를 한 번만 받아 간다 — 비밀번호를 나눠 갖지 않는다.
export const SURVEY_MAIL_HOOK = 'https://script.google.com/macros/s/AKfycbxEebHKNdUxPQT_SqVfvblM179KLCYE5n1OP_wwUpjakmw7MtDiEF9ylr9-_DDgOR2f/exec';

export async function askSurveyMail(dayId: string, token: string): Promise<void> {
  if (!SURVEY_MAIL_HOOK) return;
  try {
    const res = await fetch(SURVEY_MAIL_HOOK, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ day: dayId, token }), signal: AbortSignal.timeout(25_000) });
    const text = (await res.text()).slice(0, 80);
    if (!res.ok || !text.startsWith('ok')) console.error('survey mail', res.status, text.startsWith('<') ? 'html' : text);
  } catch (e) { console.error('survey mail', e instanceof Error ? e.name : 'error'); }
}
