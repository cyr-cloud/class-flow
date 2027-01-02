// 주차별 참여 랭킹 (CLS-147). 그 주 수업마다의 참여 점수를 이름으로 더하고, 「학생 정보」 표의 조로 팀 순위를 낸다.
// 사용자(2027-01-03) 「장기과정은 일자별로가 아니라 주차별로 팀이나 개인 참여랭킹을 보고 기프티콘 선물을 주는데」
// 계산만 여기 두고, 수업 기록 읽기와 화면은 components/course/WeekRanking.tsx.

export interface Week<D> { id: string; label: string; days: D[] }
export interface PersonRow { rank: number; name: string; team: string; score: number; days: number }
export interface TeamRow { rank: number; name: string; average: number; total: number; members: number; joined: number }

const DAY_MS = 86_400_000;
/** 그 날짜가 든 주의 월요일 */
function monday(day: string): string {
  const t = Date.parse(`${day}T00:00:00Z`);
  return new Date(t - ((new Date(t).getUTCDay() + 6) % 7) * DAY_MS).toISOString().slice(0, 10);
}

/** 차시를 주차로 묶는다. 차시 소개가 「3주차 …」로 시작하면 그 주차, 아니면 달력의 월요일~일요일 */
export function groupWeeks<D extends { day: string; summary?: string | null }>(days: D[]): Week<D>[] {
  const weeks = new Map<string, Week<D>>();
  for (const d of [...days].sort((a, b) => a.day.localeCompare(b.day))) {
    const n = /^\s*(\d{1,2})\s*주차/.exec(d.summary ?? '')?.[1];
    const start = monday(d.day), id = n ? `w${Number(n)}` : start;
    const week = weeks.get(id) ?? { id, label: n ? `${Number(n)}주차` : `${Number(start.slice(5, 7))}월 ${Number(start.slice(8))}일 주`, days: [] };
    week.days.push(d);
    weeks.set(id, week);
  }
  return [...weeks.values()];
}

/** 이름 비교용: 띄어쓰기와 끝의 「님」을 뺀다 */
const plain = (name: string) => name.normalize('NFC').replace(/\s+/g, '').replace(/님$/, '').toLowerCase();

/** 학생 정보(마크다운 표)에서 조와 이름. 조 칸과 이름 칸이 있는 표만 읽는다 */
export function rosterTeams(markdown: string): { name: string; team: string }[] {
  const out: { name: string; team: string }[] = [];
  let cols: { team: number; name: number } | null = null;
  for (const line of markdown.split(/\r?\n/)) {
    if (!line.includes('|')) { cols = null; continue; }
    const cells = line.trim().replace(/^\||\|$/g, '').split('|').map((c) => c.replace(/[*_`]/g, '').trim());
    if (cells.every((c) => /^:?-+:?$/.test(c))) continue;
    if (!cols) {
      const team = cells.findIndex((c) => /^(조|팀)(\s*(명|이름|번호))?$/.test(c)), name = cells.findIndex((c) => /^(이름|성명|학생|학생 이름)$/.test(c));
      if (team >= 0 && name >= 0) cols = { team, name };
      continue;
    }
    const name = cells[cols.name] ?? '', team = cells[cols.team] ?? '';
    if (name && team) out.push({ name, team: /^\d+$/.test(team) ? `${team}조` : team });
  }
  return out;
}

function ranked<T>(rows: T[], score: (r: T) => number): (T & { rank: number })[] {
  return rows.map((r) => ({ ...r, rank: 1 + rows.filter((q) => score(q) > score(r)).length }));
}

/** perDay: 그 주 수업 날마다의 이름과 점수. 팀 점수는 명단 인원으로 나눈 평균이라 조마다 인원이 달라도 비교할 수 있다 */
export function weekRanking(perDay: { name: string; score: number }[][], roster: { name: string; team: string }[]): { people: PersonRow[]; teams: TeamRow[]; unmatched: string[] } {
  const members = new Map<string, { name: string; team: string } | null>();
  // 같은 이름이 두 번 나오면 누구인지 정할 수 없어 팀을 붙이지 않는다
  for (const r of roster) members.set(plain(r.name), members.has(plain(r.name)) ? null : r);
  const find = (typed: string) => {
    const key = plain(typed), exact = members.get(key);
    if (exact !== undefined) return exact;
    // 「1조 홍길동」, 「홍길동_기획」처럼 덧붙여 적은 이름
    const inside = [...members].filter(([k, v]) => v && k.length >= 2 && key.includes(k));
    return inside.length === 1 ? inside[0][1] : null;
  };
  const sum = new Map<string, { name: string; team: string; score: number; days: number }>();
  for (const day of perDay) {
    const seen = new Set<string>();
    for (const p of day) {
      const who = find(p.name), key = plain(who?.name ?? p.name);
      const row = sum.get(key) ?? { name: who?.name ?? p.name, team: who?.team ?? '', score: 0, days: 0 };
      row.score += p.score;
      if (!seen.has(key)) row.days += 1;
      seen.add(key);
      sum.set(key, row);
    }
  }
  const people = [...sum.values()].filter((r) => r.score > 0).sort((a, b) => b.score - a.score || a.name.localeCompare(b.name, 'ko'));
  const teams = [...new Set(roster.map((r) => r.team))].map((name) => {
    const size = roster.filter((r) => r.team === name).length, mine = people.filter((p) => p.team === name);
    const total = mine.reduce((n, p) => n + p.score, 0);
    return { name, average: Math.round((total / size) * 10) / 10, total, members: size, joined: mine.length };
  }).sort((a, b) => b.average - a.average || a.name.localeCompare(b.name, 'ko', { numeric: true }));
  return { people: ranked(people, (r) => r.score), teams: ranked(teams, (r) => r.average), unmatched: roster.length ? people.filter((p) => !p.team).map((p) => p.name) : [] };
}
