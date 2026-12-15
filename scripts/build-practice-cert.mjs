// 배움 오솔길 「자격증 기출 모음」(PRAC-08, 2026-12-14): 빅분기 실기 연습 사이트(bigbun-practice)의 작업형 문제를 옮긴다.
// 사용자 「어차피 원문 공개가 안돼서 복원 문제라고 써두면 될걸?」 · 카드 「열어서 복원 문제로 넣기」.
//
//   node scripts/build-practice-cert.mjs <bigbun-practice 경로>
//
// 읽는 것: js/levels.js · js/units*.js(문제) · generated/answers.json(정답 값). key/(제2유형 정답 파일)·data/는 읽지 않는다. 원본 폴더는 고치지 않는다.
// 만드는 것: content/practice/cert.json(서버 전용 — 풀이 코드·정답 값이 들어 있다)
// 출처: 13회 유형을 본뜬 문제(id에 e13)는 「복원 문제 (빅데이터분석기사 실기 13회)」, 나머지는 「자체 제작」(기출 지문을 옮기지 않고 유형만 따른 문제).
// 문제 유형: 판다스·사이킷런·CSV가 필요해 지금 배움 오솔길 실행기(기본 파이썬)로는 돌릴 수 없다 → 「읽고 직접 풀기 + 정답 보기」로 넣는다.
import { readFileSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { join, resolve } from 'node:path';
import vm from 'node:vm';

const SRC = resolve(process.argv[2] ?? '../bigbun-practice');
const OUT = new URL('../content/practice/cert.json', import.meta.url);
const ctx = { window: {} };
ctx.window = ctx;
vm.createContext(ctx);
for (const f of ['levels', 'units', 'units-more', 'units-extra', 'units-13']) vm.runInContext(readFileSync(join(SRC, 'js', `${f}.js`), 'utf8'), ctx, { filename: f });
const { UNITS, Levels } = ctx;
const answers = JSON.parse(readFileSync(join(SRC, 'generated/answers.json'), 'utf8'));
const EMOJI = /[\u{1F000}-\u{1FAFF}☀-➿⬀-⯿️‍☞]/gu;
const clean = (s) => String(s ?? '').replace(EMOJI, '').replace(/☞/g, '→');
const cell = (s) => clean(s).replace(/\|/g, '\\|');
const fence = (code) => '```python\n' + code.replace(/\s+$/, '') + '\n```';

const items = [];
for (const unit of UNITS) {
  for (const v of Levels.variants(unit)) {
    const restored = /e13/.test(v.baseId);
    const md = [clean(v.intro)];
    if (v.dataList?.length) md.push('**데이터**\n\n' + v.dataList.map((d) => `- ${clean(d)}`).join('\n'));
    if (v.cols?.length) md.push('| 칼럼 | 설명 |\n|---|---|\n' + v.cols.map(([c, d]) => `| ${cell(c)} | ${cell(d)} |`).join('\n'));
    if (v.steps?.length) md.push('**수행 순서**\n\n' + v.steps.map((s, i) => `${i + 1}. ${clean(s)}`).join('\n'));
    if (v.asks?.length) md.push('**문항**\n\n' + v.asks.map((a, i) => `${i + 1}. ${clean(a.q)} — ${clean(a.fmt)}`).join('\n'));
    if (v.notes?.length) md.push('**유의 사항**\n\n' + v.notes.map((s) => `- ${clean(s)}`).join('\n'));
    if (v.format?.length) md.push('**제출 형식**\n\n' + v.format.map((s) => `- ${clean(s)}`).join('\n'));
    md.push('> 연습 데이터(CSV)는 아직 여기서 내려받을 수 없어요. 코드를 읽고 직접 써 본 뒤 「정답 보기」로 풀이와 비교해 보세요.');
    md.push('**기본 코드**\n\n' + fence(v.base + (v.tail ? '\n# 사용자 코딩\n\n' + v.tail : '')));
    const key = answers[v.id];
    const ans = [];
    if (Array.isArray(key) && v.asks?.length) ans.push('**정답 값**\n\n' + key.map((k, i) => `${i + 1}. \`${k}\``).join('\n'));
    if (v.type === 2) ans.push('제2유형은 정해진 값이 없어요. 아래처럼 모델을 만들어 result.csv를 저장하면 돼요(점수는 데이터·모델마다 달라요).');
    ans.push('**풀이 코드**\n\n' + fence(Levels.solution(v)));
    if (v.hints?.length) ans.push('**짚을 점**\n\n' + v.hints.map((h) => `- ${clean(h)}`).join('\n'));
    items.push({
      id: 'LB-' + createHash('sha1').update('bigbun:' + v.id).digest('hex').slice(0, 10),
      origin: restored ? '복원 문제 (빅데이터분석기사 실기 13회)' : '자체 제작',
      subject: 'bigdata-practical', unit: `작업형 제${v.type}유형`, kind: 'read',
      title: clean(v.title) + (v.id.includes('~') ? ' (변형)' : ''),
      problem: md.join('\n\n'), answer: ans.join('\n\n'),
    });
  }
}
items.sort((a, b) => a.unit.localeCompare(b.unit));
writeFileSync(OUT, JSON.stringify({ version: 1, items }, null, 1));
const by = {};
for (const i of items) by[`${i.unit} · ${i.origin}`] = (by[`${i.unit} · ${i.origin}`] ?? 0) + 1;
console.log(items.length, by);
