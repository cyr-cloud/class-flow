import 'server-only';
import { bankItem } from './bank';
import { practiceCategory, practicePath, type PracticeItem } from './categories';
import type { MistakeRow } from './mistakes';
import { bankPath, groupName, PRACTICE_SUBJECTS, type PracticeGroupId } from './tree';

// 오답 노트 화면 데이터(PRAC-17): DB의 내 오답 기록을 대분류 > 과목 > 문제로 묶는다.
// 지금 열려 있는 문제만 싣는다 — 숨김(검토 중) 과목·준비 중·닫힌 종류는 bankItem/목록에 없으니 저절로 빠진다.

export interface NoteEntry {
  problem: string; title: string; unit: string; href: string;
  stages: { stage: 1 | 2 | 3; wrong: number; revealed: boolean; fixed: boolean }[];
  wrong: number; revealed: boolean; lastWrongAt: string; fixed: boolean;
}
export interface NoteSubject { id: string; name: string; entries: NoteEntry[] }
export interface NoteGroup { id: PracticeGroupId; name: string; subjects: NoteSubject[] }

const GROUP_ORDER: PracticeGroupId[] = ['coding', 'prompt', 'domain', 'cert'];

function where(problem: string, items: PracticeItem[]) {
  const b = items.some((x) => x.id === problem) ? null : bankItem(problem); // 파이썬 기초에 붙은 코드 고치기 문제는 아래 파이썬 쪽 주소로
  if (b) {
    const s = PRACTICE_SUBJECTS.find((x) => x.id === b.subject);
    if (!s) return null;
    return { group: s.group, subjectId: s.id, subjectName: s.name, title: b.title.replace(/`/g, ''), unit: b.unit, href: bankPath(s.id, b.id) };
  }
  const p = items.find((x) => x.id === problem);
  if (!p || p.locked) return null;
  return { group: 'coding' as const, subjectId: 'python', subjectName: '파이썬 기초', title: p.title, unit: practiceCategory(p.category).name, href: practicePath(p.category, p.id) };
}

/** 문제 하나라도 아직 다시 맞히지 않은 단계가 있으면 「오답」, 모두 다시 맞혔으면 「다시 맞힘」 */
export function buildMistakeNote(rows: MistakeRow[], items: PracticeItem[]): { open: NoteGroup[]; fixed: NoteGroup[]; openCount: number; fixedCount: number } {
  const byProblem = new Map<string, MistakeRow[]>();
  for (const r of rows) byProblem.set(r.problem, [...(byProblem.get(r.problem) ?? []), r]);
  const open: NoteGroup[] = [], fixed: NoteGroup[] = [];
  let openCount = 0, fixedCount = 0;
  const put = (list: NoteGroup[], g: PracticeGroupId, sid: string, sname: string, e: NoteEntry) => {
    let group = list.find((x) => x.id === g);
    if (!group) { group = { id: g, name: groupName(g), subjects: [] }; list.push(group); }
    let subject = group.subjects.find((x) => x.id === sid);
    if (!subject) { subject = { id: sid, name: sname, entries: [] }; group.subjects.push(subject); }
    subject.entries.push(e);
  };
  for (const [problem, list] of byProblem) {
    const w = where(problem, items);
    if (!w) continue;
    const stages = list.map((r) => ({ stage: r.stage, wrong: r.wrong, revealed: r.revealed, fixed: !!r.fixedAt })).sort((a, b) => a.stage - b.stage);
    const isFixed = stages.every((s) => s.fixed);
    const e: NoteEntry = {
      problem, title: w.title, unit: w.unit, href: w.href, stages, fixed: isFixed,
      wrong: stages.reduce((n, s) => n + s.wrong, 0), revealed: stages.some((s) => s.revealed),
      lastWrongAt: list.map((r) => r.lastWrongAt).sort().at(-1) ?? '',
    };
    put(isFixed ? fixed : open, w.group, w.subjectId, w.subjectName, e);
    if (isFixed) fixedCount++; else openCount++;
  }
  const order = (gs: NoteGroup[]) => {
    gs.sort((a, b) => GROUP_ORDER.indexOf(a.id) - GROUP_ORDER.indexOf(b.id));
    for (const g of gs) for (const s of g.subjects) s.entries.sort((a, b) => b.lastWrongAt.localeCompare(a.lastWrongAt));
    return gs;
  };
  return { open: order(open), fixed: order(fixed), openCount, fixedCount };
}
