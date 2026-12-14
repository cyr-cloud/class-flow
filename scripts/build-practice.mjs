#!/usr/bin/env node
// 문제 풀이 탭(PRAC-01, 2026-12-13) — 자료실 「파이썬 기초」 실습을 훈련장과 같은 3단계(빈칸 → 한 줄 → 전체)로 바꾼다.
// 사용자 「지금 파이썬 훈련소처럼 빈칸 채우기 → 한 문장 채우기 → 전체 문장 채우기 형태로 다 묶어주는 게 좋을 것 같아」
//
//   node scripts/build-practice.mjs          → content/practice/python-basics.json 다시 만들기
//   node scripts/build-practice.mjs --check  → 파일은 그대로 두고, 모든 문제의 정답 코드를 다시 돌려 expected와 같은지만 확인
//
// 읽는 것: library-site/dist/data.json(목록) · library-site/dist/materials/<id>.json(본문 markdown). 둘 다 git 밖(비공개)이다.
// 넣지 않는 것: private-import · sources.json · additional.json · extra-stories.json 내용, 노션 원문 링크, 이미지(개수만 센다).
// 출력은 서버 전용 JSON이다(public/ 금지). 정답·빈칸 답은 서버 route만 읽는다.

import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync, mkdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { applyBlanks, chooseBlanks, chooseLine, makeLineCode, makeStarter } from './lib/practice-steps.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const LIB = process.env.PRACTICE_LIB ?? join(ROOT, 'library-site', 'dist');
const OUT = join(ROOT, 'content', 'practice', 'python-basics.json');
const OUT_SKIP = join(ROOT, 'content', 'practice', 'python-basics.skipped.json');
const CHECK = process.argv.includes('--check');

// 카테고리(훈련장 장 번호도 같은 칸으로 묶는다 — lib/practice/categories.ts와 같은 값)
const CATEGORY = { '출력·변수·자료형': 'basics', '문자열·컬렉션': 'collections', '조건·반복': 'flow', '함수': 'functions', '모듈·파일·객체': 'modules', '종합 응용': 'modules' };

// 빼는 문제와 이유(사람이 본문을 읽고 정했다). 번호는 자료실 「실습 NNN」
const SKIP = {
  ...Object.fromEntries([27, 28, 29, 30, 31, 32, 33, 34, 35, 36, 37, 38, 39, 40, 41].map((n) => [n, '여러 단계 실습(설치·노트북·외부 서비스·파일)이라 한 칸 코드 문제로 바꿀 수 없음'])),
  57: '외부 API(requests) 호출 — 브라우저 파이썬에서 결과가 매번 달라짐',
  63: 'input()을 계속 받는 반복(while True) 자체가 학습 목표 — 고정값으로 바꾸면 문제가 사라짐',
  65: 'input()을 계속 받는 반복(while True) 자체가 학습 목표 — 고정값으로 바꾸면 문제가 사라짐',
  67: 'random으로 숫자 맞히기 — 출력이 매번 달라 채점 불가',
  ...Object.fromEntries([82, 83, 84, 85, 86, 87, 88, 89].map((n) => [n, '모듈·패키지를 여러 파일로 나눠 쓰는 문제 — 한 칸 편집기에서 import를 실습할 수 없음'])),
};

// input()을 쓰는 문제는 고정값으로 바꾼다(순서대로 input() 자리에 들어간다)
const FIXED_INPUT = {
  14: ['김유코', '수학', '코딩', '떡볶이'],
  15: [90, 75, 40],
  16: ['지민', '유코', '무선 이어폰', '세계 여행'],
  17: [12, 8, 15],
  18: ['무선 키보드', 59000, 20.0],
  19: [13, 125],
  20: [15, 'yes'],
  21: [15, 42, 2],
  51: ['2315'],
  68: [25000, '배달', 'yes'],
  69: ['김토스', 720, 3500, 1000],
  70: ['박쿠팡', 'yes', '로켓', 9],
};

// 원본 정답 코드의 오류를 고친 곳(실행이 안 되던 것)
const PATCH = {
  74: [['"=" * (reps // 2.5)', '"=" * int(reps // 2.5)']], // 2.5로 나눈 몫은 실수라 글자 곱하기에서 TypeError
};

// 자동으로 고른 빈칸·한 줄이 어색한 문제는 사람이 정한다: blanks = 빈칸으로 만들 [줄 번호(0부터), 글자] · line = 비울 줄 번호
const MANUAL = {};

const pad = (n) => String(n).padStart(3, '0');

function runPython(code) {
  const dir = mkdtempSync(join(tmpdir(), 'practice-'));
  const file = join(dir, 'main.py');
  writeFileSync(file, code, 'utf8');
  try {
    return { ok: true, out: execFileSync('python', ['-I', '-X', 'utf8', file], { cwd: dir, timeout: 8000, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], env: { ...process.env, PYTHONIOENCODING: 'utf-8' } }) };
  } catch (e) {
    return { ok: false, out: String(e.stdout ?? ''), error: String(e.stderr ?? e.message).slice(-600) };
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

/** 채점과 같은 기준: 줄 끝 공백·마지막 빈 줄은 보지 않는다(lib/practice/grade.ts) */
const normalize = (s) => s.replace(/\r\n?/g, '\n').split('\n').map((l) => l.replace(/\s+$/, '')).join('\n').replace(/\n+$/, '');

// ── 본문 읽기 ──────────────────────────────────────────────
const cleanText = (s) => s
  .replace(/!\[[^\]]*\]\([^)]*\)/g, '') // 이미지는 뺀다
  .replace(/\[([^\]]*)\]\((https?:\/\/[^)]*notion[^)]*)\)/gi, '$1') // 노션 원문 링크는 글자만
  .replace(/https?:\/\/\S*notion\S*/gi, '')
  .replace(/\[([^\]]*)\]\(https?:\/\/[^)]*\)/g, '[$1]') // 다른 링크도 글자만(원문에 섞여 들어간 대화 링크 등)
  .replace(/\\([[\]_*~`#|{}()<>!-])/g, '$1')
  .replace(/\*\*([^*]+)\*\*/g, '$1')
  .replace(/^[ \t]*```[^`\n]*$/gm, '')
  .replace(/`([^`\n]+)`/g, '$1')
  .replace(/^\s*-{3,}\s*$/gm, '')
  .replace(/^\t/gm, '  ')
  .replace(/\n{3,}/g, '\n\n')
  .trim();

function sections(md) {
  const out = [];
  let cur = { title: '', body: [] };
  for (const line of md.replace(/\r\n?/g, '\n').split('\n')) {
    const h = line.match(/^#{2,4}\s+(.+?)\s*$/);
    if (h && !line.startsWith('# ')) { out.push(cur); cur = { title: h[1], body: [] }; continue; }
    cur.body.push(line);
  }
  out.push(cur);
  return out.map((s) => ({ title: s.title, body: s.body.join('\n') }));
}

const fences = (text) => [...text.matchAll(/^[ \t]*```(\w*)[ \t]*\n([\s\S]*?)^[ \t]*```/gm)].map((m) => ({ lang: m[1], code: m[2].replace(/\s+$/, '') }));

function readProblem(item) {
  const mat = JSON.parse(readFileSync(join(LIB, 'materials', `${item.id}.json`), 'utf8'));
  const md = mat.markdown.replace(/^> 출처:.*$/m, '');
  const secs = sections(md);
  const images = (md.match(/!\[/g) ?? []).length;
  const answerIdx = secs.findIndex((s) => /정답 코드/.test(s.title));
  if (answerIdx < 0) return { skip: '정답 코드가 없음' };
  const answerCode = fences(secs.slice(answerIdx).map((s) => s.body).join('\n')).filter((f) => !f.lang || f.lang === 'python');
  if (answerCode.length !== 1) return { skip: `정답 코드 블록이 ${answerCode.length}개` };
  const solution = answerCode[0].code.replace(/\t/g, '    ');
  const storyParts = [];
  const given = [];
  for (const s of secs.slice(0, answerIdx)) {
    if (!s.title || /출력|실행 예시|문제 요구사항|프로젝트|배경$/.test(s.title) && !/스토리|상황/.test(s.title)) {
      // 출력 예시(그림)·큰 제목은 뺀다. 다만 「배경 스토리」는 남긴다
      if (!/배경 스토리|스토리 배경/.test(s.title)) continue;
    }
    for (const f of fences(s.body)) if (!f.lang || f.lang === 'python') given.push(f.code.replace(/\t/g, '    '));
    const body = cleanText(s.body);
    if (body) storyParts.push(/스토리|상황|배경/.test(s.title) ? body : `【${s.title}】\n${body}`);
  }
  return { solution, story: storyParts.join('\n\n'), given, images };
}

function fixInputs(code, values) {
  let i = 0;
  const notes = [];
  const swap = (line) => line.replace(/(?:(int|float)\()?input\(((?:"[^"]*"|'[^']*')?)\)(\))?/g, (all, cast, prompt, close) => {
    if (cast && !close) throw new Error('input() 바꾸기 실패: ' + all);
    const v = values[i++];
    if (v === undefined) throw new Error('고정값이 모자람');
    const label = prompt ? prompt.slice(1, -1).replace(/[:：]\s*$/, '').trim() : `입력 ${i}`;
    notes.push(`${label} → ${v}`);
    if (cast === 'int') return String(v);
    if (cast === 'float') return Number.isInteger(v) ? `${v}.0` : String(v);
    return JSON.stringify(String(v));
  });
  // 주석 줄은 바꾸지 않고, 「input()」 설명만 고정값으로 고친다
  const out = code.split('\n').map((l) => (l.trim().startsWith('#') ? (/input\(/.test(l) ? l.replace(/#.*$/, '# 입력값 정하기(고정값)') : l.replace(/입력받기/g, '정하기').replace(/\s*\(문자열\s*→\s*정수 변환\)/, '')) : swap(l))).join('\n');
  if (i !== values.length) throw new Error(`고정값 ${values.length}개 중 ${i}개만 씀`);
  return { code: out, note: `※ 이 문제는 input()으로 받는 값을 아래처럼 정해 두었어요. 코드에 그대로 넣어 쓰세요.\n${notes.map((n) => '  · ' + n).join('\n')}` };
}

// ── 만들기 ─────────────────────────────────────────────────
function build() {
  const data = JSON.parse(readFileSync(join(LIB, 'data.json'), 'utf8'));
  const items = data.filter((x) => x.category === '파이썬 기초').sort((a, b) => (a.tab === b.tab ? a.number - b.number : a.tab === 'practice' ? -1 : 1));
  const problems = [];
  const skipped = [];
  let imageCount = 0;
  for (const item of items) {
    const label = `${item.tab === 'quiz' ? '퀴즈' : '실습'} ${pad(item.number)} ${item.title}`;
    if (!String(item.origin ?? '').startsWith('자체 제작')) { skipped.push({ label, reason: `출처가 자체 제작이 아님(${item.origin})` }); continue; }
    if (item.tab === 'quiz') { skipped.push({ label, reason: '머신러닝 개념 객관식 퀴즈 — 코드 작성 문제가 아님' }); continue; }
    if (SKIP[item.number]) { skipped.push({ label, reason: SKIP[item.number] }); continue; }
    if (!item.answer) { skipped.push({ label, reason: '정답 코드가 없음' }); continue; }
    const p = readProblem(item);
    if (p.skip) { skipped.push({ label, reason: p.skip }); continue; }
    let { solution, story } = p;
    for (const [from, to] of PATCH[item.number] ?? []) {
      if (!solution.includes(from)) throw new Error(`PATCH ${item.number} 자리를 못 찾음`);
      solution = solution.replace(from, to);
    }
    if (FIXED_INPUT[item.number]) {
      const f = fixInputs(solution, FIXED_INPUT[item.number]);
      solution = f.code; story = `${story}\n\n${f.note}`;
    }
    if (/\binput\(|\bopen\(|\bimport\s+(random|time|datetime|requests|os)\b/.test(solution)) { skipped.push({ label, reason: 'input·파일·랜덤·시간·외부 라이브러리 의존' }); continue; }
    if (/\[\[\d+\]\]/.test(solution)) { skipped.push({ label, reason: '코드 안에 빈칸 표시와 같은 글자([[숫자]])가 있음' }); continue; }
    const run = runPython(solution);
    if (!run.ok) { skipped.push({ label, reason: `정답 코드 실행 실패: ${run.error.split('\n').filter(Boolean).at(-1)}` }); continue; }
    const expected = normalize(run.out);
    if (!expected) { skipped.push({ label, reason: '출력이 없음' }); continue; }

    const manual = MANUAL[item.number];
    const picked = manual?.blanks
      ? manual.blanks.map(([line, text]) => ({ line, col: solution.split('\n')[line].indexOf(text), text }))
      : chooseBlanks(solution);
    if (picked.length < 2 || picked.some((b) => b.col < 0)) { skipped.push({ label, reason: '빈칸으로 만들 문법 자리를 찾지 못함' }); continue; }
    const line = manual?.line ?? chooseLine(solution);
    imageCount += p.images;
    problems.push({
      id: `PB-${pad(item.number)}`,
      category: CATEGORY[item.stageLabel] ?? 'modules',
      title: item.title,
      story,
      blankCode: applyBlanks(solution, picked),
      blanks: picked.map((b) => b.text),
      lineCode: makeLineCode(solution, line),
      lineAnswer: solution.split('\n')[line].trim(),
      starter: makeStarter(solution, p.given),
      solution,
      expected,
      origin: '자체 제작',
      locked: false,
    });
  }
  return { problems, skipped, imageCount };
}

const { problems, skipped, imageCount } = build();

if (CHECK) {
  // 저장된 파일의 정답 코드가 지금도 같은 출력을 내는지, 빈칸·한 줄 답을 채우면 정답 코드로 돌아오는지
  const saved = JSON.parse(readFileSync(OUT, 'utf8'));
  let bad = 0;
  for (const p of saved.problems) {
    const run = runPython(p.solution);
    const filled = p.blankCode.replace(/\[\[(\d+)\]\]/g, (_, n) => p.blanks[n - 1]);
    const lined = p.lineCode.split('\n').map((l) => (l.includes('# ✏️') ? l.match(/^\s*/)[0] + p.lineAnswer : l)).join('\n');
    const problems = [
      !run.ok && `실행 실패 ${run.error}`,
      run.ok && normalize(run.out) !== p.expected && 'expected와 출력이 다름',
      filled !== p.solution && '빈칸을 채워도 정답 코드와 다름',
      lined !== p.solution && '한 줄을 채워도 정답 코드와 다름',
    ].filter(Boolean);
    if (problems.length) { bad++; console.log(`✗ ${p.id} ${p.title}: ${problems.join(' · ')}`); }
  }
  console.log(`검사 ${saved.problems.length}문제 · 문제 있음 ${bad}`);
  process.exit(bad ? 1 : 0);
}

mkdirSync(dirname(OUT), { recursive: true });
writeFileSync(OUT, JSON.stringify({ version: 1, source: 'library-site 파이썬 기초(자체 제작)', problems }, null, 2) + '\n', 'utf8');
writeFileSync(OUT_SKIP, JSON.stringify({ skipped, imagesLeftOut: imageCount }, null, 2) + '\n', 'utf8');
const byCat = problems.reduce((m, p) => ({ ...m, [p.category]: (m[p.category] ?? 0) + 1 }), {});
console.log(`만든 문제 ${problems.length}개`, byCat, `· 뺀 문제 ${skipped.length}개 · 뺀 그림 ${imageCount}개(만든 문제의 출력 예시 그림)`);
for (const s of skipped) console.log(`  - ${s.label}: ${s.reason}`);
