import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { PRACTICE_SUBJECTS, CERT_EXAMS, isBankId, isAllowedOrigin, bankSubject } from '../lib/practice/tree.ts';

// PRAC-08 배움 오솔길 문제은행 (2026-12-14 사용자 「다른 문제들도 카테고리마다 분류해서 넣어봐」)
const bank = JSON.parse(readFileSync(new URL('../content/practice/bank.json', import.meta.url), 'utf8'));

test('문제은행은 서버 전용 폴더에만 있다', () => {
  assert.ok(!existsSync(new URL('../public/practice-bank.json', import.meta.url)));
  assert.ok(bank.items.length > 500);
});

test('모든 문제가 있는 과목에 들어가고 id가 겹치지 않는다', () => {
  const ids = new Set();
  for (const i of bank.items) {
    assert.ok(isBankId(i.id), i.id);
    assert.ok(!ids.has(i.id), i.id); ids.add(i.id);
    // 준비 중으로 닫은 과목(파이썬 활용 · 데이터분석)도 데이터는 남는다 — 과목 정의는 있어야 한다
    assert.ok(PRACTICE_SUBJECTS.some((s) => s.id === i.subject && (s.kind === 'bank' || s.kind === 'soon')), i.subject);
    assert.ok(i.unit && i.title && i.answer !== undefined);
  }
  assert.ok(PRACTICE_SUBJECTS.some((s) => s.kind === 'python'));
});

test('출처: 일반 과목은 자체 제작만, 복원 문제는 자격증 구역에서만', () => {
  for (const i of bank.items) assert.equal(i.origin, '자체 제작', i.id);
  const cert = JSON.parse(readFileSync(new URL('../content/practice/cert.json', import.meta.url), 'utf8'));
  for (const i of cert.items) { assert.ok(isAllowedOrigin(i.origin, true), i.id); assert.ok(bankSubject(i.subject), i.subject); }
  assert.ok(isAllowedOrigin('복원 문제 (빅데이터분석기사 필기 8회)', true));
  assert.ok(!isAllowedOrigin('복원 문제 (빅데이터분석기사 필기 8회)', false));
  assert.ok(!isAllowedOrigin('시중 교재', true));
  assert.ok(CERT_EXAMS.length >= 2);
});

test('객관식은 정답 표시가 보기에 남지 않고 정답 번호가 보기 안에 있다', () => {
  for (const i of bank.items.filter((x) => x.kind === 'choice')) {
    assert.ok(i.options.length >= 2 && i.correct >= 0 && i.correct < i.options.length, i.id);
    for (const o of i.options) assert.ok(!/✅|✔/.test(o), i.id);
  }
});

test('열쇠·노션·드라이브 주소·그림이 문제에 없다', () => {
  const text = JSON.stringify(bank.items);
  assert.ok(!/sk-[A-Za-z0-9_-]{20,}|AKIA[0-9A-Z]{16}|ghp_[A-Za-z0-9]{30,}|AIza[0-9A-Za-z_-]{30,}/.test(text));
  assert.ok(!/notion\.(so|site)|drive\.google|docs\.google|yura-secret-diary|watchlist-yura/i.test(text));
  // 그림은 자료실 assets에서 만든 서버 그림(로그인 회원만 받는 route)만. 외부 주소 그림·<img>는 없다
  for (const i of bank.items) {
    for (const m of (i.problem + i.answer).matchAll(/!\[[^\]]*\]\(([^)]+)\)/g)) {
      assert.match(m[1], /^\/api\/practice\/bank\/img\/[0-9a-f]{16}\.webp$/, i.id);
      assert.ok(existsSync(new URL(`../content/practice/img/${m[1].split('/').pop()}`, import.meta.url)), m[1]);
    }
    assert.ok(!/<img\s[^>]*src=["']?https?:/i.test((i.problem + i.answer).replace(/```[\s\S]*?```|`[^`\n]+`/g, '')), i.id);
  }
  assert.ok(!existsSync(new URL('../public/practice', import.meta.url)));
});

test('3단계가 아닌 문제(읽기·객관식)는 서버에서 막는다', () => {
  const tree = readFileSync(new URL('../lib/practice/tree.ts', import.meta.url), 'utf8');
  const bankTs = readFileSync(new URL('../lib/practice/bank.ts', import.meta.url), 'utf8');
  const open = /BANK_OPEN_KINDS: readonly BankKind\[\] = \[([^\]]*)\]/.exec(tree)[1];
  assert.ok(!/'read'|'choice'/.test(open), '자료실 읽기·객관식은 열지 않는다');
  // pick·fill은 직접 만든 과정 복습 문제에만 있다(자료실 문제가 이 종류로 열리면 안 된다)
  assert.ok(!bank.items.some((i) => ['pick', 'fill', 'order', 'match', 'spot'].includes(i.kind)));
  assert.match(bankTs, /isOpenBankKind\(r\.kind\)/);
  const img = readFileSync(new URL('../app/api/practice/bank/img/[name]/route.ts', import.meta.url), 'utf8');
  assert.match(img, /isOpenBankImage\(name\)/);
});

test('3단계 문제(steps.json)는 짝이 맞고, 화면에는 정답을 보내지 않는다', () => {
  const steps = JSON.parse(readFileSync(new URL('../content/practice/steps.json', import.meta.url), 'utf8')).items;
  const all = [...bank.items, ...JSON.parse(readFileSync(new URL('../content/practice/cert.json', import.meta.url), 'utf8')).items];
  const ids = new Set(all.map((i) => i.id));
  assert.ok(Object.keys(steps).length > 0);
  for (const [id, s] of Object.entries(steps)) {
    assert.ok(ids.has(id), id);
    const marks = [...s.blankCode.matchAll(/\[\[(\d+)\]\]/g)].map((m) => Number(m[1]));
    assert.equal(marks.length, s.blanks.length, id);
    assert.equal(s.blankCode.replace(/\[\[(\d+)\]\]/g, (_, n) => s.blanks[n - 1]), s.solution, id);
    assert.ok(s.expected && s.starter && s.lineCode, id);
    for (const f of s.files) assert.ok(existsSync(new URL(`../content/practice/data/${f}`, import.meta.url)), f);
  }
  const bankTs = readFileSync(new URL('../lib/practice/bank.ts', import.meta.url), 'utf8');
  const sent = bankTs.slice(bankTs.indexOf('export function bankItem'), bankTs.indexOf('export type BankReveal'));
  assert.ok(!/step\.(blanks|lineAnswer|solution)\b/.test(sent.replace('blankCount: step.blanks.length', '')), '화면으로 보내는 문항에 정답이 들어가면 안 된다');
  assert.ok(!existsSync(new URL('../public/practice-data', import.meta.url)));
});

test('과정 복습(프롬프트 설계 기초): 고르기·빈칸·3단계 문제는 열리고 정답은 서버에서만 채점한다', () => {
  const course = JSON.parse(readFileSync(new URL('../content/practice/course.json', import.meta.url), 'utf8')).items.filter((i) => i.subject === 'prompt-design');
  assert.equal(course.length, 50); // 44 + 직접 쓰는 용어 6(PRAC-43)
  assert.ok(bankSubject('prompt-design'));
  // 개념(단원)마다 고르기 → 빈칸 하나 → 고치기, 끝에 코드 3단계 두 문제(축소판 → 교안판)
  assert.deepEqual(course.slice(-2).map((i) => i.kind), ['steps', 'steps']);
  assert.equal(course[0].level, 1, '첫 문제는 가장 쉽게');
  assert.equal(course.at(-1).level, 5, '마지막 문제가 수업 실습 수준');
  course.forEach((i, k) => assert.ok(k === 0 || i.level <= course[k - 1].level + 1, `${i.id}: 난이도가 한 칸 넘게 뛴다`));
  for (const i of course) {
    assert.ok(Number.isInteger(i.level) && i.level >= 1 && i.level <= 5, i.id);
    if (i.kind === 'fill') {
      assert.equal(i.blanks.length, 1, `${i.id}: 한 문제 = 빈칸 하나`);
      assert.ok(i.label.length === 1 && i.blankHint.length === 1, i.id);
      assert.ok(!i.blankHint.some((h) => i.blanks[0].some((a) => h.includes(`「${a}」`))), `${i.id}: 방향 안내에 정답을 쓰면 안 된다`);
    }
    if (i.kind === 'pick' && i.correct.length === 1) assert.ok(i.options.every((_, k) => i.correct.includes(k) || i.why[k]), `${i.id}: 틀린 보기마다 까닭`);
    if (i.kind === 'steps') assert.equal((i.step.blankCode.match(/^\s*# [①-⑩] /gm) ?? []).length, i.step.blanks.length, `${i.id}: 빈칸마다 바로 위 안내 주석`);
    assert.ok(isBankId(i.id) && i.origin === '자체 제작' && i.subject === 'prompt-design', i.id);
    assert.ok(!/[\u{1F000}-\u{1FAFF}]/u.test(i.problem + i.title + i.answer), i.id);
    if (i.kind === 'pick') assert.ok(i.correct.length >= 1 && i.correct.every((c) => c >= 0 && c < i.options.length));
    if (i.kind === 'fill') assert.equal([...i.fill.matchAll(/\[\[\d+\]\]/g)].length, i.blanks.length);
    if (i.kind === 'steps') assert.equal(i.step.blankCode.split('\n').filter((l) => !/^\s*# [①-⑩] /.test(l)).join('\n').replace(/\[\[(\d+)\]\]/g, (_, n) => i.step.blanks[n - 1]), i.step.solution);
  }
  // 과목·단원·문제 글에 과정명·주차·일자가 없다(과정 연결은 tags에만, 화면으로 보내지 않는다)
  for (const i of course) {
    assert.ok(!/새싹|SeSAC|주차|일차|^\d+일 |수업|교안/.test(`${i.unit}\n${i.title}\n${i.problem}\n${i.answer}`), `${i.id}: 과정 전제 표현`);
    assert.ok(Array.isArray(i.tags) && i.tags.length, `${i.id}: 과정 연결 꼬리표`);
  }
  assert.ok(!/새싹|주차/.test(readFileSync(new URL('../lib/practice/tree.ts', import.meta.url), 'utf8').match(/id: 'prompt-design'[^\n]*/)[0]));
  const tree = readFileSync(new URL('../lib/practice/tree.ts', import.meta.url), 'utf8');
  assert.match(tree, /BANK_OPEN_KINDS: readonly BankKind\[\] = \['steps', 'pick', 'fill', 'order', 'match', 'spot', 'fix'\]/);
  const bankTs = readFileSync(new URL('../lib/practice/bank.ts', import.meta.url), 'utf8');
  const sent = bankTs.slice(bankTs.indexOf('export function bankItem'), bankTs.indexOf('export type BankReveal'));
  assert.ok(!/r\.blanks|correct: r\.correct/.test(sent), '화면으로 보내는 문항에 고르기 정답·빈칸 답이 들어가면 안 된다');
  assert.ok(!/blankHint|r\.why|r\.hint|words/.test(sent), '틀렸을 때 안내는 채점 응답으로만 보낸다');
  assert.ok(!existsSync(new URL('../public/course.json', import.meta.url)));
});

test('과정 복습 문제는 모두 이야기·개념·문제 구역과 삽화가 있다', () => {
  const items = JSON.parse(readFileSync(new URL('../content/practice/course.json', import.meta.url), 'utf8')).items;
  for (const it of items) {
    assert.ok(it.sections?.story && it.sections?.concept && it.sections?.question, it.id);
    assert.match(it.sections?.image?.src ?? '', /^\/api\/practice\/bank\/img\/[0-9a-f]{16}\.webp$/, `${it.id} 삽화`);
    assert.ok((it.sections?.image?.alt ?? '').length >= 10, `${it.id} 삽화 설명`);
    assert.ok(!/새싹|주차|수업/.test(Object.values(it.sections).join('\n')), it.id);
  }
});

test('단원마다 이론 쪽이 1개씩, 한 화면 분량에 다섯 구역이 있다(PRAC-19)', () => {
  const { items, theory } = JSON.parse(readFileSync(new URL('../content/practice/course.json', import.meta.url), 'utf8'));
  for (const subject of new Set(items.map((x) => x.subject))) {
    const units = [...new Set(items.filter((x) => x.subject === subject).map((x) => x.unit))];
    const pages = theory.filter((t) => t.subject === subject);
    assert.deepEqual(pages.map((t) => t.unit), units, `${subject}: 단원 순서대로 1쪽씩`);
    // 번호 = 단원 번호(⓪ 입문 단원이 있으면 0부터) — 기존 단원 번호가 밀리지 않는다(PRAC-29)
    assert.deepEqual(pages.map((t) => t.n), units.map((u, i) => i + (units[0].startsWith('⓪') ? 0 : 1)));
    for (const t of pages) {
      for (const head of ['이 단원에서 배우는 것', '핵심 개념', '좋은 예와 아쉬운 예', '흔한 실수', '한 줄 정리']) assert.ok(t.body.includes(`**${head}`), `${t.unit}: ${head}`);
      assert.ok(t.body.length <= 3500, `${t.unit}: 한 화면 분량`);
      assert.doesNotMatch(t.title + t.body, /새싹|주차|수업|강의|교안|IMPORTANT/);
    }
  }
});

// 2026-12-18 사용자 「이거 두개는 일단 준비중으로 막아줘」: 파이썬 활용 · 데이터분석은 준비 중. 문제 데이터는 남기고 서버에서만 뺀다
test('준비 중 과목(파이썬 활용 · 데이터분석)은 열리지 않고, 3주차 세 과목은 공개된다', () => {
  for (const id of ['python-more', 'data']) {
    assert.equal(PRACTICE_SUBJECTS.find((s) => s.id === id)?.kind, 'soon', id);
    assert.equal(bankSubject(id), undefined, id);
    assert.ok(bank.items.some((r) => r.subject === id), `${id} 문제 데이터는 남는다`);
  }
  for (const id of ['prompt-design', 'verify-output', 'rag-basics', 'secure-spec']) {
    const s = PRACTICE_SUBJECTS.find((x) => x.id === id);
    assert.equal(s?.kind, 'bank', id); assert.ok(!s?.draft, id);
  }
  const src = readFileSync(new URL('../lib/practice/bank.ts', import.meta.url), 'utf8');
  assert.match(src, /!isSoonSubject\(r\.subject\)/);
});
