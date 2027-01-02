// 사건 파일 엔진(GAME-292). 서버에서만 돈다. 사건 자료(CaseDoc)는 DB case_files.doc 에 통째로 있고 정답이 들어 있으므로,
// 화면에는 viewCase · enterScene · actScene 이 골라낸 것만 보낸다. 새 사건은 자료만 넣으면 되고 이 파일은 고치지 않는다.
import type { Beat, Evidence, Faces, TalkLine } from './caseTalk';
import type { CaseRoomMap } from './caseRoom';
import { mix, plainWord, shift, type Line } from './caseGames.ts';

/** 조건: 모두 맞아야 한다. 'door' 끝낸 장면 · 'e:key' 가진 증거 · 앞에 ! 를 붙이면 반대 */
export type Cond = string[];
type Row = [name: string, count: number];
interface Reply { if?: Cond; text: string; good?: boolean; img?: string; /** 돋보기 안에 크게 읽히는 글씨 */ note?: string; noteAt?: [number, number]; give?: string[]; flag?: string; more?: { rows?: Row[]; list?: string[]; open?: { name: string; scene: string }[] } }
interface Base { bg: string; need?: Cond; /** 끝나면 갈 장면 */ next?: string; /** 끝나면 얻는 증거 */ give?: string[]; /** 끝났을 때 한마디 */ say?: string }
export interface StageDoc { title: string; lines: (TalkLine & { press: Beat[]; ok?: string[]; hit?: Beat[] })[]; after: Beat[] }
/** 말로 물어보기: 칸마다 하나씩 골라 요청을 만들면 sql 의 {0} {1} …에 조각이 들어간다. no 는 그 말로는 답할 수 없는 까닭. 맞는 조합은 표시하지 않는다 */
export interface AskTalk { slots: { before: string; options: [string, string][] }[]; tail: string; sql: string; no?: [number, number, string][] }
interface Ask { talk?: AskTalk; ok: string; /** nums: 정렬해 쉼표로 · pairs: '상품,수'를 정렬해 |로 */ answer: string; type: 'nums' | 'pairs'; label: string; /** 답 칸에 흐리게 보일 예 */ ex?: string; title: string; hints: string[]; miss: string; give: string[] }
export interface FixBug { line: number; list: [code: string, note: string][]; a: number; /** 못 찾을 때 */ hint: string; /** 고친 뒤 왜 그런지 */ why: string }
/** 분석 도구 화면의 줄. more 는 눌렀을 때 펼쳐지는 자세한 값 */
export interface DeskRow { id: string; cells: (string | number)[]; more?: [string, string][] }
/** 칸의 모양: 수, 원, 소수 두 자리, 비율 */
export type DeskFmt = 'n' | 'won' | 'd2' | 'pct';
/** bar 는 막대로도 보일 칸. total 은 합계 줄, share 는 총계 대비 비율을 함께 적을 칸, sort 는 처음 정렬한 칸 */
export interface DeskTable { name: string; heads: string[]; bar?: number; rows: DeskRow[]; total?: (string | number)[]; share?: number[]; sort?: number; fmt?: DeskFmt[] }
export interface DeskPage { id: string; group: string; icon: string; name: string; note?: string; cards?: [name: string, value: string, diff?: string][]; line?: { labels: string[]; series: [name: string, values: number[]][] };
  /** 여기부터는 실제 도구와 같은 화면(ui)에서만 쓴다. at 은 큰 메뉴, topic 은 메뉴 묶음, win 은 다른 창의 이름 */
  at?: string; topic?: string; view?: string; win?: string; conf?: { tech: string; dims: string[]; vals: string[]; rows?: string[]; cols?: string[]; steps?: string[]; filter?: string }; log?: { page: string; name: string; fired: [string, string][]; not: [string, string][]; vars: [string, string, string][]; data: string }[];
  /** 둘 이상이면 위에서 고르는 「측정기준」이 된다 */ tables: DeskTable[] }
/** 분석 도구에서 찾을 것. rows 를 고르거나(여러 화면에 걸쳐도 된다) num 을 적는다 */
interface DeskAsk { ok: string; title: string; text?: string; rows?: string[]; num?: number; unit?: string; hints: string[]; miss: string; give: string[] }
interface Claim { id: string; question: string; options: string[]; need: number; a: number; ev: string[]; /** 답은 맞고 증거만 틀렸을 때 보여 줄 도움말. 화면에 미리 보내지 않는다 */ tip?: string }
export type SceneDoc = Base & (
  | { kind: 'story'; who: string; role: string; beats: Beat[] }
  | { kind: 'talk'; who: string; role: string; intro: Beat[]; wrong: string; /** 증거마다 다른 대답 */ no?: Record<string, string>; /** 뒤에 둘러선 사람들(faces 의 이름) */ crowd?: string[]; stages: StageDoc[] }
  | { kind: 'sudoku'; title: string; help: string; puzzle: number[][]; icons: string[]; names: string[]; boxW: number; boxH: number; mark: [number, number][] }
  | { kind: 'push'; title: string; help: string; map: string[] }
  | { kind: 'pieces'; title: string; help: string; img: string; cols: number; rows: number; seed: number }
  | { kind: 'pairs'; title: string; help: string; /** 그림과 이름. 하나가 두 장이 된다 */ cards: [icon: string, name: string][]; seed: number }
  /** 같은 그림 세 개를 나란히 맞춰 터뜨린다. goal 은 [그림 번호, 모을 수] */
  | { kind: 'fruit'; title: string; help: string; icons: string[]; names: string[]; w: number; h: number; goal: [number, number][]; seed: number }
  /** 한붓그리기. dots 는 0~100 자리 */
  | { kind: 'stroke'; title: string; help: string; dots: [number, number][]; lines: Line[] }
  /** 불 모두 끄기. lit 은 켜진 칸이 1 */
  | { kind: 'lights'; title: string; help: string; n: number; lit: number[]; on: string; off: string }
  /** 소리와 빛의 차례를 외워 따라 누른다. rounds 는 판마다의 길이 */
  | { kind: 'echo'; title: string; help: string; pads: [icon: string, name: string, tone: number][]; rounds: number[]; seed: number }
  /** 가로세로 낱말. 답은 서버만 안다. x · y 는 첫 글자 자리 */
  | { kind: 'cross'; title: string; help: string; w: number; h: number; words: { x: number; y: number; down: boolean; answer: string; clue: string }[] }
  /** 그림만 보고 맞추기. answers 의 첫째가 보여 줄 답 */
  | { kind: 'rebus'; title: string; help: string; items: { pic: string; tip: string; answers: string[] }[] }
  /** 관을 돌려 모두 잇기 */
  | { kind: 'pipe'; title: string; help: string; w: number; h: number; seed: number; source: string; ends: string[] }
  /** 명령 블록으로 로봇 보내기. main · pack 은 칸 수 */
  | { kind: 'robot'; title: string; help: string; map: string[]; bot: string; item: string; main: number; pack: number }
  /** 숫자 야구 자물쇠 */
  | { kind: 'lock'; title: string; help: string; len: number; max: number; seed: number }
  /** 다른 곳 찾기. [왼쪽, 오른쪽] */
  | { kind: 'diff'; title: string; help: string; names: [string, string]; cols: number; cells: [string, string][] }
  /** 네 개씩 네 묶음. 묶음의 이름은 맞힌 뒤에 보인다 */
  | { kind: 'links'; title: string; help: string; seed: number; groups: { name: string; words: string[] }[] }
  /** 암호판. 몇 칸 밀었는지는 보내지 않는다 */
  | { kind: 'cipher'; title: string; help: string; items: { word: string; by: number; tip: string }[] }
  /** 틀린 코드 고치기(GAME-363, 2027-01-03 사용자 「틀린 코드 고치기 … 만들어서 넣어」): 잘못된 줄을 누르고, 맞는 줄을 골라 바꾼다. note 는 줄마다의 우리말 풀이. before · after 는 고치기 전과 뒤의 결과 */
  | { kind: 'fix'; title: string; help: string; /** 무엇의 코드인지 */ lang: string; lines: [code: string, note: string][]; bugs: FixBug[]; before: string; after: string }
  | { kind: 'room'; map: CaseRoomMap; leave: { need: string[]; text: string }; looks: Record<string, Partial<Record<string, Reply[]>>>; plain: string; /** 어제 찍은 같은 방의 그림. 있으면 「어제 사진」 도구가 생긴다 */ before?: string; /** 달라지지 않은 물건을 비교했을 때의 말 */ same?: string; /** 자리별로 자세히 그린 그림 */ fine?: Record<string, string>; /** 가루 붓을 쓸 수 있는 조건 */ brush?: Cond }
  | { kind: 'count'; title: string; help: string; heads: string[]; rows: { id: string; name: string; seen: number[] }[]; real: number[]; almost?: { vals: number[]; text: string }; says: string[]; sayOk: number[] }
  | { kind: 'tape'; title: string; help: string; from: number; to: number; frames: { at: number; img: string; give?: string; /** 증거가 아닌 장면을 골랐을 때의 말 */ no?: string }[] }
  | { kind: 'sql'; title: string; db: string; tables: [string, string][]; items: [string, string][]; /** 표 칸의 우리말 이름 */ cols?: Record<string, string>; help?: string; asks: Ask[] }
  /** GA4 · 태그 관리자 · 결제 관리자 같은 화면을 실제처럼 돌아다니며 증거를 찾는다(2026-12-28 사용자 「실제 ga4 화면이나 이런걸 이용해서 풀수있음 더 좋을듯」) */
  | { kind: 'desk'; title: string; help: string; app: string; /** 나가면 돌아갈 방. 없으면 마을로 */ back?: string; skin: 'analytics' | 'tags' | 'pay' | 'data'; /** 실제 도구와 같은 배치로 그린다(CaseTools) */ ui?: { kind: 'ga4' | 'gtm'; prop: string; acct: string; code?: string }; period: string; pages: DeskPage[]; asks: DeskAsk[] }
  | { kind: 'sort'; title: string; /** 무엇을 보고 무엇을 고르는지 */ help?: string; /** 풀 때 필요한 자료 */ info?: string[]; /** 줄마다 비교할 때 두 칸의 이름 */ heads?: [string, string]; cards: { id: string; text: string; bin: string; /** [항목, 왼쪽, 오른쪽] */ rows?: [string, string, string][]; /** 한 번 틀리면 어디를 볼지 */ hint?: string; /** 두 번 틀리면 이유 */ why?: string }[]; bins: { id: string; name: string; desc: string }[] }
  | { kind: 'number'; title: string; text: string; question: string; unit: string; answer: number; miss: string }
  | { kind: 'board'; claims: Claim[] }
  | { kind: 'form'; title: string; help: string; rows: { name: string; a: number; list: string[]; /** 고를 것마다의 그림 */ pics?: string[] }[]; miss: string }
  | { kind: 'report'; recap: string[]; tail: string; stars: [number, number] });
export interface SpotDoc { id: string; zone: string; x: number; y: number; name: string; /** 캐릭터 번호 */ char?: number; /** 문 · 물건 그림 */ img?: string; w?: number; label?: string; when?: Cond; go: { if?: Cond; scene: string; /** 끝낸 장면이어도 할 일이 있다고 알린다 */ hot?: boolean }[]; /** 갈 곳이 없을 때의 말 */ idle: string }
export interface CaseDoc {
  title: string; job: string; stars: number; intro: string; /** 해결하면 얻는 칭호(lib/space/titles.ts 와 같은 열쇠) */ badge?: { id: string; label: string; icon: string }; /** 해결하면 모으는 검은 명함 그림 */ card?: string; faces: Record<string, Faces>; evidence: Record<string, Evidence>; start: string[];
  /** 이 장면을 끝내면 맡은 것 · 해결한 것 */ taken: string; solved: string;
  counts: { think: string[]; game: string[]; learn: string[] };
  todo: { if: Cond; text: string; /** 그 일을 하는 자리. 지도에 찍고 찾아가게 한다 */ spot?: string }[]; spots: SpotDoc[]; scenes: Record<string, SceneDoc>;
}
export interface CaseState { done: string[]; ev: string[]; seen: string[]; miss: number; hint: number; skip: number; talk: Record<string, { stage: number; hit: string[]; lamps: number }>; claims: Record<string, { option: string; evidence: string[] }>; hints: Record<string, number> }
export const LAMPS = 5;
/** 최고 난이도(GAME-312, 2026-12-29 사용자 「난이도 5점을 최고 난이도로 만들어서 더 어렵게」): 힌트 없음 · 심문 등불 3개 · 추리판은 다 채운 뒤 한꺼번에 채점하고 틀린 수만 알려 준다 */
export const TOP_LEVEL = 5, TOP_LAMPS = 3;
export const isTop = (doc: { stars: number }) => doc.stars >= TOP_LEVEL;
const lampsOf = (doc: CaseDoc) => (isTop(doc) ? TOP_LAMPS : LAMPS);
/** 지금 보이는 사건(2026-12-28 사용자 「앞사건을 깨야 다음사건이 보이게 … 직무별로 하나씩은 보이게」). 순서대로 받은 목록에서 직무마다 앞을 다 푼 데까지와 그다음 하나.
 *  존이 안 열려 못 푸는 사건은 보여 주되 뒤를 막지 않는다(막으면 그 직무를 더 할 수 없다).
 *  어려움부터는 도전 사건이라 안 풀어도 다음이 열린다(2026-12-29 사용자 「섞이게 짜 줘」: 존마다 쉬움 · 보통 · 어려움을 섞고 어려움은 건너뛸 수 있게) */
export const SKIP_LEVEL = 3;
/** begun: 시작한 사건. 나중에 앞쪽에 새 사건을 끼워 넣어도, 이미 시작했거나 푼 사건은 사라지지 않는다(GAME-363) */
export function shownCases(files: { id: string; job: string; solved: boolean; locked: boolean; stars: number; begun?: boolean }[]): Set<string> {
  const shown = new Set<string>(), stop = new Set<string>();
  for (const f of files) { if (stop.has(f.job)) { if (f.begun) shown.add(f.id); continue; } shown.add(f.id); if (!f.solved && !f.locked && f.stars < SKIP_LEVEL) stop.add(f.job); }
  return shown;
}
/** 이 사건을 열려면 지금 먼저 풀어야 하는 사건(CLS-142 날짜 페이지 안내). 이미 열렸으면 null. files 는 순서대로 */
export function blockedBy<T extends Parameters<typeof shownCases>[0][number]>(files: T[], id: string): T | null {
  const me = files.find((f) => f.id === id), shown = shownCases(files);
  if (!me || shown.has(id)) return null;
  return files.find((f) => f.job === me.job && shown.has(f.id) && !f.solved && !f.locked && f.stars < SKIP_LEVEL) ?? null;
}
export const newState = (doc: CaseDoc): CaseState => ({ done: [], ev: [...doc.start], seen: [], miss: 0, hint: 0, skip: 0, talk: {}, claims: {}, hints: {} });

export const meets = (s: CaseState, c?: Cond) => (c ?? []).every((x) => { const not = x[0] === '!', k = not ? x.slice(1) : x; return (k.startsWith('e:') ? s.ev.includes(k.slice(2)) : s.done.includes(k)) !== not; });
const add = (list: string[], x: string) => { if (!list.includes(x)) list.push(x); };
/** 금메달(stars 3)로 풀면 한 번 더 주는 발자국. DB case_file_save 와 같은 값 */
export const STAR_BONUS = 30;
export const starsOf = (doc: CaseDoc, s: CaseState) => { const r = Object.values(doc.scenes).find((x) => x.kind === 'report'); const [a, b] = r?.kind === 'report' ? r.stars : [4, 12], bad = s.miss + s.hint; return bad <= a ? 3 : bad <= b ? 2 : 1; };

export interface CaseSpot { id: string; zone: string; x: number; y: number; name: string; char?: number; img?: string; w?: number; label?: string; /** 지금 할 일이 있는 곳 */ hot: boolean }
export interface CaseFileView {
  id: string; title: string; job: string; stars: number; intro: string; taken: boolean; solved: boolean; everSolved: boolean;
  spots: CaseSpot[]; todo: { text: string; spot?: string }[]; evidence: Evidence[]; got: { ev: [number, number]; think: [number, number]; game: [number, number]; learn: [number, number] }; badge?: CaseDoc['badge']; card?: string; reward?: number; bonus: number; best?: number; score?: { stars: number; miss: number; hint: number; skip: number };
}
/** 의뢰인: 사건을 맡기는 장면이 있는 자리 */
export const hostOf = (doc: CaseDoc) => doc.spots.find((p) => p.go.some((g) => g.scene === doc.taken))?.id;
/** 의뢰인이 아닌 사람은 지금 만날 차례일 때만 보인다(2026-12-28 사용자 「당장 의뢰를 주는애가 아닌데도 마을에 보이는게 맞아?」). 가게와 문은 맡은 동안 그대로.
 *  해결한 사건은 자리를 하나도 보내지 않는다: 의뢰인 · 용의자 · 새로 단 문이 그 사람 화면에서만 사라진다(사용자 「해결하면 그 의뢰인은 안보이게」) */
export function viewCase(id: string, doc: CaseDoc, s: CaseState, everSolved = false): CaseFileView {
  const n = (l: string[]): [number, number] => [l.filter((x) => (x.startsWith('claim:') ? !!s.claims[x.slice(6)] : s.done.includes(x))).length, l.length], solved = s.done.includes(doc.solved), taken = s.done.includes(doc.taken);
  return {
    id, title: doc.title, job: doc.job, stars: doc.stars, intro: doc.intro, badge: doc.badge, card: doc.card, bonus: STAR_BONUS, taken, solved, everSolved: everSolved || solved,
    spots: solved ? [] : doc.spots.filter((p) => meets(s, p.when)).map((p) => ({ id: p.id, zone: p.zone, x: p.x, y: p.y, name: p.name, char: p.char, img: p.img, w: p.w, label: p.label, hot: p.go.some((g) => meets(s, g.if) && (g.hot || !s.done.includes(g.scene))) }))
      .filter((p, _, l) => !p.char || p.hot || hostOf(doc) === p.id),
    todo: solved || !taken ? [] : doc.todo.filter((t) => meets(s, t.if)).map((t) => ({ text: t.text, spot: t.spot })),
    evidence: taken ? s.ev.map((x) => doc.evidence[x]).filter(Boolean) : [],
    got: { ev: [s.ev.length, Object.keys(doc.evidence).length], think: n(doc.counts.think), game: n(doc.counts.game), learn: n(doc.counts.learn) },
    ...(solved ? { score: { stars: starsOf(doc, s), miss: s.miss, hint: s.hint, skip: s.skip } } : {}),
  };
}

export type SceneView = { id: string; bg: string; faces?: Record<string, Faces> } & Record<string, unknown> & { kind: SceneDoc['kind'] };
const facesFor = (doc: CaseDoc, who: string, beats: Beat[]) => Object.fromEntries([...new Set([who, ...beats.map((b) => b.who)])].filter((w) => doc.faces[w]).map((w) => [w, doc.faces[w]]));
/** 장면을 열 때 보낼 것. 정답 · 다음 대답 · 아직 안 연 힌트는 빠진다 */
export function sceneView(id: string, doc: CaseDoc, s: CaseState): SceneView {
  const c = doc.scenes[id], b = { id, bg: c.bg };
  switch (c.kind) {
    case 'story': return { ...b, kind: c.kind, who: c.who, role: c.role, beats: c.beats, faces: facesFor(doc, c.who, c.beats) };
    case 'talk': {
      const t = s.talk[id] ?? { stage: 0, hit: [], lamps: lampsOf(doc) }, st = c.stages[t.stage];
      return { ...b, kind: c.kind, who: c.who, role: c.role, stage: t.stage, coach: doc.stars === 1 && !t.stage && !t.hit.length, title: st.title, lines: st.lines.map(({ id: k, text }) => ({ id: k, text })), lamps: { left: t.lamps, max: lampsOf(doc) }, intro: t.stage || t.hit.length ? [] : c.intro, ...(c.crowd ? { crowd: c.crowd.map((w) => doc.faces[w]?.calm).filter(Boolean) } : {}), faces: facesFor(doc, c.who, [...c.intro, ...st.after]) };
    }
    case 'sudoku': return { ...b, kind: c.kind, title: c.title, help: c.help, puzzle: c.puzzle, icons: c.icons, names: c.names, boxW: c.boxW, boxH: c.boxH, mark: c.mark };
    case 'push': return { ...b, kind: c.kind, title: c.title, help: c.help, map: c.map };
    case 'pieces': return { ...b, kind: c.kind, title: c.title, help: c.help, img: c.img, cols: c.cols, rows: c.rows, seed: c.seed };
    case 'pairs': return { ...b, kind: c.kind, title: c.title, help: c.help, cards: c.cards, seed: c.seed };
    case 'fruit': return { ...b, kind: c.kind, title: c.title, help: c.help, icons: c.icons, names: c.names, w: c.w, h: c.h, goal: c.goal, seed: c.seed };
    case 'stroke': return { ...b, kind: c.kind, title: c.title, help: c.help, dots: c.dots, lines: c.lines };
    case 'lights': return { ...b, kind: c.kind, title: c.title, help: c.help, n: c.n, lit: c.lit, on: c.on, off: c.off };
    case 'echo': return { ...b, kind: c.kind, title: c.title, help: c.help, pads: c.pads, rounds: c.rounds, seed: c.seed };
    case 'cross': return { ...b, kind: c.kind, title: c.title, help: c.help, w: c.w, h: c.h, words: c.words.map((x, i) => ({ x: x.x, y: x.y, down: x.down, clue: x.clue, len: x.answer.length, got: s.seen.includes(`${id}:${i}`) ? x.answer : '' })) };
    case 'rebus': return { ...b, kind: c.kind, title: c.title, help: c.help, items: c.items.map((x, i) => ({ pic: x.pic, tip: x.tip, len: x.answers[0].replace(/\s/g, '').length, got: s.seen.includes(`${id}:${i}`) ? x.answers[0] : '' })) };
    case 'pipe': return { ...b, kind: c.kind, title: c.title, help: c.help, w: c.w, h: c.h, seed: c.seed, source: c.source, ends: c.ends };
    case 'robot': return { ...b, kind: c.kind, title: c.title, help: c.help, map: c.map, bot: c.bot, item: c.item, main: c.main, pack: c.pack };
    case 'lock': return { ...b, kind: c.kind, title: c.title, help: c.help, len: c.len, max: c.max, seed: c.seed };
    case 'diff': return { ...b, kind: c.kind, title: c.title, help: c.help, names: c.names, cols: c.cols, cells: c.cells };
    case 'links': return { ...b, kind: c.kind, title: c.title, help: c.help, words: mix(c.groups.flatMap((g) => g.words), c.seed), got: c.groups.filter((_, i) => s.seen.includes(`${id}:${i}`)) };
    case 'cipher': return { ...b, kind: c.kind, title: c.title, help: c.help, items: c.items.map((x, i) => ({ code: shift(x.word, x.by), tip: x.tip, got: s.seen.includes(`${id}:${i}`) ? x.word : '' })) };
    case 'fix': {
      const fixed = c.bugs.filter((_, i) => s.seen.includes(`${id}:${i}`)), n = s.hints[id] ?? 0, left = c.bugs.filter((x) => !fixed.includes(x));
      return { ...b, kind: c.kind, title: c.title, help: c.help, lang: c.lang, all: c.bugs.length, lines: c.lines.map(([code, note], i) => { const f = fixed.find((x) => x.line === i); return f ? { code: f.list[f.a][0], note: f.list[f.a][1], why: f.why } : { code, note }; }),
        open: c.bugs.flatMap((x, i) => (!fixed.includes(x) && s.seen.includes(`${id}:f${i}`) ? [{ line: x.line, list: x.list }] : [])), result: left.length ? c.before : c.after, hint: n && left[0] ? left[0].hint : '', full: !left.length };
    }
    case 'room': return { ...b, kind: c.kind, map: c.map, seen: s.seen, light: s.done.includes('light'), brush: !!c.brush && meets(s, c.brush), before: c.before, fine: c.fine, full: s.done.includes(id) };
    case 'count': return { ...b, kind: c.kind, title: c.title, help: c.help, heads: c.heads, rows: c.rows };
    case 'tape': return { ...b, kind: c.kind, title: c.title, help: c.help, from: c.from, to: c.to, frames: c.frames.map((f, i) => ({ i, at: f.at, img: f.img, got: !!f.give && s.ev.includes(f.give) })) };
    case 'sql': { const i = c.asks.findIndex((a) => !s.done.includes(a.ok)), a = c.asks[Math.max(0, i)], n = s.hints[a.ok] ?? 0; return { ...b, kind: c.kind, title: c.title, db: c.db, tables: c.tables, items: c.items, cols: c.cols, help: c.help, ask: { talk: a.talk, id: a.ok, type: a.type, label: a.label, ex: a.ex, title: a.title, hints: a.hints.slice(0, n), max: a.hints.length } }; }
    case 'desk': { const i = Math.max(0, c.asks.findIndex((a) => !s.done.includes(a.ok))), a = c.asks[i], n = s.hints[a.ok] ?? 0; return { ...b, kind: c.kind, title: c.title, help: c.help, back: c.back, app: c.app, skin: c.skin, ui: c.ui, period: c.period, pages: c.pages, step: [i + 1, c.asks.length], ask: { id: a.ok, title: a.title, text: a.text, pick: a.rows?.length ?? 0, unit: a.unit, hints: a.hints.slice(0, n), max: a.hints.length } }; }
    case 'sort': return { ...b, kind: c.kind, title: c.title, help: c.help, info: c.info, heads: c.heads, cards: c.cards.map(({ id: k, text, rows }) => ({ id: k, text, ...(rows ? { rows } : {}) })), bins: c.bins };
    case 'number': return { ...b, kind: c.kind, title: c.title, text: c.text, question: c.question, unit: c.unit };
    case 'board': return { ...b, kind: c.kind, ...(isTop(doc) ? { all: true } : {}), claims: c.claims.map((q) => ({ id: q.id, question: q.question, options: q.options, need: q.need, solved: s.claims[q.id] })) };
    case 'form': return { ...b, kind: c.kind, title: c.title, help: c.help, rows: c.rows.map(({ name, list, pics }) => ({ name, list, ...(pics ? { pics } : {}) })) };
    case 'report': return { ...b, kind: c.kind, recap: c.recap, tail: c.tail };
  }
}
/** 현장의 증거를 다 찾은 방은 끝난 것으로 친다. 방 아래 문까지 걸어가야만 끝나서, 위쪽 「나가기」로 나온 사람은 추리와 학습이 열리지 않았다(2026-12-28 학생 「아이패드로 하니까 추리랑 학습이 안 되네」).
 *  이미 그렇게 멈춘 기록도 불러올 때 풀린다 */
export function settleRooms(doc: CaseDoc, s: CaseState): CaseState {
  for (const [id, c] of Object.entries(doc.scenes)) if (c.kind === 'room' && !s.done.includes(id) && s.done.includes(doc.taken) && meets(s, c.need) && c.leave.need.every((x) => s.ev.includes(x))) s.done.push(id);
  return s;
}
/** 자리 앞에서 E: 갈 장면이 있으면 장면 이름, 없으면 그 사람의 한마디 */
export function enterSpot(doc: CaseDoc, s: CaseState, spot: string): { scene: string } | { idle: string; who: string } | null {
  const p = s.done.includes(doc.solved) ? undefined : doc.spots.find((x) => x.id === spot && meets(s, x.when));
  if (!p) return null;
  const g = p.go.find((x) => meets(s, x.if) && meets(s, doc.scenes[x.scene]?.need));
  return g ? { scene: g.scene } : { idle: p.idle, who: p.name };
}
/** 지금 열 수 있는 장면인가: 자리에서 갈 수 있거나, 방 안에서 열 수 있거나, 앞 장면을 끝냈다 */
export function canOpen(doc: CaseDoc, s: CaseState, id: string): boolean {
  const c = doc.scenes[id];
  if (!c || !meets(s, c.need)) return false;
  if (doc.spots.some((p) => meets(s, p.when) && p.go.find((g) => meets(s, g.if))?.scene === id)) return true;
  if (Object.entries(doc.scenes).some(([k, x]) => x.next === id && s.done.includes(k))) return true;
  return Object.values(doc.scenes).some((x) => x.kind === 'room' && meets(s, x.need) && Object.values(x.looks).some((t) => Object.values(t).flat().some((r) => r && meets(s, r.if) && r.more?.open?.some((o) => o.scene === id))));
}

export interface ActOut { ok?: boolean; text?: string; /** 틀린 카드, 줄, 칸(최고 난이도는 알려 주지 않는다) */ wrong?: string[]; /** 같은 카드를 두 번 틀리면 맞는 곳 */ fix?: Record<string, string>; /** 틀린 카드마다 어디를 볼지, 두 번 틀리면 이유 */ notes?: Record<string, string>; beats?: Beat[]; look?: { text: string; good: boolean; img?: string; note?: string; noteAt?: [number, number]; more?: Reply['more'] }; hint?: string; /** 새로 얻은 증거 */ got?: string[]; /** 장면이 끝났다 */ end?: boolean; next?: string; say?: string; /** 같은 장면을 다시 그린다 */ redo?: boolean; /** 센 수가 맞은 뒤 고를 말 */ says?: string[]; /** 손전등이 있다 */ light?: boolean; /** 가루 붓이 있다 */ brush?: boolean; /** 맞힌 낱말 */ word?: string; /** 낱말을 모두 맞혔다 · 방의 증거를 다 찾았다 */ full?: boolean; /** 찾은 묶음 */ group?: { name: string; words: string[] } }
const nums = (v: unknown, max = 40): number[] => (Array.isArray(v) ? v.slice(0, max).map(Number) : []), str = (v: unknown) => (typeof v === 'string' ? v.slice(0, 200) : '');
const strs = (v: unknown) => (Array.isArray(v) ? v.slice(0, 12).map(str) : []);
/** 장면 안에서 한 일을 채점하고 상태를 바꾼다. s 는 고쳐 쓴다. 이상한 요청은 null */
export function actScene(id: string, doc: CaseDoc, s: CaseState, a: Record<string, unknown>): ActOut | null {
  const out = actIn(id, doc, s, a);
  if (!out) return null;
  settleRooms(doc, s);
  return doc.scenes[id].kind === 'room' ? { ...out, full: s.done.includes(id) } : out;
}
function actIn(id: string, doc: CaseDoc, s: CaseState, a: Record<string, unknown>): ActOut | null {
  const c = doc.scenes[id], got: string[] = [];
  const give = (l?: string[]) => (l ?? []).forEach((x) => { if (!s.ev.includes(x)) { s.ev.push(x); got.push(x); } });
  const end = (more: ActOut = {}): ActOut => { add(s.done, id); give(c.give); return { ...more, ok: true, end: true, got, next: c.next, say: c.say }; };
  const bad = (text: string, more: ActOut = {}): ActOut => { s.miss++; return { ok: false, text, ...more }; };
  // 무엇이 틀렸는지 알려 준다(2026-12-30 사용자 「뭐가 틀렸는지도 말을안해줘?」). 최고 난이도는 맞은 수만
  const open = !isTop(doc);
  /** 숫자 문제를 세 번째 틀리면 정답을 알려 준다(막혀서 다음으로 못 가는 일이 없게) */
  const tired = (k: string) => { s.hints[k] = (s.hints[k] ?? 0) + 1; return open && s.hints[k] > 2; };
  switch (c.kind) {
    case 'story': return a.do === 'end' ? end() : null;
    // 쉬어 가는 퍼즐은 점수에 들지 않아 화면의 완성을 그대로 믿는다. 건너뛰면 표시만 남는다
    case 'sudoku': case 'push': case 'pieces': case 'pairs': case 'fruit': case 'stroke': case 'lights': case 'echo': case 'pipe': case 'robot': case 'lock': case 'diff': if (a.do !== 'end' && a.do !== 'skip') return null; if (a.do === 'skip' && !s.done.includes(id)) s.skip++; return end();
    // 낱말 놀이도 쉬어 가는 게임이라 틀려도 세지 않는다. 답은 맞힌 것만 보낸다
    case 'links': {
      if (a.do === 'skip') { if (!s.done.includes(id)) s.skip++; return end(); }
      const left = () => c.groups.some((_, k) => !s.seen.includes(`${id}:${k}`));
      if (a.do === 'end') return left() ? null : end();
      const pick = [...new Set(strs(a.pick))]; if (a.do !== 'group' || pick.length !== 4) return null;
      const n = c.groups.map((g) => g.words.filter((x) => pick.includes(x)).length), k = n.indexOf(4);
      if (k < 0) return { ok: false, text: Math.max(...n) === 3 ? '아까워요! 하나만 다른 묶음이에요.' : '이 네 개는 한 묶음이 아니에요.' };
      add(s.seen, `${id}:${k}`); return { ok: true, group: c.groups[k], full: !left() };
    }
    case 'cross': case 'rebus': case 'cipher': {
      if (a.do === 'skip') { if (!s.done.includes(id)) s.skip++; return end(); }
      const all = c.kind === 'cross' ? c.words.map((x) => [x.answer]) : c.kind === 'cipher' ? c.items.map((x) => [x.word]) : c.items.map((x) => x.answers), i = Number(a.i), w = Number.isInteger(i) ? all[i] : undefined, left = () => all.some((_, k) => !s.seen.includes(`${id}:${k}`));
      if (a.do === 'end') return left() ? null : end();
      if (!w) return null;
      if (a.do === 'first') return { hint: [...w[0]][0] };
      if (a.do !== 'word') return null;
      if (!w.some((x) => plainWord(x) === plainWord(str(a.answer)))) return { ok: false };
      add(s.seen, `${id}:${i}`);
      return { ok: true, word: w[0], full: !left() };
    }
    case 'talk': {
      const t = (s.talk[id] ??= { stage: 0, hit: [], lamps: lampsOf(doc) }), st = c.stages[t.stage], left = st.lines.filter((l) => l.ok && !t.hit.includes(l.id));
      if (a.do === 'next') { if (left.length) return null; if (t.stage + 1 >= c.stages.length) return end(); s.talk[id] = { stage: t.stage + 1, hit: [], lamps: lampsOf(doc) }; return { redo: true }; }
      const l = st.lines.find((x) => x.id === a.line);
      if (!l) return null;
      if (a.do === 'press') return { beats: l.press };
      if (a.do !== 'show' || !s.ev.includes(str(a.evidence))) return null;
      if (l.ok?.includes(str(a.evidence))) {
        if (t.hit.includes(l.id)) return { beats: [{ who: c.who, text: '그건 이미 인정했잖아요….' }] };
        t.hit.push(l.id);
        const [f, ...rest] = l.hit!, last = left.length === 1;
        return { ok: last, beats: [{ ...f, shout: '그 말, 이상해요!', hit: true }, ...rest, ...(last ? st.after : [{ who: '나', text: '(아직 이상한 말이 더 있는 것 같다. 계속 들어 보자.)' }])] };
      }
      // 증거는 맞는데 문장을 잘못 짚은 것은 틀림으로 세지 않는다(2026-12-28 학생 의견 「문장별로 따로 해야 하는지 모르고 왜 반응이 없나 싶었습니다」)
      if (left.some((x) => x.ok!.includes(str(a.evidence)))) return { beats: [{ who: '나', text: '(좋은 증거야. 그런데 이 문장이 아니라 다른 문장과 부딪히는 것 같아. 문장을 넘기면서 다시 찾아보자.)' }] };
      s.miss++; t.lamps--;
      const out = t.lamps <= 0; if (out) { t.lamps = lampsOf(doc); t.hit = []; }
      return { text: String(t.lamps), beats: [{ who: c.who, text: c.no?.[str(a.evidence)] ?? c.wrong }, { who: '나', text: out ? '(등불이 다 꺼졌다… 처음부터 다시 차근차근 들어 보자.)' : '(아니야. 이 말과 부딪히는 증거여야 해.)' }] };
    }
    case 'room': {
      if (a.do === 'leave') { const n = c.leave.need.filter((x) => !s.ev.includes(x)).length; return n ? { ok: false, text: c.leave.text.replace('{n}', String(n)) } : end(); }
      if (a.do !== 'look') return null;
      const thing = c.map.stations.flatMap((x) => x.things).find((x) => x.id === a.thing), tool = str(a.tool);
      if (!thing || (tool === 'light' && !s.done.includes('light')) || (tool === 'brush' && !(c.brush && meets(s, c.brush))) || (tool === 'compare' && !c.before)) return null;
      add(s.seen, thing.id);
      const r = c.looks[thing.id]?.[tool]?.find((x) => meets(s, x.if));
      if (!r) return { look: { good: false, text: (tool === 'compare' ? c.same ?? '어제와 똑같아요. 다른 곳을 볼까요?' : c.plain).replace('{name}', thing.name) } };
      const fresh = (r.give ?? []).some((x) => !s.ev.includes(x)) || (!!r.flag && !s.done.includes(r.flag));
      give(r.give); if (r.flag) add(s.done, r.flag);
      return { look: { text: r.text, good: !!r.good || fresh, img: r.img, note: r.note, noteAt: r.noteAt, more: r.more }, got, light: s.done.includes('light'), brush: !!c.brush && meets(s, c.brush) };
    }
    case 'count': {
      const v = nums(a.vals);
      if (v.length !== c.real.length) return null;
      const n = v.filter((x, i) => x === c.real[i]).length;
      if (n < v.length) return bad(c.almost && v.every((x, i) => x === c.almost!.vals[i]) ? c.almost.text : `맞게 센 것은 ${v.length}가지 중 ${n}가지예요.`);
      if (a.do === 'vals') return { ok: true, says: c.says };
      return [...new Set(nums(a.says))].sort().join() === c.sayOk.join() ? end() : bad('고른 것 가운데 표와 안 맞거나 빠진 것이 있어요.');
    }
    case 'tape': { const f = c.frames[Number(a.frame)]; if (a.do !== 'keep' || !f) return null; if (!f.give) return bad(f.no ?? '찾는 장면이 아니에요.'); give([f.give]); if (!c.frames.every((x) => !x.give || s.ev.includes(x.give))) return { ok: true, got, redo: true }; if (!c.next) { add(s.done, id); return { ok: true, got, redo: true }; } return end(); }
    case 'sql': {
      const q = c.asks.find((x) => !s.done.includes(x.ok));
      if (!q) return null;
      if (a.do === 'hint') { const n = s.hints[q.ok] ?? 0; if (n < q.hints.length) { s.hints[q.ok] = n + 1; s.hint++; } return { redo: true }; }
      if (a.do !== 'answer') return null;
      const v = q.type === 'nums' ? [...new Set(str(a.answer).match(/\d+/g) ?? [])].sort().join() : strs(a.answer).map((x) => x.trim()).sort().join('|');
      if (v !== answerOf(q)) return bad(q.miss);
      add(s.done, q.ok); give(q.give);
      return c.asks.every((x) => s.done.includes(x.ok)) ? end() : { ok: true, got, redo: true };
    }
    case 'desk': {
      const q = c.asks.find((x) => !s.done.includes(x.ok));
      if (!q) return null;
      if (a.do === 'hint') { const n = s.hints[q.ok] ?? 0; if (n < q.hints.length) { s.hints[q.ok] = n + 1; s.hint++; } return { redo: true }; }
      if (a.do !== 'answer') return null;
      const l = [...new Set(strs(a.rows))], n = q.rows ? l.filter((x) => q.rows!.includes(x)).length : 0;
      if (q.rows ? n !== q.rows.length || l.length !== n : a.answer === '' || Number(a.answer) !== q.num) return bad(q.miss.replace('{n}', String(n)), open && q.rows && q.rows.length > 1 ? { wrong: l.filter((x) => !q.rows!.includes(x)) } : {});
      add(s.done, q.ok); give(q.give);
      return c.asks.every((x) => s.done.includes(x.ok)) ? end() : { ok: true, got, redo: true };
    }
    case 'sort': { const w = (a.where && typeof a.where === 'object' ? a.where : {}) as Record<string, unknown>, n = c.cards.filter((x) => w[x.id] === x.bin).length; if (n === c.cards.length) return end();
      const wrong = c.cards.filter((x) => w[x.id] !== x.bin), text = `${c.cards.length}장 가운데 ${n}장이 맞아요.`; if (!open) return bad(text);
      const fix: Record<string, string> = {}, notes: Record<string, string> = {}; for (const x of wrong) { const k = `${id}:${x.id}`; s.hints[k] = (s.hints[k] ?? 0) + 1; if (s.hints[k] > 1) fix[x.id] = x.bin; const note = s.hints[k] > 1 ? x.why : x.hint; if (note) notes[x.id] = note; }
      return bad(`${text} 표시된 카드를 다시 골라 보세요.`, { wrong: wrong.map((x) => x.id), fix, notes }); }
    case 'fix': {
      const left = c.bugs.filter((_, i) => !s.seen.includes(`${id}:${i}`)), line = Number(a.line), i = c.bugs.findIndex((x) => x.line === line), x = c.bugs[i];
      if (a.do === 'end') return left.length ? null : end();
      if (a.do === 'hint') { if (left.length && !s.hints[id]) { s.hints[id] = 1; s.hint++; } return { redo: true }; }
      if (!c.lines[line] || (x && !left.includes(x))) return null;
      if (a.do === 'find') { if (x) { add(s.seen, `${id}:f${i}`); return { ok: true, redo: true }; } const t = tired(`${id}:find`), near = left.find((y) => !s.seen.includes(`${id}:f${c.bugs.indexOf(y)}`)); return bad(`${line + 1}번 줄은 맞게 쓰여 있어요.${t && near ? ` 살펴볼 곳은 ${near.line + 1}번 줄이에요.` : ' 줄마다 풀이를 읽고, 하려는 일과 다른 줄을 찾아보세요.'}`); }
      if (a.do !== 'fix' || !x || !s.seen.includes(`${id}:f${i}`) || !x.list[Number(a.pick)]) return null;
      if (Number(a.pick) !== x.a) return bad(tired(`${id}:${i}`) ? `정답은 「${x.list[x.a][0]}」이에요. ${x.why}` : '그렇게 바꾸면 아직 결과가 달라지지 않거나 다른 문제가 생겨요. 풀이를 다시 읽어 보세요.');
      add(s.seen, `${id}:${i}`); s.hints[id] = 0; return { ok: true, redo: true };
    }
    case 'number': return a.answer !== '' && Number(a.answer) === c.answer ? end() : bad(tired(id) ? `${c.miss} 정답: ${c.answer.toLocaleString('ko-KR')}${c.unit}. 왜 그런지 확인하고 적어 보세요.` : c.miss);
    case 'board': {
      if (a.do === 'done') return c.claims.every((q) => s.claims[q.id]) ? end() : null;
      if (isTop(doc)) {
        const w = (a.all && typeof a.all === 'object' ? a.all : {}) as Record<string, { option?: unknown; evidence?: unknown }>;
        if (a.do !== 'judge') return null;
        const picks = c.claims.map((q) => ({ q, o: Number(w[q.id]?.option), l: [...new Set(strs(w[q.id]?.evidence))] }));
        if (picks.some(({ q, o, l }) => !q.options[o] || l.length !== q.need || l.some((x) => !s.ev.includes(x)))) return null;
        const wrong = picks.filter(({ q, o, l }) => o !== q.a || !l.every((x) => q.ev.includes(x))).length;
        if (wrong) return bad(`${picks.length}개 가운데 ${wrong}개가 맞지 않아요. 답이 틀렸을 수도, 이은 증거가 약할 수도 있어요.`);
        for (const { q, o, l } of picks) s.claims[q.id] = { option: q.options[o], evidence: l };
        return { ok: true, text: '', redo: true };
      }
      const q = c.claims.find((x) => x.id === a.claim), l = [...new Set(strs(a.evidence))], o = Number(a.option);
      if (!q || s.claims[q.id] || !q.options[o] || l.length !== q.need || l.some((x) => !s.ev.includes(x))) return null;
      const good = l.every((x) => q.ev.includes(x));
      if (o === q.a && good) { s.claims[q.id] = { option: q.options[o], evidence: l }; return { ok: true, text: '' }; }
      // 어느 쪽이 틀렸는지, 어느 증거가 안 이어지는지 알려 준다. 세 번 틀리면 정답도(2026-12-30 사용자 「명확하지 않은 문제들은 명확하게수정해야할듯, 증거 연결하는것도 그렇고」)
      const name = (x: string) => `「${doc.evidence[x]?.name ?? x}」`, weak = l.filter((x) => !q.ev.includes(x));
      if (tired(`claim:${q.id}`)) { const can = q.ev.filter((x) => s.ev.includes(x)); return bad(`정답: ${q.options[q.a]}. 이을 증거: ${can.map(name).join(', ')}${can.length > q.need ? ` 가운데 ${q.need}개` : ''}. 왜 그런지 읽어 보고 이어 주세요.`, { wrong: weak }); }
      return o === q.a ? bad(`답은 맞았어요! 다시 고를 증거: ${weak.map(name).join(', ')}. ${q.tip ?? ''}`.trim(), { wrong: weak }) : bad(good ? '이은 증거는 좋아요. 그런데 답이 달라요. 증거를 다시 읽고 답을 바꿔 보세요.' : '답이 달라요. 증거를 다시 읽고 답부터 골라 보세요.');
    }
    case 'form': { const v = nums(a.pick), n = c.rows.filter((r, i) => v[i] === r.a).length; return n === c.rows.length ? end() : bad(c.miss.replace('{n}', String(n)), open ? { wrong: c.rows.flatMap((r, i) => (v[i] === r.a ? [] : [String(i)])) } : {}); }
    case 'report': return a.do === 'end' ? { ok: true, end: true } : null;
  }
}
const answerOf = (q: Ask) => q.answer;

/** 자료 점검: 없는 장면 · 없는 증거를 가리키는 곳을 모은다. 새 사건을 넣기 전에 돌린다 */
export function checkDoc(doc: CaseDoc): string[] {
  const bad: string[] = [], ev = (x: string, at: string) => { if (!doc.evidence[x]) bad.push(`${at}: 없는 증거 ${x}`); }, sc = (x: string, at: string) => { if (!doc.scenes[x]) bad.push(`${at}: 없는 장면 ${x}`); };
  const flags = new Set([...Object.keys(doc.scenes), ...Object.values(doc.scenes).flatMap((c) => (c.kind === 'sql' || c.kind === 'desk' ? c.asks.map((a) => a.ok) : c.kind === 'room' ? Object.values(c.looks).flatMap((t) => Object.values(t).flat().flatMap((r) => (r?.flag ? [r.flag] : []))) : []))]);
  const cond = (c: Cond | undefined, at: string) => (c ?? []).forEach((x) => { const k = x.replace('!', ''); if (k.startsWith('e:')) ev(k.slice(2), at); else if (!flags.has(k)) bad.push(`${at}: 없는 조건 ${k}`); });
  doc.start.forEach((x) => ev(x, 'start')); sc(doc.taken, 'taken'); sc(doc.solved, 'solved'); doc.todo.forEach((t) => { cond(t.if, 'todo'); if (t.spot && !doc.spots.some((p) => p.id === t.spot)) bad.push(`todo: 없는 자리 ${t.spot}`); });
  for (const p of doc.spots) { cond(p.when, p.id); p.go.forEach((g) => { cond(g.if, p.id); sc(g.scene, p.id); }); }
  for (const [k, c] of Object.entries(doc.scenes)) {
    cond(c.need, k); if (c.next) sc(c.next, k); c.give?.forEach((x) => ev(x, k));
    if (c.kind === 'talk') c.stages.forEach((st) => { if (!st.lines.some((l) => l.ok)) bad.push(`${k}: 거짓말이 없는 증언`); st.lines.forEach((l) => { l.ok?.forEach((x) => ev(x, k)); if (l.ok && !l.hit?.length) bad.push(`${k}: ${l.id} 대답 없음`); }); });
    if (c.kind === 'room') { c.leave.need.forEach((x) => ev(x, k)); const ids = new Set(c.map.stations.flatMap((x) => x.things.map((t) => t.id))); for (const [t, tools] of Object.entries(c.looks)) { if (!ids.has(t)) bad.push(`${k}: 없는 물건 ${t}`); Object.values(tools).flat().forEach((r) => { cond(r?.if, t); r?.give?.forEach((x) => ev(x, t)); r?.more?.open?.forEach((o) => sc(o.scene, t)); }); } }
    if (c.kind === 'tape') { c.frames.forEach((f) => { if (f.give) ev(f.give, k); }); if (!c.frames.some((f) => f.give)) bad.push(`${k}: 증거가 되는 장면이 없음`); }
    if (c.kind === 'sql') c.asks.forEach((q) => { q.give.forEach((x) => ev(x, k)); if (!answerOf(q)) bad.push(`${k}: ${q.ok} 정답 없음`); });
    if (c.kind === 'fix') c.bugs.forEach((x, i) => { if (!c.lines[x.line] || !x.list[x.a] || x.list.length < 3) bad.push(`${k}: ${i}번 고칠 곳`); if (x.list.some(([t]) => t === c.lines[x.line]?.[0])) bad.push(`${k}: 지금과 같은 줄이 보기에 있음`); });
    if (c.kind === 'desk') { const ids = c.pages.flatMap((p) => p.tables.flatMap((t) => { t.rows.forEach((x) => { if (x.cells.length !== t.heads.length) bad.push(`${k}: ${x.id} 칸 수`); }); return t.rows.map((x) => x.id); })); if (new Set(ids).size !== ids.length) bad.push(`${k}: 같은 줄 이름`); c.asks.forEach((q) => { q.give.forEach((x) => ev(x, k)); q.rows?.forEach((x) => { if (!ids.includes(x)) bad.push(`${k}: 없는 줄 ${x}`); }); if (!q.rows?.length && q.num === undefined) bad.push(`${k}: ${q.ok} 정답 없음`); }); }
    if (c.kind === 'board') c.claims.forEach((q) => { q.ev.forEach((x) => ev(x, k)); if (q.ev.length < q.need) bad.push(`${k}: ${q.id} 증거가 모자람`); });
  }
  return bad;
}
