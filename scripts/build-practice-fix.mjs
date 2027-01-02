#!/usr/bin/env node
// 코드 고치기 문제(PRAC-48, 2027-01-03): scripts/practice-fix/*.mjs → content/practice/fix.json(서버 전용, 정답 코드와 해설이 들어 있음)
//
//   node scripts/build-practice-fix.mjs [bigbun-practice 경로]          만들기
//   node scripts/build-practice-fix.mjs [bigbun-practice 경로] --check  다시 돌려 저장된 것과 같은지만 본다
//
// 코드가 미리 채워진 문제 세 가지: edit 읽고 고치기 / bug 깨진 것 고치기 / add 하나 덧붙이기.
// 출력 예시는 손으로 적지 않는다. 브라우저와 같은 Pyodide 0.27.7(bigbun-practice/node_modules/pyodide)로 정답 코드를 두 번 돌려 만든다.
// 처음 코드도 실제로 돌려 본다: 그대로 내면 통과하지 않아야 하고(출력이 다르거나 에러), edit과 add는 에러 없이 돌아야 한다.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const ROOT = new URL('..', import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1');
const SRC = resolve(process.argv.slice(2).find((a) => !a.startsWith('--')) ?? '../bigbun-practice');
const OUT = join(ROOT, 'content/practice/fix.json');
const CHECK = process.argv.includes('--check');
const COURSES = ['python-first'];
const MODES = ['edit', 'bug', 'add'];
const normalize = (s) => s.replace(/\r\n?/g, '\n').split('\n').map((l) => l.replace(/\s+$/, '')).join('\n').replace(/\n+$/, '');
// 화면 글 규칙: 과정명과 일자, 이모지, 가운뎃점, 쓰지 않기로 한 낱말(비교하다, 종류, 이유, 버튼으로 쓴다)
const COURSE_WORDS = /새싹|SeSAC|\d+\s*주차|\d+\s*일차|수업|교안|강의/i;
const EMOJI = /[\u{1F000}-\u{1FAFF}☀-➿⬀-⯿️‍]/u;
const BANNED = /\u00b7|견주|갈래|까닭|단추/;

const { loadPyodide } = await import(pathToFileURL(join(SRC, 'node_modules/pyodide/pyodide.mjs')).href);
mkdirSync(join(ROOT, 'generated/pyodide-cache'), { recursive: true });
let out = '';
const py = await loadPyodide({ packageCacheDir: join(ROOT, 'generated/pyodide-cache'), stdout: (s) => { out += s + '\n'; }, stderr: (s) => { out += s + '\n'; } });
/** 브라우저 일꾼(public/py-worker.js)처럼 문제마다 새 이름 공간에서 돌린다. 에러가 나면 ok: false와 에러 마지막 줄 */
async function run(code) {
  out = '';
  const ns = py.globals.get('dict')();
  try {
    await py.runPythonAsync(code, { globals: ns });
    return { ok: true, out: normalize(out) };
  } catch (e) {
    return { ok: false, out: normalize(out), error: String(e?.message ?? e).trim().split('\n').filter(Boolean).at(-1) };
  } finally { ns.destroy(); }
}

const items = [];
// 공개 플래그(open)와 2배 SQL 적용 여부(bonus)는 원본 파일의 COURSE에서 옮겨 적는다. 화면과 정답 키 적재가 이 값만 본다
const flags = { open: false, bonus: false };
// 파이썬 기초에 붙는 문제의 단원은 훈련장 장 이름(「1. 출력 print」 꼴)이어야 그 장 아래에 들어간다
const CHAPTER = /^\d{1,2}\. \S/;
const ids = new Set();
const report = [];
for (const name of COURSES) {
  const { COURSE, ITEMS } = await import(pathToFileURL(join(ROOT, 'scripts/practice-fix', `${name}.mjs`)).href);
  flags.open ||= COURSE.open === true; flags.bonus ||= COURSE.bonus === true;
  for (const it of ITEMS) {
    const fail = (msg) => { throw new Error(`${it.key}: ${msg}`); };
    if (!MODES.includes(it.mode)) fail(`mode는 ${MODES.join(', ')} 가운데 하나여야 해요`);
    if (!it.unit || !it.title || !it.story?.length || !it.todo?.length) fail('단원, 제목, 이야기(story), 할 일(todo)을 적어요');
    if (COURSE.subject === 'python' && !CHAPTER.test(it.unit)) fail('파이썬 기초 문제의 단원은 훈련장 장 이름이어야 해요(예: 1. 출력 print)');
    if (!Number.isInteger(it.level) || it.level < 1 || it.level > 5) fail('난이도(level 1~5)를 적어요');
    if (!it.explain?.length || it.explain.length > 2) fail('해설(explain)은 한두 줄로 적어요');
    const starter = it.starter.replace(/\s+$/, ''), solution = it.solution.replace(/\s+$/, '');
    if (!starter || !solution || starter === solution) fail('처음 코드와 정답 코드가 있어야 하고 서로 달라야 해요');
    for (const code of [starter, solution]) if (/\binput\s*\(/.test(code)) fail('input()은 쓰지 않아요(브라우저에서 값을 받을 수 없어요)');
    for (const t of [it.unit, it.title, ...it.story, ...it.todo, ...it.explain, starter, solution]) {
      if (COURSE_WORDS.test(t)) fail(`과정명, 주차, 일자, 수업 표현이 있어요: ${COURSE_WORDS.exec(t)[0]}`);
      if (EMOJI.test(t)) fail('이모지는 쓰지 않아요');
      if (BANNED.test(t)) fail(`쓰지 않는 글자나 낱말이 있어요: ${BANNED.exec(t)[0]}`);
    }
    // 정답 코드: 두 번 돌려 같은 출력이 나와야 출력 예시로 쓴다
    const a = await run(solution), b = await run(solution);
    if (!a.ok) fail(`정답 코드가 돌지 않아요: ${a.error}`);
    if (!a.out || a.out !== b.out) fail('정답 코드의 출력이 없거나 돌릴 때마다 달라요');
    // 처음 코드: 그대로 내면 통과하면 안 된다. edit과 add는 「도는 코드」라 에러가 없어야 하고, bug는 에러가 나거나 출력이 달라야 한다
    const s = await run(starter);
    if (s.ok && s.out === a.out) fail('처음 코드를 그대로 내도 통과해요(출력이 정답과 같아요)');
    if (it.mode !== 'bug' && !s.ok) fail(`${it.mode} 문제의 처음 코드는 에러 없이 돌아야 해요: ${s.error}`);
    if (it.mode === 'add' && !a.out.startsWith(s.out)) fail('하나 덧붙이기는 처음 코드의 출력 뒤에 줄이 더 붙어야 해요');
    const id = 'LB-' + createHash('sha1').update(`fix:${COURSE.key}:${it.key}`).digest('hex').slice(0, 10);
    if (ids.has(id)) fail('키가 겹쳐요');
    ids.add(id);
    const problem = `${it.story.map((l) => `> ${l}`).join('\n>\n')}\n\n**할 일**\n\n${it.todo.map((t) => `- ${t}`).join('\n')}`;
    items.push({ id, origin: '자체 제작', subject: COURSE.subject, unit: it.unit, kind: 'fix', mode: it.mode, title: it.title, level: it.level, problem,
      answer: it.explain.map((l) => `- ${l}`).join('\n'), fix: { starter, solution, expected: a.out } });
    report.push(`--- [${it.mode}] ${it.title}\n처음 코드: ${s.ok ? `돌아감, 출력이 정답과 다름\n${s.out.split('\n').map((l) => `    ${l}`).join('\n')}` : `에러 (${s.error})`}\n출력 예시:\n${a.out.split('\n').map((l) => `    ${l}`).join('\n')}`);
  }
}

const json = JSON.stringify({ version: 1, ...flags, items }, null, 1) + '\n';
const count = items.reduce((m, i) => ({ ...m, [i.mode]: (m[i.mode] ?? 0) + 1 }), {});
if (CHECK) {
  const same = readFileSync(OUT, 'utf8').replace(/\r\n/g, '\n') === json;
  console.log(`검사 ${items.length}문제, ${same ? '저장된 것과 같음' : '저장된 것과 다름(다시 만들어야 함)'}`);
  process.exit(same ? 0 : 1);
}
writeFileSync(OUT, json);
console.log(report.join('\n'));
console.log(`코드 고치기 ${items.length}문제 → content/practice/fix.json`, count, flags.open ? '공개' : '숨김(개발 서버에서만)', flags.bonus ? '2배 표시' : '1배 표시');
