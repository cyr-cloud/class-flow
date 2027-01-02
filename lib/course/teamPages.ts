// 과정 안 팀 페이지 (CLS-21). 강사가 기간을 열면 학생이 그 기간의 팀을 만들고, 팀원과 강사만 글을 본다.
// 누가 보고 고칠 수 있는지는 DB 함수가 정한다: docs/sql/20270103_course_team_pages.sql
import type { SupabaseClient } from '@supabase/supabase-js';
import { TEAM_STAGES } from './teamTemplates.ts';

export interface CourseProject { id: string; title: string; starts_on: string; ends_on: string; guide_md: string }
export interface ViewerProject extends CourseProject { mine: string | null; teams: { id: string; name: string; icon: string; members: number }[] }
export interface TeamDocState { body: string; version: number; by: string; at: string | null; editing: string | null }
export interface TeamPage {
  id: string; name: string; icon: string; join_code: string; access: 'member' | 'manage' | 'view';
  project: CourseProject; course: { slug: string; title: string };
  members: { name: string; me: boolean }[]; docs: Record<string, TeamDocState>;
}
/** 강사 화면의 기간과 팀 */
export interface ManagedTeam { id: string; name: string; icon: string; join_code: string; members: string[]; docs: number; lastAt: string | null; lastDaily: string | null }
export interface ManagedProject extends CourseProject { teams: ManagedTeam[] }

export const DOC_MAX = 30000;

/** 고를 수 있는 팀 아이콘. 그림: public/ui/team/icon-이름.webp */
export const TEAM_ICONS: { id: string; label: string }[] = [
  ['puppy', '강아지'], ['kitten', '고양이'], ['bear', '곰'], ['rabbit', '토끼'], ['penguin', '펭귄'], ['fox', '여우'],
  ['frog', '개구리'], ['owl', '부엉이'], ['rocket', '로켓'], ['star', '별'], ['cactus', '선인장'], ['toast', '식빵'],
].map(([id, label]) => ({ id, label }));
export const ICON_MAX = 40000;
const ICON_PHOTO = /^data:image\/(webp|jpeg|png);base64,[A-Za-z0-9+/]+=*$/;
export const isTeamIcon = (icon: string) => icon === '' || TEAM_ICONS.some((i) => icon === `preset:${i.id}`) || (icon.length <= ICON_MAX && ICON_PHOTO.test(icon));
/** 아이콘 그림 주소. 아직 고르지 않은 팀은 팀마다 다른 기본 그림을 보여 준다 */
export function teamIconSrc(team: { id: string; icon?: string }): string {
  const icon = team.icon ?? '';
  if (icon.startsWith('data:') && isTeamIcon(icon)) return icon;
  const preset = TEAM_ICONS.find((i) => icon === `preset:${i.id}`) ?? TEAM_ICONS[[...team.id].reduce((n, c) => n + c.charCodeAt(0), 0) % TEAM_ICONS.length];
  return `/ui/team/icon-${preset.id}.webp`;
}
export const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const DOC_SLUGS = new Set(TEAM_STAGES.flatMap((s) => s.docs.map((d) => `doc:${d.slug}`)));
export const isDocKey = (key: string) => ['members', 'rules', 'links'].includes(key) || DOC_SLUGS.has(key) || /^(daily|feedback):\d{4}-\d{2}-\d{2}$/.test(key);

export const RULES_TEMPLATE = '- 서로 둥글게 말하기\n- 못 오는 날은 미리 말해 주기\n- 팀 회의 시간은 매일 [10시]\n- 데일리 스크럼이 끝나면 일일 보고서 쓰기\n';
export const FEEDBACK_TEMPLATE = '- 잘하고 있는 점: \n- 고치면 좋을 점: \n- 질문에 대한 답: \n- 다음에 할 일: \n';
export const LINKS_TEMPLATE = '- 팀 저장소(GitHub): [주소]\n- 디자인(Figma): [주소]\n- 배포 주소: [주소]\n';
export const membersTemplate = (names: string[]) =>
  `| 이름 | 역할 | MBTI | 한마디 | GitHub 또는 노션 주소 |\n|---|---|---|---|---|\n${names.map((n) => `| ${n.replace(/\|/g, '')} | [팀장, 발표, 개발, 문서] | | | |`).join('\n')}\n`;

export function teamPath(slug: string, key: string | null, team?: string): string {
  const path = `/courses/${encodeURIComponent(slug)}/team${team ? `/${team}` : ''}`;
  return key ? `${path}?key=${encodeURIComponent(key)}` : path;
}

export const periodLabel = (p: Pick<CourseProject, 'starts_on' | 'ends_on'>) =>
  [p.starts_on, p.ends_on].map((d) => `${Number(d.slice(5, 7))}월 ${Number(d.slice(8))}일`).join(' ~ ');

export const ENTER_ERRORS: Record<string, string> = {
  login: '로그인하면 팀을 만들거나 들어갈 수 있어요.', member: '내 이름을 1자에서 30자로 적어 주세요.', name: '팀 이름을 1자에서 40자로 적어 주세요.',
  project: '지금은 들어갈 수 없는 기간이에요. 페이지를 새로 열어 주세요.', already: '이 기간에는 이미 팀이 있어요.', taken: '같은 이름의 팀이 있어요. 다른 이름을 적어 주세요.',
  code: '참여 코드가 맞지 않아요. 팀원에게 다시 물어봐 주세요.', full: '이 팀은 자리가 찼어요.', many: '팀을 더 만들 수 없어요. 강사에게 알려 주세요.',
};

/** 학생 과정 화면. 표가 아직 없거나 읽지 못하면 빈 목록(과정 화면은 그대로 열린다) */
export async function projectsForViewer(client: SupabaseClient, slug: string, key: string | null): Promise<ViewerProject[]> {
  const { data, error } = await client.rpc('course_projects_for_viewer', { p_slug: slug, p_key: key });
  return error || !Array.isArray(data) ? [] : (data as ViewerProject[]);
}

export async function readTeamPage(client: SupabaseClient, team: string): Promise<TeamPage | null> {
  if (!UUID.test(team)) return null;
  const { data, error } = await client.rpc('team_page', { p_team: team });
  return error || !data ? null : (data as TeamPage);
}

export async function listManagedProjects(client: SupabaseClient, courseId: string): Promise<ManagedProject[] | null> {
  const { data, error } = await client.from('course_projects')
    .select('id, title, starts_on, ends_on, guide_md, project_teams(id, name, icon, join_code, project_team_members(name, joined_at), project_team_docs(key, version, updated_at))')
    .eq('course_id', courseId).order('starts_on', { ascending: false });
  if (error) return null;
  type Row = CourseProject & { project_teams: { id: string; name: string; icon: string; join_code: string; project_team_members: { name: string; joined_at: string }[]; project_team_docs: { key: string; version: number; updated_at: string | null }[] }[] };
  return (data as unknown as Row[]).map(({ project_teams, ...p }) => ({
    ...p,
    teams: project_teams.map((t) => {
      const docs = t.project_team_docs.filter((d) => d.version > 0);
      return {
        id: t.id, name: t.name, icon: t.icon, join_code: t.join_code,
        members: [...t.project_team_members].sort((a, b) => a.joined_at.localeCompare(b.joined_at)).map((m) => m.name),
        docs: docs.filter((d) => d.key.startsWith('doc:')).length,
        lastAt: docs.map((d) => d.updated_at ?? '').sort().at(-1) || null,
        lastDaily: docs.filter((d) => d.key.startsWith('daily:')).map((d) => d.key.slice(6)).sort().at(-1) ?? null,
      };
    }).sort((a, b) => a.name.localeCompare(b.name, 'ko', { numeric: true })),
  }));
}

/** 그 주의 팀(CLS-147): 그 주 수업 날과 가장 많이 겹치는 기간. 겹침이 같으면 늦게 시작한 기간. 없으면 null → 학생 정보 표를 쓴다 */
export function teamsOfWeek(projects: ManagedProject[], days: string[]): { title: string; roster: { name: string; team: string }[] } | null {
  const hit = projects
    .map((p) => ({ p, n: days.filter((d) => p.starts_on <= d && d <= p.ends_on).length }))
    .filter(({ p, n }) => n > 0 && p.teams.some((t) => t.members.length))
    .sort((a, b) => b.n - a.n || b.p.starts_on.localeCompare(a.p.starts_on))[0]?.p;
  return hit ? { title: hit.title, roster: hit.teams.flatMap((t) => t.members.map((name) => ({ name, team: t.name }))) } : null;
}
