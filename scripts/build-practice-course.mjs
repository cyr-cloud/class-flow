#!/usr/bin/env node
// 과정 복습 문제(PRAC-10, 2026-12-14): scripts/practice-course/*.mjs → content/practice/course.json(서버 전용, 정답 들어 있음)
//
//   node scripts/build-practice-course.mjs [bigbun-practice 경로]          만들기
//   node scripts/build-practice-course.mjs [bigbun-practice 경로] --check  다시 돌려 저장된 것과 같은지만 본다
//
// 코드 문제의 출력 예시는 브라우저와 같은 Pyodide 0.27.7(bigbun-practice/node_modules/pyodide)로 정답 코드를 두 번 돌려 만든다.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const ROOT = new URL('..', import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1');
const SRC = resolve(process.argv.slice(2).find((a) => !a.startsWith('--')) ?? '../bigbun-practice');
const OUT = join(ROOT, 'content/practice/course.json');
const CHECK = process.argv.includes('--check');
// --only=<과목>: 그 과목만 검사하고 저장하지 않는다(쓰는 중인 과목용). 삽화가 아직 없어도 넘어간다
const ONLY = process.argv.find((a) => a.startsWith('--only='))?.slice(7);
const COURSES = ONLY ? [ONLY] : ['prompt-design', 'verify-output', 'rag-basics', 'secure-spec', 'doc-data', 'doc-judge', 'doc-errors', 'test-data', 'agent-basics', 'agent-memory', 'agent-safety', 'agent-ops'];
// 과목·단원·문제 글에는 과정명·주차·일자·「수업」을 쓰지 않는다(2026-12-14 사용자 「과정 안 듣는 사람들도 문제 풀러 올텐데」). 과정 연결은 tags에만
const COURSE_WORDS = /새싹|SeSAC|\d+\s*주차|\d+\s*일차|^\d+일 |수업|교안|강의/i;
const normalize = (s) => s.replace(/\r\n?/g, '\n').split('\n').map((l) => l.replace(/\s+$/, '')).join('\n').replace(/\n+$/, '');
const EMOJI = /[\u{1F000}-\u{1FAFF}☀-➿⬀-⯿️‍]/u;

const { loadPyodide } = await import(pathToFileURL(join(SRC, 'node_modules/pyodide/pyodide.mjs')).href);
mkdirSync(join(ROOT, 'generated/pyodide-cache'), { recursive: true });
let out = '';
const py = await loadPyodide({ packageCacheDir: join(ROOT, 'generated/pyodide-cache'), stdout: (s) => { out += s + '\n'; }, stderr: (s) => { out += s + '\n'; } });
async function run(code) {
  out = '';
  await py.loadPackagesFromImports(code, { messageCallback: () => {} });
  const ns = py.globals.get('dict')();
  try { await py.runPythonAsync(code, { globals: ns }); } finally { ns.destroy(); }
  return normalize(out);
}

/** 마크다운 글의 물결(~)은 취소선이 되므로(「A~D … A~D」) 코드 밖에서만 \\~로 바꾼다 */
// 문제 본문을 구역으로 나눈다(2026-12-14 사용자 「어디까지가 스토리텔링이고 어디까지가 문제인지 한눈에 안 들어옴」).
// 이야기 = 「이 문제에서 배우는 것」 앞 전부(인용 > 표시는 뺀다) · 개념 = 배우는 것·알아 둘 말·다시 보기·예시 ·
// 문제 = 「**문제** —」 줄 또는 item.question · 할 일 = 주어진 변수·만들 함수·단계별로 할 일 · 푸는 방법 · 막힐 때. 코드 울타리 안은 자르지 않는다.
const CONCEPT = /^(이 문제에서 배우는 것|알아 둘 말|알아 둘 것|다시 보기|예시.*)$/;
const TASK = /^(주어진 변수|만들 함수|단계별로 할 일)$/;
// 이야기 삽화(PRAC-16, docs/practice-illustrations.md): content/practice/img 안의 파일만, 로그인 회원 전용 경로로
// 문제마다 삽화 1장(2026-12-14 사용자 「왜 이미지는 넣다 말았어?」) — 빠지면 빌드가 멈춘다
function imageOf(it) {
  if (!it.image) throw new Error(`${it.key}: 이야기 삽화(image)가 없어요. docs/practice-illustrations.md대로 만들어 넣어 주세요`);
  const { file, alt } = it.image;
  if (ONLY && file.startsWith('missing-') && alt?.length >= 10) return { src: '', alt };
  if (!/^[0-9a-f]{16}\.webp$/.test(file) || !existsSync(new URL(`../content/practice/img/${file}`, import.meta.url))) throw new Error(`${it.key}: 그림 ${file}이 content/practice/img에 없어요`);
  if (!alt || alt.length < 10) throw new Error(`${it.key}: 그림 설명(alt)을 적어 주세요`);
  return { src: `/api/practice/bank/img/${file}`, alt };
}

// 이야기 칸 줄바꿈(PRAC-32, 2026-12-17 사용자 「엔터좀」): 마크다운은 줄 하나만 바꾸면 한 문단으로 붙여 그린다.
// 서술·대사 줄마다 문단을 나누고(빈 줄), 말하는 사람 이름은 굵게. 코드 칸·표 안은 그대로. 문장은 바꾸지 않는다.
const SPEAKER = /^([가-힣A-Za-z][가-힣A-Za-z ]{0,7}): (["“])/;
function storyParagraphs(story) {
  const out = [], warns = [];
  let fence = false;
  for (const line of story.split('\n')) {
    if (/^```/.test(line)) { fence = !fence; out.push(line); continue; }
    if (fence || !line.trim()) { out.push(line); continue; }
    const table = /^\s*\|/.test(line), prev = out[out.length - 1];
    if (!table && !SPEAKER.test(line) && /[.!?요다]\s+["“]/.test(line)) warns.push(`대사가 서술과 같은 줄에 붙어 있어요: ${line.slice(0, 40)}`);
    if (prev !== undefined && prev.trim() && !(table && /^\s*\|/.test(prev))) out.push('');
    out.push(table ? line : line.replace(SPEAKER, '**$1**: $2'));
  }
  return { text: out.join('\n').replace(/\n{3,}/g, '\n\n'), warns };
}

function splitSections(md, it, warns = []) {
  const blocks = [];
  let cur = { key: 'story', lines: [] }, fence = false;
  for (const line of md.split('\n')) {
    if (/^```/.test(line)) fence = !fence;
    const m = !fence && /^\*\*([^*]+)\*\*(\s*—\s*)?(.*)$/.exec(line);
    if (m && (CONCEPT.test(m[1].trim()) || TASK.test(m[1].trim()) || ['문제', '푸는 방법', '막힐 때'].includes(m[1].trim()))) {
      blocks.push(cur);
      cur = { key: m[1].trim(), lines: [line], rest: m[3] };
    } else cur.lines.push(line);
  }
  blocks.push(cur);
  const join = (bs) => bs.map((b) => b.lines.join('\n')).join('\n').trim();
  const rawStory = join(blocks.filter((b) => b.key === 'story')).split('\n').map((l) => l.replace(/^>\s?/, '')).join('\n').trim();
  const { text: story, warns: sw } = storyParagraphs(rawStory);
  for (const w of sw) warns.push(`${it.key}: ${w}`);
  const concept = join(blocks.filter((b) => CONCEPT.test(b.key)));
  const task = join(blocks.filter((b) => TASK.test(b.key)));
  const q = blocks.find((b) => b.key === '문제');
  const how = blocks.find((b) => b.key === '푸는 방법');
  const help = blocks.find((b) => b.key === '막힐 때');
  const tail = (b) => (b ? [b.rest, ...b.lines.slice(1)].join('\n').trim() : '');
  const question = it.question ?? tail(q);
  if (!story || !concept || !question) throw new Error(`${it.key}: 이야기·개념·문제 구역이 모두 있어야 해요(문제 줄이 없으면 question 필드)`);
  if (q && it.question) throw new Error(`${it.key}: 본문 「문제」 줄과 question 필드가 겹쳐요`);
  return { story, concept, question, ...(task ? { task } : {}), ...(how ? { howto: tail(how) } : {}), ...(help ? { help: tail(help) } : {}) };
}

function mdTilde(md) {
  let fence = false;
  return md.split('\n').map((l) => {
    if (/^\s*```/.test(l)) { fence = !fence; return l; }
    return fence ? l : l.split(/(`[^`]*`)/).map((t) => (t.startsWith('`') ? t : t.replace(/(?<!\\)~/g, '\\~'))).join('');
  }).join('\n');
}

const BLANK = /\{\{([^{}]+)\}\}/g;
const MARK = /\s+#@([23])\s+(.+)$/;
const HINT = /^(\s*)#@1\s+(.+)$/;
/** {{낱말}}·#@ 표시가 붙은 코드 → 3단계 문제 한 벌. `#@1` 줄은 1단계(빈칸)에서만 주석으로 보인다 */
function steps(code) {
  const all = code.split('\n');
  const lines = all.filter((l) => !HINT.test(l));
  const plain = (l) => l.replace(MARK, '').replace(BLANK, '$1');
  const solution = lines.map(plain).join('\n');
  const blanks = [];
  const blankCode = all.map((l) => { const h = HINT.exec(l); return h ? `${h[1]}# ${h[2]}` : l.replace(MARK, '').replace(BLANK, (_, t) => { blanks.push(t); return `[[${blanks.length}]]`; }); }).join('\n');
  const hints = all.filter((l) => HINT.test(l)).length;
  if (hints && hints !== blanks.length) throw new Error(`빈칸 ${blanks.length}개인데 #@1 안내는 ${hints}줄이에요`);
  const indent = (l) => l.match(/^\s*/)[0];
  const line2 = lines.filter((l) => MARK.exec(l)?.[1] === '2');
  if (line2.length !== 1) throw new Error('#@2 줄은 하나여야 해요');
  const lineCode = lines.map((l) => { const m = MARK.exec(l); return m?.[1] === '2' ? `${indent(l)}# ▶ 여기에 한 줄: ${m[2]}` : plain(l); }).join('\n');
  const starter = '# 아래 ▶ 할 일을 보고 빈 곳의 코드를 직접 써 보세요\n' + lines.map((l) => { const m = MARK.exec(l); return m ? `${indent(l)}# ▶ 할 일: ${m[2]}` : plain(l); }).join('\n');
  return { blankCode, blanks, lineCode, lineAnswer: plain(line2[0]).trim(), starter, solution };
}

// 고르기 → 다른 형식(PRAC-42, scripts/practice-course/formats.mjs). 이야기·개념은 그대로, 「문제」 줄과 푸는 방법·막힐 때만 바꾼다
const { FORMATS, PLACE, LEVEL, AFTER } = await import(pathToFileURL(join(ROOT, 'scripts/practice-course/formats.mjs')).href);
const { EXTRA, ALT } = await import(pathToFileURL(join(ROOT, 'scripts/practice-course/extra.mjs')).href);
const { WORDS } = await import(pathToFileURL(join(ROOT, 'scripts/practice-course/words.mjs')).href);
const usedWords = new Set();
const usedFormats = new Set();
const HOWTO = {
  order: '카드를 **끌어서** 옮기거나 카드 오른쪽 **▲ ▼ 버튼**을 눌러 순서를 맞춘 뒤 「채점하기」를 누르세요.',
  pair: '왼쪽 항목마다 알맞은 **ㄱ · ㄴ · ㄷ**을 누른 뒤 「채점하기」를 누르세요.',
  group: '카드마다 들어갈 **칸 이름**을 누른 뒤 「채점하기」를 누르세요.',
  ox: '문장마다 **O**나 **X**를 누른 뒤 「채점하기」를 누르세요.',
  spot: '문제가 되는 **줄**을 눌러 고른 뒤 「채점하기」를 누르세요.',
  fill: '빈칸에 답을 쓰고 「채점하기」를 누르세요. 띄어쓰기와 대소문자는 달라도 괜찮아요.',
};
/** 원래 문제 글에서 「문제」·「푸는 방법」·「막힐 때」 구역을 새 글로 바꾼다 */
function reformat(it) {
  const f = FORMATS[it.key];
  if (!f && it.key in PLACE) {
    // 정답 보기 자리만 옮긴다(쏠림·연속 막기). 해설 첫 줄 번호도 함께 바꾼다
    const from = it.correct[0], to = PLACE[it.key];
    const move = (a) => { const b = [...a]; b.splice(to, 0, b.splice(from, 1)[0]); return b; };
    usedFormats.add(it.key);
    return { ...it, options: move(it.options), why: move(it.why), correct: [to], answer: it.answer.replace(/^정답: \*\*[①-⑤]/, `정답: **${'①②③④⑤'[to]}`) };
  }
  if (!f) return it;
  if (it.kind !== 'pick') throw new Error(`${it.key}: 고르기 문제만 형식을 바꿀 수 있어요`);
  usedFormats.add(it.key);
  const keep = [];
  let skip = false, fence = false;
  for (const line of it.problem.split('\n')) {
    if (/^```/.test(line)) fence = !fence;
    const m = !fence && /^\*\*([^*]+)\*\*(\s*—\s*)?(.*)$/.exec(line);
    const head = m ? m[1].trim() : '';
    if (head && (CONCEPT.test(head) || TASK.test(head) || ['문제', '푸는 방법', '막힐 때'].includes(head))) skip = ['문제', '푸는 방법', '막힐 때'].includes(head);
    if (!skip) keep.push(line);
  }
  const problem = `${keep.join('\n').trimEnd()}\n\n**문제** — ${f.question}\n\n**푸는 방법** — ${HOWTO[f.mode ?? f.kind]}`;
  const { options: _o, correct: _c, why: _w, question: _q, hint: _h, answer: _a, ...rest } = it;
  const { question: _fq, ...data } = f;
  return { ...rest, ...data, problem };
}
/** 문제마다 늘 같은 섞기(다시 빌드해도 같다). 정답 순서 그대로는 나오지 않는다 */
function shuffled(n, seed) {
  for (let k = 0; ; k++) {
    const o = Array.from({ length: n }, (_, i) => [createHash('sha1').update(`${seed}:${k}:${i}`).digest('hex'), i]).sort((a, b) => (a[0] < b[0] ? -1 : 1)).map((x) => x[1]);
    if (o.some((x, i) => x !== i)) return o;
  }
}

const items = [];
const theory = [];
for (const name of COURSES) {
  const { COURSE, ITEMS } = await import(pathToFileURL(join(ROOT, 'scripts/practice-course', `${name}.mjs`)).href);
  // 단원 이론 쪽(PRAC-19): <과목>.theory.mjs의 THEORY[단원] = { title, body }. 단원마다 1쪽이 있어야 빌드된다
  const units = [...new Set(ITEMS.map((it) => it.unit))];
  const theoryFile = join(ROOT, 'scripts/practice-course', `${name}.theory.mjs`);
  if (!existsSync(theoryFile)) throw new Error(`${name}: 단원 이론 쪽 파일(${name}.theory.mjs)이 없어요`);
  const { THEORY } = await import(pathToFileURL(theoryFile).href);
  for (const k of Object.keys(THEORY)) if (!units.includes(k)) throw new Error(`${name}: 문제에 없는 단원의 이론 쪽이에요: ${k}`);
  units.forEach((unit, i) => {
    const t = THEORY[unit];
    if (!t?.title || !t?.body) throw new Error(`${name}: 단원 「${unit}」의 이론 쪽(title·body)이 없어요`);
    for (const head of ['이 단원에서 배우는 것', '핵심 개념', '좋은 예와 아쉬운 예', '흔한 실수', '한 줄 정리']) if (!t.body.includes(`**${head}`)) throw new Error(`${unit}: 이론 쪽에 「${head}」 구역이 없어요`);
    for (const x of [t.title, t.body]) {
      if (COURSE_WORDS.test(x)) throw new Error(`${unit}: 이론 쪽에 과정명·주차·일자·수업 표현이 있어요: ${COURSE_WORDS.exec(x)[0]}`);
      if (EMOJI.test(x)) throw new Error(`${unit}: 이론 쪽에 이모지는 쓰지 않아요`);
    }
    if (t.body.length > 3500) throw new Error(`${unit}: 이론 쪽은 한 화면 분량(3500자 이내)으로 써요`);
    // 번호는 단원 번호와 같게: 「⓪ …」로 시작하는 입문 단원이 맨 앞에 오면 0부터(PRAC-29). 기존 ①~ 단원의 번호(읽음 기록·주소)가 밀리지 않는다
    const base0 = units[0]?.startsWith('⓪') ? 0 : 1;
    theory.push({ subject: COURSE.subject, n: i + base0, unit, title: t.title, body: mdTilde(t.body) });
  });
  const warns = [], slots = [];
  // 순서는 이론 쪽을 따르는 파일 순서 그대로, 같은 이론 문제만 붙인다(PRAC-42 AFTER)
  const ordered = ITEMS.map((x) => (x.key in LEVEL ? { ...x, level: LEVEL[x.key] } : x));
  for (const [prev, key] of AFTER) {
    const at = ordered.findIndex((x) => x.key === key);
    if (at < 0) continue;
    const [moved] = ordered.splice(at, 1);
    const to = ordered.findIndex((x) => x.key === prev);
    if (to < 0 || ordered[to].unit !== moved.unit) throw new Error(`${key}: 같은 단원 안에서만 옮길 수 있어요`);
    ordered.splice(to + 1, 0, moved);
  }
  // 직접 쓰는 용어 문제(PRAC-43): 같은 이론 문제 바로 뒤에 넣고, 이어지는 장면이라 삽화를 함께 쓴다
  for (const { after, ...x } of EXTRA[COURSE.subject] ?? []) {
    const at = ordered.findIndex((o) => o.key === after);
    if (at < 0 || ordered.some((o) => o.key === x.key)) throw new Error(`${x.key}: after ${after}가 없거나 키가 겹쳐요`);
    const image = { ...ordered[at].image, ...(ALT[x.key] ? { alt: ALT[x.key] } : {}) };
    const [answer] = x.blanks[0], shown = [image.alt, x.title, x.question, x.problem, x.fill, x.label[0]].join('\n').toLowerCase();
    if (answer.length > 1 && shown.includes(answer.toLowerCase())) throw new Error(`${x.key}: 문제 글에 답 「${answer}」이 그대로 있어요`);
    ordered.splice(at + 1, 0, { ...x, unit: ordered[at].unit, image });
  }
  for (const raw of ordered) {
    const it = reformat(raw);
    const id = 'LB-' + createHash('sha1').update(`course:${COURSE.key}:${it.key}`).digest('hex').slice(0, 10);
    if (!Number.isInteger(it.level) || it.level < 1 || it.level > 5) throw new Error(`${it.key}: 난이도(level 1~5)를 적어요`);
    const base = { id, origin: '자체 제작', subject: COURSE.subject, unit: it.unit, kind: it.kind, title: it.title, level: it.level, problem: mdTilde(it.problem), sections: { ...Object.fromEntries(Object.entries(splitSections(it.problem, it, warns)).map(([k, v]) => [k, mdTilde(v)])), image: imageOf(it) }, ...(COURSE.tags ? { tags: COURSE.tags } : {}) };
    for (const t of [it.unit, it.title, it.problem, it.answer ?? '', it.code ?? '', it.hint ?? '', ...(it.options ?? []), ...(it.why ?? []).map((w) => w ?? ''), it.fill ?? '', ...(it.label ?? []), ...(it.blankHint ?? []), ...(it.cards ?? []), ...(it.left ?? []), ...(it.right ?? []), ...(it.lines ?? [])]) if (COURSE_WORDS.test(t)) throw new Error(`${it.key}: 화면 글에 과정명·주차·일자·수업 표현이 있어요: ${COURSE_WORDS.exec(t)[0]}`);
    for (const t of [it.title, it.problem, it.answer ?? '', it.code ?? '', it.hint ?? '', ...(it.options ?? []), ...(it.why ?? []).map((w) => w ?? ''), it.fill ?? '', ...(it.label ?? []), ...(it.blankHint ?? []), ...(it.cards ?? []), ...(it.left ?? []), ...(it.right ?? []), ...(it.lines ?? [])]) if (EMOJI.test(t)) throw new Error(`${it.key}: 이모지는 쓰지 않아요`);
    if (items.length && it.level > items[items.length - 1].level + 1) throw new Error(`${it.key}: 앞 문제보다 난이도가 두 칸 넘게 올라요`);
    if (it.kind === 'pick') {
      if (!it.options?.length || !it.correct?.length || it.correct.some((c) => c < 0 || c >= it.options.length)) throw new Error(`${it.key}: 보기·정답 확인`);
      // 객관식 품질(PRAC-31, 2026-12-17 사용자 「정답 선택지가 항상 길다」「2,3번에 몰려있다」「최소 4지선다로」)
      if (it.options.length < 4) throw new Error(`${it.key}: 고르기는 보기를 4개 이상 둬요(지금 ${it.options.length}개)`);
      { const len = (s) => s.replace(/[`*\s]/g, '').length, wrong = it.options.filter((_, i) => !it.correct.includes(i));
        const ratio = it.correct.reduce((n, c) => n + len(it.options[c]), 0) / it.correct.length / (wrong.reduce((n, o) => n + len(o), 0) / wrong.length);
        if (ratio > 1.3) warns.push(`${it.key}: 정답 보기가 오답 평균보다 ${ratio.toFixed(2)}배 길어요(1.3배 이하로)`); }
      if (it.correct.length === 1) slots.push(it.correct[0]);
      if (it.correct.length === 1 && (it.why?.length !== it.options.length || it.options.some((_, i) => !it.correct.includes(i) && !it.why[i]))) throw new Error(`${it.key}: 틀린 보기마다 why(까닭)를 적어요`);
      if (it.correct.length > 1 && !it.hint) throw new Error(`${it.key}: 여러 개 고르기는 hint를 적어요`);
      items.push({ ...base, options: it.options, correct: it.correct, ...(it.why ? { why: it.why.map((w) => (w ? mdTilde(w) : null)) } : {}), ...(it.hint ? { hint: mdTilde(it.hint) } : {}), answer: mdTilde(it.answer) });
    } else if (it.kind === 'fill') {
      const n = [...it.fill.matchAll(/\[\[(\d+)\]\]/g)].length;
      if (n !== it.blanks.length) throw new Error(`${it.key}: 빈칸 수와 답 수가 달라요`);
      if (it.label?.length !== n || it.blankHint?.length !== n) throw new Error(`${it.key}: 빈칸마다 label·blankHint를 적어요`);
      // 낱말 보기(PRAC-44): 첫 낱말만 정답이고 나머지는 허용 답이 아니어야 한다. 보이는 차례는 섞는다
      let words;
      if (WORDS[it.key]) {
        usedWords.add(it.key);
        const w = WORDS[it.key].split(' / '), ok = new Set(it.blanks[0].map((b) => b.replace(/\s+/g, '').toLowerCase()));
        if (n !== 1 || w.length !== 4 || new Set(w).size !== 4 || w.some((x, i) => ok.has(x.replace(/\s+/g, '').toLowerCase()) !== (i === 0))) throw new Error(`${it.key}: 낱말 보기는 빈칸 하나, 낱말 넷, 첫 낱말만 정답이어야 해요`);
        words = shuffled(4, id).map((i) => w[i]);
      }
      items.push({ ...base, fill: it.fill, label: it.label, blanks: it.blanks, blankHint: it.blankHint.map(mdTilde), ...(words ? { words } : {}), answer: mdTilde(it.answer) });
    } else if (it.kind === 'order') {
      if (it.cards.length < 3 || new Set(it.cards).size !== it.cards.length || !it.hint) throw new Error(`${it.key}: 순서 카드 3장 이상(겹치지 않게)과 hint를 적어요`);
      const o = shuffled(it.cards.length, id); // o[보이는 자리] = 정답 순서
      items.push({ ...base, cards: o.map((x) => it.cards[x]), correct: it.cards.map((_, k) => o.indexOf(k)), hint: mdTilde(it.hint), answer: mdTilde(it.answer) });
    } else if (it.kind === 'match') {
      if (!it.hint || it.pairs.length !== it.left.length || it.pairs.some((p) => !(p >= 0 && p < it.right.length)) || new Set(it.pairs).size !== it.right.length) throw new Error(`${it.key}: 짝·칸을 확인해요(비는 칸이 없어야 해요)`);
      const o = it.mode === 'pair' ? shuffled(it.right.length, id) : it.right.map((_, i) => i);
      items.push({ ...base, mode: it.mode, left: it.left, right: o.map((x) => it.right[x]), correct: it.pairs.map((p) => o.indexOf(p)), hint: mdTilde(it.hint), answer: mdTilde(it.answer) });
    } else if (it.kind === 'spot') {
      if (it.lines.length < 3 || !it.correct.length || it.correct.some((c) => !it.lines[c]) || !it.hint) throw new Error(`${it.key}: 줄·정답·hint를 확인해요`);
      items.push({ ...base, lines: it.lines, correct: it.correct, hint: mdTilde(it.hint), answer: mdTilde(it.answer) });
    } else if (it.kind === 'steps') {
      const s = steps(it.code);
      const a = await run(s.solution), b = await run(s.solution);
      if (!a || a !== b) throw new Error(`${it.key}: 출력이 없거나 돌릴 때마다 달라요`);
      const filled = s.blankCode.split('\n').filter((l, i) => !HINT.test(it.code.split('\n')[i])).join('\n').replace(/\[\[(\d+)\]\]/g, (_, k) => s.blanks[k - 1]);
      if (filled !== s.solution) throw new Error(`${it.key}: 빈칸을 채워도 정답 코드와 달라요`);
      items.push({ ...base, answer: '', step: { ...s, expected: a, files: [] } });
    } else throw new Error(`${it.key}: 모르는 종류 ${it.kind}`);
  }
  // 정답 번호 쏠림: 한 번호가 40%를 넘으면 경고(한 개 고르기만 센다)
  for (let n = 0; n < 5; n++) { const k = slots.filter((x) => x === n).length; if (slots.length >= 5 && k / slots.length > 0.4) warns.push(`${COURSE.subject}: 정답이 ${n + 1}번에 ${k}/${slots.length}개 몰려 있어요(40% 이하로)`); }
  for (const w of warns) console.warn(`[경고] ${w}`);
}

if (ONLY) {
  for (const i of items) if (i.step) console.log(`--- ${i.title}\n${i.step.expected}`);
  console.log(`${ONLY}: ${items.length}문제, 이론 ${theory.length}쪽`, items.reduce((m, i) => { const k = i.mode ?? i.kind; m[k] = (m[k] ?? 0) + 1; return m; }, {}));
  if (process.argv.includes('--solve')) writeFileSync(join(ROOT, `generated/solve-${ONLY}.json`), JSON.stringify({ items, theory }, null, 1));
  process.exit(0);
}
for (const k of Object.keys(WORDS)) if (!usedWords.has(k)) throw new Error(`words.mjs: 없는 문제이거나 쓰기 문제가 아니에요: ${k}`);
for (const k of [...Object.keys(FORMATS), ...Object.keys(PLACE)]) if (!usedFormats.has(k)) throw new Error(`formats.mjs: 없는 문제예요: ${k}`);

const json = JSON.stringify({ version: 1, items, theory }, null, 1) + '\n';
if (CHECK) {
  const same = readFileSync(OUT, 'utf8').replace(/\r\n/g, '\n') === json;
  console.log(`검사 ${items.length}문제 · ${same ? '저장된 것과 같음' : '저장된 것과 다름(다시 만들어야 함)'}`);
  process.exit(same ? 0 : 1);
}
writeFileSync(OUT, json);
console.log(`과정 복습 ${items.length}문제 · 이론 ${theory.length}쪽 → content/practice/course.json`);
console.log(items.reduce((m, i) => { const k = i.mode ?? i.kind; m[k] = (m[k] ?? 0) + 1; return m; }, {}));
for (const i of items) if (i.step) console.log(`--- ${i.title}\n${i.step.expected}`);
