import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
const read = (f) => readFileSync(new URL(`../${f}`, import.meta.url), 'utf8');

test('입점(GAME-309): 그림은 다시 검사하고, 신청 전에 동의를 받고, 관리자 화면은 관리자만 연다', () => {
  const api = read('app/api/space/stall/route.ts');
  assert.match(api, /origin !== new URL/); assert.match(api, /webpSize\(bytes\)/); assert.match(api, /text\('agree'\) !== 'yes'/);
  assert.match(read('app/admin/stalls/page.tsx'), /access !== 'admin'\) return null/); assert.match(read('app/admin/stalls/actions.ts'), /checkAdmin\(\{ readOnly: false \}\)\)\.access !== 'admin'/);
});
test('입점: 화면에 적힌 값과 날짜가 규칙과 같다', () => {
  const model = read('lib/space/stallModel.ts');
  assert.match(model, /costume: 50, ride: 250, deco: 15 /); assert.match(model, /STALL_LIST[^=]*= \{ costume: 100, ride: 500, deco: 30 \}/); assert.match(model, /stallDay\(friday, 10\)/);
  assert.match(read('components/space/StallApplyDialog.tsx'), /정가의 반값이라 옷은 100개에서 50개, 탈것은 500개에서 250개, 꾸미기는 30개에서 15개/);
  assert.match(read('components/space/SpaceRoom.tsx'), /\["gm-stall-red", "gm-stall-yellow", "gm-stall-purple"\]/);
});
test('입점: 실명이 학생 화면으로 가지 않는다', () => {
  for (const f of ['components/space/StallDialog.tsx', 'components/space/StallForm.tsx']) assert.doesNotMatch(read(f), /\bwho\b|display_name|email/);
});
test('입점은 세 개 세트: 하나라도 팔려야 만들고, 만든 사람도 그때 받는다고 적는다', () => {
  assert.match(read('app/api/space/stall/route.ts'), /\[1, 2, 3\]\.map/);
  for (const f of ['components/space/StallApplyDialog.tsx', 'components/space/StallForm.tsx', 'app/(legal)/terms/page.tsx']) assert.match(read(f), /하나라도 팔리면[^.]*세 개를 모두 만들/, f);
  assert.match(read('components/space/StallForm.tsx'), /하나도 안 팔리면 만들지 않고, 나도 받지 못해요/);
});
test('세트는 옷, 탈것, 꾸미기를 마음대로 섞고, 값은 물건마다 다르다(GAME-355)', async () => {
  const { stallMix, isStallKind } = await import('../lib/space/stallModel.ts');
  assert.equal(stallMix([{ kind: 'deco' }, { kind: 'costume' }, { kind: 'costume' }]), '옷 2, 꾸미기 1'); assert.equal(stallMix([{ kind: 'ride' }, { kind: 'ride' }, { kind: 'ride' }]), '탈것 3'); assert.equal(isStallKind('mix'), false);
  assert.match(read('app/api/space/stall/route.ts'), /kinds\.length !== 3/); assert.match(read('components/space/StallDialog.tsx'), /expected: p\.price/); assert.match(read('components/space/StallForm.tsx'), /세 개를 마음대로 섞어요/);
});
test('판매 랭킹 게시판(GAME-356)은 손수레 자리에 서고, 이번 달과 지금까지를 보여 준다', async () => {
  const g = await import('../lib/space/golmok.ts');
  assert.ok(g.GOLMOK.props.some((p) => p.kind === 'gm-rank') && !g.GOLMOK.props.some((p) => p.kind === 'gm-cart')); assert.ok(g.nearRank(g.RANK_AT));
  const d = read('components/space/StallRankDialog.tsx'); assert.match(d, /do: "rank"/); assert.match(d, /지금까지 순위/); assert.doesNotMatch(d, /display_name|email|·/);
});
test('입점 신청은 받는 동안 광장 천막과 위쪽 버튼으로 알린다', () => {
  const room = read('components/space/SpaceRoom.tsx');
  assert.match(room, /applyAsk && <button/); assert.match(room, /where === "village" && applyTill && !marketDay &&/); assert.match(room, /where === "village" && marketDay && goodsOpen\(\)/); assert.match(room, /k === "apply"\) tentRef\.current\(\)/);
});
test('입점 알림: DB가 넣는 종류마다 글이 있고, 마을은 관리자와 신청자만 이따금 묻는다', async () => {
  const model = read('lib/notices/model.ts');
  for (const k of ['new', 'ok', 'no', 'sold', 'cancel', 'done', 'back', 'got']) assert.match(model, new RegExp(`\\n  ${k}: \\['`), k);
  const room = read('components/space/SpaceRoom.tsx');
  assert.match(room, /if \(!stallWatch\) return;/); assert.match(room, /120_000/); assert.match(room, /<HeaderBell village=/);
});
test('남은 자리를 천막과 창에 보이고, 다 차면 마감이라고 적고 신청서를 감춘다(GAME-353)', async () => {
  const { stallFull, stallNext } = await import('../lib/space/stallModel.ts');
  assert.equal(stallFull({ applyWeek: '2027-01-01', left: 0 }), true); assert.equal(stallFull({ applyWeek: '2027-01-01', left: 1 }), false); assert.equal(stallFull({ applyWeek: '2027-01-01' }), false); assert.equal(stallFull({ applyWeek: null, left: 0 }), false);
  assert.equal(stallNext('2027-01-01'), '1월 4일');
  assert.match(read('components/space/SpaceRoom.tsx'), /신청 마감[\s\S]*남은 자리/); assert.match(read('components/space/StallForm.tsx'), /!stallFull\(board\) && <form/);
});
test('야시장 창 셋은 스크롤해도 제목과 닫기가 위에 남는다', () => {
  for (const f of ['StallApplyDialog', 'StallDialog', 'NightMarketDialog']) assert.match(read(`components/space/${f}.tsx`), /sticky top-0 z-10[^"]*bg-\[#1b1836\]/, f);
});
test('다음 신청서에는 저장된 브랜드 이름, 소개, 로고가 채워진다', () => {
  const form = read('components/space/StallForm.tsx');
  assert.match(form, /useState\(board\.brand\?\.name \?\? ""\)/); assert.match(form, /useState\(board\.brand\?\.about \?\? ""\)/); assert.match(form, /saved=\{board\.brand\?\.logoImage\}/);
  assert.match(read('lib/space/stalls.ts'), /board\.brand\.logoImage = url\.get/);
});

test('야시장 팻말은 금, 토, 일에만 걸리고 6시 전에는 여는 때를 알린다(GAME-338)', async () => {
  const { nightMarketDay, nightMarketNext } = await import('../lib/space/golmok.ts'), at = (s) => new Date(`${s}+09:00`);
  assert.deepEqual(['2026-12-31T23:59:00', '2027-01-01T00:00:00', '2027-01-03T23:59:00', '2027-01-04T00:00:00'].map((s) => nightMarketDay(at(s))), [false, true, true, false]);
  assert.equal(nightMarketNext(at('2027-01-01T17:59:00')), '오늘 저녁 6시'); assert.equal(nightMarketNext(at('2027-01-01T18:00:00')), '지금 열려 있어요');
});
test('천막 팻말의 값: 「몇 개부터」가 아니라 발자국 값으로 읽힌다', async () => {
  const { stallPrice } = await import('../lib/space/stallModel.ts');
  assert.equal(stallPrice([{ price: 50 }, { price: 250 }, { price: 15 }]), '발자국 15~250개');
  assert.equal(stallPrice([{ price: 50 }, { price: 50 }, { price: 50 }]), '발자국 50개');
  assert.ok(!/개부터`/.test(read('components/space/SpaceRoom.tsx')));
});
