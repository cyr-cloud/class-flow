// 강의별 문제 묶음(PRAC-40, 2026-12-18 사용자 「필요한거만 빼와서 해당 강의안에 연결하는게 나으려나?」 → 「응 그렇게해줘」 「나중에 재사용하기 편하게」).
// 문제 원본은 과목에 그대로 두고, 묶음은 「어느 과목의 어느 단원·문제」만 가리킨다(content/practice/sets.json).
// 진도·발자국·오답 노트·정답 키는 원본 문제 id 그대로라 DB와 상관없다. 이 파일은 화면·서버·검사 스크립트가 함께 쓴다.

/** 묶음에 넣을 한 덩어리: 과목 하나에서 전부, 또는 단원(units)·문제(ids)만. 둘 다 있으면 합친다 */
export interface SetInclude { subject: string; units?: string[]; ids?: string[]; theory?: boolean }
/** label: 첫 화면 제목 위 한 줄(예: 「3주차 1일 강의 범위」). 과정명은 쓰지 않는다 */
export interface PracticeSet { id: string; title: string; label?: string; lecture?: string; include: SetInclude[] }

export const SET_ID = /^[a-z0-9][a-z0-9-]{1,40}$/;
export const isSetId = (v: unknown): v is string => typeof v === 'string' && SET_ID.test(v);
export const setPath = (id: string) => `/practice/set/${id}`;
/** 묶음 안에서 문제·이론 쪽 주소 끝에 붙인다(목차·앞뒤 링크가 묶음 안에서만 돈다) */
export const setQuery = (id?: string | null) => (id ? `?set=${id}` : '');

interface Row { id: string; subject: string; unit: string }

/** 묶음 하나가 가리키는 문제(원본 과목 순서대로). 같은 문제가 두 번 들어가도 한 번만 */
export function setRows<T extends Row>(set: PracticeSet, rowsOf: (subject: string) => readonly T[]): T[] {
  const out: T[] = [];
  const seen = new Set<string>();
  for (const inc of set.include) {
    const all = rowsOf(inc.subject);
    const pick = inc.units || inc.ids ? all.filter((r) => inc.units?.includes(r.unit) || inc.ids?.includes(r.id)) : all;
    for (const r of pick) if (!seen.has(r.id)) { seen.add(r.id); out.push(r); }
  }
  return out;
}

/** 묶음 파일 검사: 없는 과목·단원·문제를 가리키면 오류, 열리지 않는 과목(숨김·준비 중)이면 경고 */
export function checkSets(sets: readonly PracticeSet[], rows: readonly Row[], subjectState: (id: string) => 'open' | 'hidden' | 'missing') {
  const errors: string[] = [];
  const warnings: string[] = [];
  const ids = new Set<string>();
  for (const s of sets) {
    if (!isSetId(s.id)) errors.push(`${s.id}: 묶음 id는 영문 소문자, 숫자, 하이픈`);
    if (ids.has(s.id)) errors.push(`${s.id}: 묶음 id가 겹쳐요`);
    ids.add(s.id);
    if (!s.title?.trim()) errors.push(`${s.id}: 제목이 없어요`);
    if (!s.include?.length) errors.push(`${s.id}: 넣은 과목이 없어요`);
    for (const inc of s.include ?? []) {
      const state = subjectState(inc.subject);
      if (state === 'missing') { errors.push(`${s.id}: 없는 과목 ${inc.subject}`); continue; }
      if (state === 'hidden') warnings.push(`${s.id}: ${inc.subject}는 운영에서 열려 있지 않아요(숨김과 준비 중) — 묶음에서도 안 보여요`);
      const mine = rows.filter((r) => r.subject === inc.subject);
      for (const u of inc.units ?? []) if (!mine.some((r) => r.unit === u)) errors.push(`${s.id}: ${inc.subject}에 없는 단원 「${u}」`);
      for (const id of inc.ids ?? []) if (!mine.some((r) => r.id === id)) errors.push(`${s.id}: ${inc.subject}에 없는 문제 ${id}`);
    }
  }
  return { errors, warnings };
}
