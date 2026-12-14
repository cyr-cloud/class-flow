#!/usr/bin/env node
// 빈칸 놀이터 문제은행을 3단계(빈칸 → 한 줄 → 전체)로 바꾼다 (PRAC-09, 2026-12-14).
// 사용자 카드 「파이썬만 먼저」: 파이썬 활용 · 데이터분석(파이썬 문제) · 빅분기 실기를 3단계로.
//
//   node scripts/build-practice-steps.mjs <bigbun-practice 경로> [자료실 dist 경로]
//
// 정답 코드는 브라우저와 같은 Pyodide(0.27.7, bigbun-practice/node_modules/pyodide)로 돌려 expected를 만든다(두 번 돌려 같을 때만).
// 만드는 것: content/practice/steps.json(서버 전용, 정답 들어 있음) · content/practice/data/*.csv(빅분기 연습 데이터, 로그인 회원만 받는다)
// 읽는 것: content/practice/bank.json · bigbun-practice의 js/(문제)·data/(자체 제작 연습 CSV). key/·원본 폴더는 건드리지 않는다.
// 3단계로 못 바꾼 문제는 읽기 문제로 남고 「준비 중」으로 막힌 채다(BANK_OPEN_KINDS). 이유는 generated/practice-steps-report.json.
import { copyFileSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import vm from 'node:vm';
import { applyBlanks, chooseBlanks, chooseLine, makeLineCode, makeStarter } from './lib/practice-steps.mjs';

const ROOT = new URL('..', import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1');
const SRC = resolve(process.argv[2] ?? '../bigbun-practice');
const OUT = join(ROOT, 'content/practice/steps.json');
const DATA_OUT = join(ROOT, 'content/practice/data');
const REPORT = join(ROOT, 'generated/practice-steps-report.json');
const normalize = (s) => s.replace(/\r\n?/g, '\n').split('\n').map((l) => l.replace(/\s+$/, '')).join('\n').replace(/\n+$/, '');
const EMOJI = /[\u{1F000}-\u{1FAFF}☀-➿⬀-⯿️‍]/gu;
const clean = (s) => String(s ?? '').replace(EMOJI, '').replace(/☞/g, '→');
const cell = (s) => clean(s).replace(/\|/g, '\\|');

// ── 파이썬(Pyodide) ──
const { loadPyodide } = await import(pathToFileURL(join(SRC, 'node_modules/pyodide/pyodide.mjs')).href);
mkdirSync(join(ROOT, 'generated/pyodide-cache'), { recursive: true });
let out = '';
const py = await loadPyodide({ packageCacheDir: join(ROOT, 'generated/pyodide-cache'), stdout: (s) => { out += s + '\n'; }, stderr: (s) => { out += s + '\n'; } });
py.FS.mkdirTree('/home/pyodide/data');
const pyfiles = new Set();

async function run(code, files = []) {
  for (const f of files) {
    if (pyfiles.has(f)) continue;
    py.FS.writeFile('/home/pyodide/data/' + f, readFileSync(join(SRC, 'data', f)));
    pyfiles.add(f);
  }
  out = '';
  py.runPython("import os, warnings\nwarnings.filterwarnings('ignore')\nos.environ['MPLBACKEND'] = 'agg'\nos.chdir('/home/pyodide')\nos.path.exists('result.csv') and os.remove('result.csv')");
  try {
    await py.loadPackagesFromImports(code, { messageCallback: () => {} });
    const ns = py.globals.get('dict')();
    try { await py.runPythonAsync(code, { globals: ns }); } finally { ns.destroy(); }
    return { ok: true, out: normalize(out) };
  } catch (e) {
    return { ok: false, out: normalize(out), error: String(e?.message ?? e).trim().split('\n').filter(Boolean).at(-1) };
  }
}

const steps = {};
const left = [];
const usedData = new Set();

// --check: 저장된 steps.json의 정답 코드를 다시 돌려 expected와 같은지, 빈칸을 채우면 정답 코드로 돌아오는지만 본다
if (process.argv.includes('--check')) {
  const saved = JSON.parse(readFileSync(OUT, 'utf8')).items;
  let bad = 0;
  for (const [id, st] of Object.entries(saved)) {
    for (const f of st.files) if (!pyfiles.has(f)) { py.FS.writeFile('/home/pyodide/data/' + f, readFileSync(join(DATA_OUT, f))); pyfiles.add(f); }
    const r = /\brequests\b/.test(st.solution) ? runLocal(st.solution) : await run(st.solution);
    const filled = st.blankCode.replace(/\[\[(\d+)\]\]/g, (_, n) => st.blanks[n - 1]);
    const errs = [!r.ok && `실행 실패 ${r.error}`, r.ok && r.out !== st.expected && 'expected와 출력이 다름', filled !== st.solution && '빈칸을 채워도 정답 코드와 다름'].filter(Boolean);
    if (errs.length) { bad++; console.log(`✗ ${id}: ${errs.join(' · ')}`); }
  }
  console.log(`검사 ${Object.keys(saved).length}문제 · 문제 있음 ${bad}`);
  process.exit(bad ? 1 : 0);
}

// ── 1. 빅분기 실기(bigbun-practice): 원래 있는 {{빈칸}}·#@2·#@3 표시로 단계를 만든다 ──
const ctx = { window: {} };
ctx.window = ctx;
vm.createContext(ctx);
for (const f of ['levels', 'units', 'units-more', 'units-extra', 'units-13']) vm.runInContext(readFileSync(join(SRC, 'js', `${f}.js`), 'utf8'), ctx, { filename: f });
const { UNITS, Levels } = ctx;

for (const unit of UNITS) {
  for (const v of Levels.variants(unit)) {
    const id = 'LB-' + createHash('sha1').update('bigbun:' + v.id).digest('hex').slice(0, 10);
    const label = `${clean(v.title)} (${v.id})`;
    const files = (v.files ?? []).map((f) => f.replace(/^data\//, ''));
    if (files.some((f) => !existsSync(join(SRC, 'data', f)))) { left.push({ id, label, reason: '연습 데이터 파일이 없음' }); continue; }
    const solution = Levels.solution(v).replace(/\s+$/, '');
    const a = await run(solution, files);
    const b = a.ok ? await run(solution, files) : a;
    if (!a.ok) { left.push({ id, label, reason: `정답 코드 실행 실패: ${a.error}` }); continue; }
    if (!a.out) { left.push({ id, label, reason: '출력이 없음(제2유형은 result.csv만 만든다)' }); continue; }
    if (a.out !== b.out) { left.push({ id, label, reason: '돌릴 때마다 출력이 달라짐' }); continue; }
    const lines = Levels.parse(v.code);
    const blanks = Levels.hidden(v, 1);
    if (blanks.length < 1) { left.push({ id, label, reason: '빈칸 표시가 없음' }); continue; }
    let n = 0;
    const blankCode = (v.base + '\n' + lines.map((l) => l.body.replace(/\{\{(.+?)\}\}/g, () => `[[${++n}]]`)).join('\n')).replace(/\s+$/, '');
    const hidden2 = Levels.hidden(v, 2);
    const todo = lines.filter((l) => l.desc).map((l) => `${l.body.match(/^\s*/)[0]}# ${clean(l.desc)}`);
    const md = [clean(v.intro)];
    if (v.dataList?.length) md.push('**데이터**\n\n' + v.dataList.map((d) => `- ${clean(d)}`).join('\n'));
    if (v.cols?.length) md.push('| 칼럼 | 설명 |\n|---|---|\n' + v.cols.map(([c, d]) => `| ${cell(c)} | ${cell(d)} |`).join('\n'));
    if (v.steps?.length) md.push('**수행 순서**\n\n' + v.steps.map((s, i) => `${i + 1}. ${clean(s)}`).join('\n'));
    if (v.asks?.length) md.push('**문항**\n\n' + v.asks.map((q, i) => `${i + 1}. ${clean(q.q)} — ${clean(q.fmt)}`).join('\n'));
    if (v.notes?.length) md.push('**유의 사항**\n\n' + v.notes.map((s) => `- ${clean(s)}`).join('\n'));
    if (v.format?.length) md.push('**제출 형식**\n\n' + v.format.map((s) => `- ${clean(s)}`).join('\n'));
    md.push(`데이터 파일(${files.join(', ')})은 실행할 때 \`data/\` 폴더에 들어가 있어요. 정답은 출력 예시와 같게 print로 찍어 주세요.`);
    if (v.hints?.length) md.push('**짚을 점**\n\n' + v.hints.map((h) => `- ${clean(h)}`).join('\n'));
    files.forEach((f) => usedData.add(f));
    steps[id] = {
      problem: md.join('\n\n'),
      blankCode, blanks,
      lineCode: Levels.starter(v, 2).replace(/\s+$/, ''),
      lineAnswer: hidden2.join('\n'),
      starter: `${v.base.replace(/\s+$/, '')}\n\n# 아래 할 일을 보고 코드를 전부 써 보세요\n${todo.join('\n')}\n`,
      solution, expected: a.out, files,
    };
  }
}

// ── 2. 자료실 문제(파이썬 활용 · 데이터분석): 정답 코드 한 덩어리를 돌려 빈칸·한 줄을 고른다(파이썬 기초와 같은 규칙) ──
const bank = JSON.parse(readFileSync(join(ROOT, 'content/practice/bank.json'), 'utf8')).items;
// 언어 표시가 java로 잘못 붙은 파이썬 코드도 받는다(자바 문법이 없을 때)
const pythonish = (lang, code) => !lang || /^(python|py|python3)$/i.test(lang) || (/^java$/i.test(lang) && !/public\s+class|System\.out|;\s*$/m.test(code) && /\bprint\(|\bimport\s/.test(code));
const fences = (s) => [...s.matchAll(/^[ \t]*```(\w*)[ \t]*\n([\s\S]*?)^[ \t]*```/gm)].filter((m) => pythonish(m[1], m[2])).map((m) => m[2].replace(/\t/g, '    ').replace(/\s+$/, ''));
const STD = new Set(JSON.parse(py.runPython("import sys, json; json.dumps(sorted(sys.stdlib_module_names))")).concat(['numpy', 'pandas', 'matplotlib', 'seaborn', 'sklearn', 'scipy', 'statsmodels', 'requests']));
/** 여러 덩어리(셀·파일)를 한 파일로 합친다: 내가 만든 모듈을 불러오는 import 줄은 뺀다 */
function merge(parts) {
  const local = [];
  const prefixes = [];
  let code = parts.join('\n\n').split('\n').filter((l) => {
    const m = l.match(/^\s*(?:from\s+([\w.]+)\s+import|import\s+([\w.]+)(?:\s+as\s+(\w+))?\s*$)/);
    const mod = m && (m[1] ?? m[2]).split('.')[0];
    if (mod && !STD.has(mod)) {
      local.push(mod);
      if (m[2]) prefixes.push(m[3] ?? m[2]); // import 모듈 [as 별명] → 「별명.함수」를 「함수」로
      return false;
    }
    return true;
  }).join('\n');
  for (const p of prefixes) code = code.replace(new RegExp(`\\b${p.replace(/\./g, '\\.')}\\.`, 'g'), '');
  return { code, local };
}
/** 노트북 앞 셀에서 불러온 pd·np가 빠져 있으면 맨 위에 넣는다 */
function addImports(code) {
  const head = [];
  if (/\bpd\./.test(code) && !/import pandas as pd/.test(code)) head.push('import pandas as pd');
  if (/\bnp\./.test(code) && !/import numpy as np/.test(code)) head.push('import numpy as np');
  if (/\bplt\./.test(code) && !/import matplotlib\.pyplot as plt/.test(code)) head.push('import matplotlib.pyplot as plt');
  return head.length ? head.join('\n') + '\n\n' + code : code;
}
// 외부 API 문제는 브라우저에서 pyodide-http로 실제로 부른다. 정답 출력은 이 컴퓨터의 파이썬으로 두 번 불러 같을 때만 쓴다
import { execFileSync } from 'node:child_process';
function runLocal(code) {
  try { return { ok: true, out: normalize(execFileSync('python', ['-I', '-X', 'utf8', '-c', code], { timeout: 30000, encoding: 'utf8', env: { ...process.env, PYTHONIOENCODING: 'utf-8' } })) }; }
  catch (e) { return { ok: false, out: '', error: String(e.stderr ?? e.message).trim().split('\n').at(-1) }; }
}
/** 문제에 주어진 자료 줄만 골라 남기다가 괄호가 짝이 안 맞으면(자료 일부만 겹침) 할 일 주석만 남긴다 */
function safeStarter(solution, given) {
  const st = makeStarter(solution, given);
  const body = st.split('\n').filter((l) => !l.trim().startsWith('#')).join('\n');
  const bal = (o, c) => (body.split(o).length - body.split(c).length) === 0;
  return bal('{', '}') && bal('[', ']') && bal('(', ')') && !/^\s+\S/m.test(body.split('\n').find((l) => l.trim()) ?? '') ? st : makeStarter(solution, []);
}
const API_OK = /jsonplaceholder\.typicode\.com/;
for (const it of bank) {
  if (!['python-more', 'data'].includes(it.subject) || it.kind !== 'read') continue;
  const label = `${it.subject} · ${it.title}`;
  const f = fences(it.answer);
  if (!f.length) { left.push({ id: it.id, label, reason: '정답 코드가 없음(서술·설명 문제)' }); continue; }
  if (f.length > 6) { left.push({ id: it.id, label, reason: `정답 코드가 ${f.length}덩어리(긴 노트북)` }); continue; }
  const merged = merge(f);
  const solution = addImports(merged.code.replace(/\n{3,}/g, '\n\n').trim());
  const api = /\brequests\b/.test(solution) && API_OK.test(solution);
  if (/\binput\(/.test(solution)) { left.push({ id: it.id, label, reason: 'input()으로 값을 받음' }); continue; }
  if (/\bopen\(|read_csv\(|read_excel\(|to_csv\(/.test(solution)) { left.push({ id: it.id, label, reason: '파일을 읽고 씀(데이터 파일이 없음)' }); continue; }
  if (!api && /\b(requests|urllib|selenium|bs4|BeautifulSoup|openai|anthropic)\b/.test(solution)) { left.push({ id: it.id, label, reason: '외부 사이트·서비스 호출' }); continue; }
  if (/\[\[\d+\]\]/.test(solution)) { left.push({ id: it.id, label, reason: '코드에 [[숫자]] 글자가 있음' }); continue; }
  const a = api ? runLocal(solution) : await run(solution);
  if (!a.ok) { left.push({ id: it.id, label, reason: `정답 코드 실행 실패: ${a.error}` }); continue; }
  if (!a.out) { left.push({ id: it.id, label, reason: '출력이 없음(그래프만 그리는 문제 등)' }); continue; }
  const b = api ? runLocal(solution) : await run(solution);
  if (a.out !== b.out) { left.push({ id: it.id, label, reason: '돌릴 때마다 출력이 달라짐(랜덤·시간)' }); continue; }
  const picked = chooseBlanks(solution);
  if (picked.length < 2) { left.push({ id: it.id, label, reason: '빈칸으로 만들 문법 자리를 찾지 못함' }); continue; }
  const line = chooseLine(solution);
  const given = fences(it.problem);
  steps[it.id] = {
    blankCode: applyBlanks(solution, picked), blanks: picked.map((p) => p.text),
    lineCode: makeLineCode(solution, line), lineAnswer: solution.split('\n')[line].trim(),
    starter: safeStarter(solution, given), solution, expected: a.out, files: [],
    ...(merged.local.length || f.length > 1 ? { note: '여러 칸(파일·셀)으로 나뉜 정답 코드를 한 파일로 합쳤어요. 따로 만든 모듈을 불러오는 import 줄은 뺐어요.' } : {}),
    ...(api ? { note: '이 문제는 실제 API(jsonplaceholder.typicode.com)를 불러요. 실행할 때 인터넷이 필요해요.' } : {}),
  };
}

// ── 쓰기 ──
mkdirSync(DATA_OUT, { recursive: true });
for (const old of readdirSync(DATA_OUT)) if (!usedData.has(old)) rmSync(join(DATA_OUT, old));
for (const f of usedData) copyFileSync(join(SRC, 'data', f), join(DATA_OUT, f));
writeFileSync(OUT, JSON.stringify({ version: 1, items: steps }, null, 1) + '\n');
mkdirSync(join(ROOT, 'generated'), { recursive: true });
writeFileSync(REPORT, JSON.stringify({ left }, null, 1));
const all = [...bank, ...JSON.parse(readFileSync(join(ROOT, 'content/practice/cert.json'), 'utf8')).items];
const subj = Object.fromEntries(all.map((i) => [i.id, i.subject]));
const by = {};
for (const id of Object.keys(steps)) by[subj[id]] = (by[subj[id]] ?? 0) + 1;
const why = {};
for (const l of left) { const k = l.reason.replace(/:.*/, ''); why[k] = (why[k] ?? 0) + 1; }
console.log('3단계', Object.keys(steps).length, by, '· 남김', left.length, why, '· 데이터', usedData.size);
