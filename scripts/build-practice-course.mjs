#!/usr/bin/env node
// 과정 복습 문제(PRAC-10, 2026-12-14): scripts/practice-course/*.mjs → content/practice/course.json(서버 전용, 정답 들어 있음)
//
//   node scripts/build-practice-course.mjs [bigbun-practice 경로]          만들기
//   node scripts/build-practice-course.mjs [bigbun-practice 경로] --check  다시 돌려 저장된 것과 같은지만 본다
//
// 코드 문제의 출력 예시는 브라우저와 같은 Pyodide 0.27.7(bigbun-practice/node_modules/pyodide)로 정답 코드를 두 번 돌려 만든다.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const ROOT = new URL('..', import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1');
const SRC = resolve(process.argv.slice(2).find((a) => !a.startsWith('--')) ?? '../bigbun-practice');
const OUT = join(ROOT, 'content/practice/course.json');
const CHECK = process.argv.includes('--check');
const COURSES = ['sesac-w3'];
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
function mdTilde(md) {
  let fence = false;
  return md.split('\n').map((l) => {
    if (/^\s*```/.test(l)) { fence = !fence; return l; }
    return fence ? l : l.split(/(`[^`]*`)/).map((t) => (t.startsWith('`') ? t : t.replace(/(?<!\\)~/g, '\\~'))).join('');
  }).join('\n');
}

const BLANK = /\{\{([^{}]+)\}\}/g;
const MARK = /\s+#@([23])\s+(.+)$/;
/** {{낱말}}·#@ 표시가 붙은 코드 → 3단계 문제 한 벌 */
function steps(code) {
  const lines = code.split('\n');
  const plain = (l) => l.replace(MARK, '').replace(BLANK, '$1');
  const solution = lines.map(plain).join('\n');
  const blanks = [];
  const blankCode = lines.map((l) => l.replace(MARK, '').replace(BLANK, (_, t) => { blanks.push(t); return `[[${blanks.length}]]`; })).join('\n');
  const indent = (l) => l.match(/^\s*/)[0];
  const line2 = lines.filter((l) => MARK.exec(l)?.[1] === '2');
  if (line2.length !== 1) throw new Error('#@2 줄은 하나여야 해요');
  const lineCode = lines.map((l) => { const m = MARK.exec(l); return m?.[1] === '2' ? `${indent(l)}# ▶ 여기에 한 줄: ${m[2]}` : plain(l); }).join('\n');
  const starter = '# 아래 ▶ 할 일을 보고 빈 곳의 코드를 직접 써 보세요\n' + lines.map((l) => { const m = MARK.exec(l); return m ? `${indent(l)}# ▶ 할 일: ${m[2]}` : plain(l); }).join('\n');
  return { blankCode, blanks, lineCode, lineAnswer: plain(line2[0]).trim(), starter, solution };
}

const items = [];
for (const name of COURSES) {
  const { COURSE, ITEMS } = await import(pathToFileURL(join(ROOT, 'scripts/practice-course', `${name}.mjs`)).href);
  for (const it of ITEMS) {
    const id = 'LB-' + createHash('sha1').update(`course:${COURSE.key}:${it.key}`).digest('hex').slice(0, 10);
    const base = { id, origin: '자체 제작', subject: COURSE.subject, unit: it.unit, kind: it.kind, title: it.title, problem: mdTilde(it.problem) };
    for (const t of [it.title, it.problem, it.answer ?? '', ...(it.options ?? []), it.fill ?? '']) if (EMOJI.test(t)) throw new Error(`${it.key}: 이모지는 쓰지 않아요`);
    if (it.kind === 'pick') {
      if (!it.options?.length || !it.correct?.length || it.correct.some((c) => c < 0 || c >= it.options.length)) throw new Error(`${it.key}: 보기·정답 확인`);
      items.push({ ...base, options: it.options, correct: it.correct, answer: mdTilde(it.answer) });
    } else if (it.kind === 'fill') {
      const n = [...it.fill.matchAll(/\[\[(\d+)\]\]/g)].length;
      if (n !== it.blanks.length) throw new Error(`${it.key}: 빈칸 수와 답 수가 달라요`);
      items.push({ ...base, fill: it.fill, blanks: it.blanks, answer: mdTilde(it.answer) });
    } else if (it.kind === 'steps') {
      const s = steps(it.code);
      const a = await run(s.solution), b = await run(s.solution);
      if (!a || a !== b) throw new Error(`${it.key}: 출력이 없거나 돌릴 때마다 달라요`);
      const filled = s.blankCode.replace(/\[\[(\d+)\]\]/g, (_, k) => s.blanks[k - 1]);
      if (filled !== s.solution) throw new Error(`${it.key}: 빈칸을 채워도 정답 코드와 달라요`);
      items.push({ ...base, answer: '', step: { ...s, expected: a, files: [] } });
    } else throw new Error(`${it.key}: 모르는 종류 ${it.kind}`);
  }
}

const json = JSON.stringify({ version: 1, items }, null, 1) + '\n';
if (CHECK) {
  const same = readFileSync(OUT, 'utf8').replace(/\r\n/g, '\n') === json;
  console.log(`검사 ${items.length}문제 · ${same ? '저장된 것과 같음' : '저장된 것과 다름(다시 만들어야 함)'}`);
  process.exit(same ? 0 : 1);
}
writeFileSync(OUT, json);
console.log(`과정 복습 ${items.length}문제 → content/practice/course.json`);
for (const i of items) if (i.step) console.log(`--- ${i.title}\n${i.step.expected}`);
