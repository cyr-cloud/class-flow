import test from 'node:test';
import assert from 'node:assert/strict';
import { DRAW, createDraw, initials, normWord, cleanStroke } from './draw.mjs';

function setup(n = 3) {
  let t = 1000;
  const sent = [], to = [], doodle = [];
  const people = Array.from({ length: n }, (_, i) => ({ pid: `p${i}`, name: `이름${i}` }));
  const d = createDraw({
    now: () => t, random: () => 0, people: () => people,
    send: (e, p) => sent.push([e, p]), sendTo: (pid, e, p) => to.push([pid, e, p]),
    pickTicket: () => 'tk', wordOk: (g, r, w, sig) => sig === 'ok', rewardTicket: (pid, g, rank) => `r${rank}`,
    doodled: (pid, s) => doodle.push([pid, s.length]),
  });
  const gone = (pid) => { const i = people.findIndex((p) => p.pid === pid); if (i >= 0) people.splice(i, 1); }, back = (pid) => people.push({ pid, name: pid });
  return { d, sent, to, doodle, people, gone, back, step: (ms) => { t += ms; d.tick(t); } };
}

test('비교는 띄어쓰기·대소문자를 무시한다', () => {
  assert.equal(normWord(' 크리스마스 트리! '), '크리스마스트리');
  assert.equal(cleanStroke({ p: [1, 2, 3], c: 1, w: 1 }), null);
  assert.deepEqual(cleanStroke({ p: [1, 2000, 3.4, 4], c: 99, w: 2 }), { p: [1, 1000, 3, 4], c: 0, w: 2 });
});

test('모집 → 고르기 → 그리기 → 맞히기 → 10문제 → 순위 · 보상 · 꼴등 낙서', () => {
  const { d, to, sent, doodle, step } = setup(3);
  assert.ok(d.open({ pid: 'p0', name: '이름0' }).ok);
  assert.ok(d.join({ pid: 'p1', name: '이름1' }).ok);
  assert.ok(d.join({ pid: 'p2', name: '이름2' }).ok);
  step(DRAW.GATHER);
  for (let r = 0; r < DRAW.ROUNDS; r++) {
    const v = d.view();
    assert.equal(v.phase, 'pick');
    assert.equal(v.round, r + 1);
    const drawer = v.drawer;
    const start = new Map(v.players.map((x) => [x.pid, x.score])), before = (p) => start.get(p);
    assert.ok(to.some(([pid, e]) => pid === drawer && e === 'draw:pick'));
    assert.equal(d.choose(drawer, '사과', 'bad').ok, false);
    assert.ok(d.choose(drawer, '사과', 'ok').ok);
    assert.ok(d.stroke(drawer, { p: [0, 0, 10, 10] }));
    assert.equal(d.stroke('p9', { p: [0, 0, 10, 10] }), null);
    const others = ['p0', 'p1', 'p2'].filter((p) => p !== drawer);
    if (r % 2) { step(DRAW.HINT_AT); assert.equal(d.view().hint, 'ㅅㄱ', '시간이 지나면 초성'); } else assert.equal(d.view().hint, null);
    assert.equal(d.stroke(drawer, { p: [5, 5], k: 0 }), null, '문제 그림에는 스티커를 못 쓴다');
    assert.equal(d.guess(others[0], '바나나').right, false);
    assert.equal(d.guess(others[0], '사 과').right, true);
    assert.equal(d.view().phase, 'reveal', '한 명이 맞히면 바로 끝난다');
    assert.deepEqual(d.view().guessed, [others[0]]);
    assert.equal(d.guess(others[1], '사과').ok, false, '두 번째 사람은 점수를 못 받는다');
    const got = (p) => d.view().players.find((x) => x.pid === p).score - before(p);
    assert.deepEqual([got(others[0]), got(drawer), got(others[1])], [DRAW.HIT + (r % 2 ? 0 : DRAW.FAST_BONUS), DRAW.DRAWER, 0]);
    step(DRAW.REVEAL);
  }
  const end = sent.find(([e]) => e === 'draw:end')[1];
  assert.equal(end.ranks.length, 3);
  assert.ok(to.filter(([, e]) => e === 'draw:reward').length >= 1);
  assert.equal(d.view().phase, 'doodle');
  const loser = d.view().loser;
  const other = ['p0', 'p1', 'p2'].find((p) => p !== loser);
  assert.ok(d.stroke(other, { p: [100, 100, 200, 200] }));
  assert.equal(d.stroke(loser, { p: [100, 100, 200, 200] }), null);
  assert.deepEqual(d.stroke(other, { p: [300, 300, 9, 9], w: 2, k: 1, i: 'a1' }), { p: [300, 300], c: 0, w: 2, k: 1, i: 'a1' });
  assert.equal(d.stroke(other, { p: [1, 1], k: DRAW.STICKER_KINDS }), null, '없는 스티커');
  assert.deepEqual(d.edit(other, { i: 'a1', s: 5000, r: 270 }), { i: 'a1', s: DRAW.STICKER_MAX, r: -90 }, '크기는 끝까지만, 기울기는 -180~179');
  assert.equal(d.edit(loser, { i: 'a1', s: 100 }), null, '꼴등은 못 바꾼다');
  assert.equal(d.edit(other, { i: '없음', s: 100 }), null);
  assert.equal(d.edit(other, { i: 'a1', s: 'x' }), null);
  assert.equal(d.move(loser, ['a1'], 5, 5), null, '꼴등은 못 옮긴다');
  assert.deepEqual(d.move(other, ['a1'], 50, -900), { ids: ['a1'], dx: 50, dy: -300 }, '밖으로는 안 나간다');
  assert.deepEqual(d.strokes().find((l) => l.i === 'a1').p, [350, 0]);
  assert.equal(d.move(other, ['없음'], 5, 5), null);
  assert.deepEqual(d.erase(loser, ['a1']), [], '꼴등은 못 지운다');
  assert.deepEqual(d.erase(other, ['a1', 'zz']), ['a1']);
  for (let i = 0; i < DRAW.STICKERS; i++) assert.ok(d.stroke(other, { p: [1, 1], k: 0, i: `s${i}` }));
  assert.equal(d.stroke(other, { p: [1, 1], k: 0 }), null, '스티커 수 제한');
  assert.equal(d.erase(other, Array.from({ length: DRAW.STICKERS }, (_, i) => `s${i}`)).length, DRAW.STICKERS);
  // 이전 · 다음 버튼: 지운 것이 원래 순서로 돌아온다
  for (const i of ['u1', 'u2', 'u3']) d.stroke(other, { p: [1, 1, 5, 5], i });
  const order = () => d.strokes().map((l) => l.i).filter(Boolean);
  d.erase(other, ['u1']); d.erase(other, ['u2']);
  assert.deepEqual(d.restore(loser, ['u1', 'u2']), [], '꼴등은 못 되살린다');
  assert.equal(d.restore(other, ['u1', 'u2', '없음']).length, 2);
  assert.deepEqual(order(), ['u1', 'u2', 'u3']);
  assert.deepEqual(d.restore(other, ['u1']), [], '이미 있는 것은 그대로');
  d.erase(other, ['u1', 'u2', 'u3']);
  step(DRAW.DOODLE);
  assert.deepEqual(doodle, [[loser, 1]]);
  assert.equal(d.view(), null);
});

test('모르는 단어는 한 차례에 두 번까지 패스한다', () => {
  const { d, to, step } = setup(3);
  d.open({ pid: 'p0', name: '이름0' }); d.join({ pid: 'p1', name: '이름1' }); d.join({ pid: 'p2', name: '이름2' });
  step(DRAW.GATHER);
  const drawer = d.view().drawer, other = ['p0', 'p1', 'p2'].find((p) => p !== drawer), picks = () => to.filter(([, e]) => e === 'draw:pick').length, n = picks();
  assert.equal(d.pass(other).ok, false, '그리는 사람만');
  step(5000);
  assert.ok(d.pass(drawer).ok);
  assert.equal(d.view().left, DRAW.PICK, '고르는 시간을 다시 준다');
  assert.ok(d.pass(drawer).ok, '고를 때 두 번째도');
  const v = d.view();
  assert.deepEqual([v.phase, v.round, v.drawer, v.passLeft], ['pick', 1, drawer, 0]);
  assert.equal(picks(), n + 2);
  assert.equal(d.pass(drawer).ok, false, '세 번째는 안 된다');
  d.choose(drawer, '포도', 'ok');
  d.guess(other, '포도'); step(DRAW.REVEAL);
  assert.equal(d.view().passLeft, DRAW.PASS, '다음 차례에는 다시 두 번');
  // 2026-12-30 사용자 「단어 패스는 처음에만 가능하게 해줘」
  const next = d.view().drawer; d.choose(next, '사과', 'ok');
  assert.equal(d.pass(next).ok, false, '그리기 시작하면 못 바꾼다');
  assert.equal(d.view().phase, 'draw');
});

test('패스해도 그리는 사람은 그대로다: 앞 순서에서 나갔던 사람이 돌아와도(2026-12-30 사용자 「왜 그림퀴즈 패스 누르면 다음사람으로 가?」)', () => {
  const { d, step, gone, back } = setup(3);
  d.open({ pid: 'p0', name: '이름0' }); d.join({ pid: 'p1', name: '이름1' }); d.join({ pid: 'p2', name: '이름2' });
  step(DRAW.GATHER);
  const first = d.view().drawer;
  gone(first); step(1); step(DRAW.AWAY);
  const second = d.view().drawer, third = ['p0', 'p1', 'p2'].find((p) => p !== first && p !== second);
  back(first); gone(third);
  d.choose(second, '사과', 'ok'); step(DRAW.ROUND); step(DRAW.REVEAL); // 셋째가 없어 첫째가 그린다
  assert.equal(d.view().drawer, first);
  back(third);
  assert.ok(d.pass(first).ok);
  assert.equal(d.view().drawer, first, '돌아온 셋째에게 넘어가지 않는다');
  assert.equal(d.view().left, DRAW.PICK);
});

test('전체 지우기도 되돌린다. 다음 차례에는 앞 그림을 못 살린다', () => {
  const { d, step } = setup(3);
  d.open({ pid: 'p0', name: '이름0' }); d.join({ pid: 'p1', name: '이름1' }); d.join({ pid: 'p2', name: '이름2' });
  step(DRAW.GATHER);
  const drawer = d.view().drawer;
  d.choose(drawer, '사과', 'ok');
  for (const i of ['a', 'b', 'c']) d.stroke(drawer, { p: [1, 1, 5, 5], i });
  assert.ok(d.clear(drawer));
  assert.equal(d.restore('p9', ['a']).length, 0);
  assert.deepEqual(d.restore(drawer, ['a', 'b', 'c']).map((x) => x.at), [null, 'a', 'b']);
  assert.deepEqual(d.strokes().map((l) => l.i), ['a', 'b', 'c']);
  d.clear(drawer); step(DRAW.ROUND); step(DRAW.REVEAL); d.choose(d.view().drawer, '포도', 'ok');
  assert.deepEqual(d.restore(d.view().drawer, ['a']), []);
});

test('영어 제시어: 한글로 읽어 적어도 정답, 힌트는 첫 글자만, 뜻은 공개할 때', () => {
  assert.deepEqual(['MCP', 'GA4', '사과', 'QR코드', 'Git'].map(initials), ['M○○', 'G○○', 'ㅅㄱ', 'Q○ㅋㄷ', 'G○○']);
  for (const answer of ['mcp', 'MCP', '엠씨피', '엠 씨 피']) {
    const { d, step } = setup(3);
    d.open({ pid: 'p0', name: '이름0' }); d.join({ pid: 'p1', name: '이름1' }); d.join({ pid: 'p2', name: '이름2' });
    step(DRAW.GATHER);
    const drawer = d.view().drawer, other = ['p0', 'p1', 'p2'].find((p) => p !== drawer);
    for (const bad of ['엠씨피', [1], [''], Array(9).fill('a')]) assert.equal(d.choose(drawer, 'MCP', 'ok', bad, '뜻').ok, false);
    assert.ok(d.choose(drawer, 'MCP', 'ok', ['엠씨피'], '이어 주는 방식').ok);
    assert.deepEqual([d.view().en, d.view().len, d.view().mean, d.view().also], [true, 3, undefined, undefined], '그리는 동안에는 뜻을 안 보낸다');
    step(DRAW.HINT_AT); assert.equal(d.view().hint, 'M○○');
    assert.equal(d.guess(other, '엠씨').close, true, '한글 답과 거의 같은 글도 나만 본다');
    assert.equal(d.guess(other, '...').right, false);
    assert.equal(d.guess(other, answer).right, true);
    assert.deepEqual([d.view().word, d.view().also, d.view().mean], ['MCP', '엠씨피', '이어 주는 방식']);
  }
});

test('3명이 안 되면 시작하지 않는다', () => {
  const { d, sent, step } = setup(3);
  d.open({ pid: 'p0', name: '이름0' });
  d.join({ pid: 'p1', name: '이름1' });
  step(DRAW.GATHER);
  assert.equal(d.view(), null);
  assert.equal(sent.at(-2)[1].why, 'few');
});

test('스티커 수가 화면과 같다', async () => {
  const { readFileSync } = await import('node:fs');
  const src = readFileSync(new URL('../components/space/DoodleStickers.tsx', import.meta.url), 'utf8');
  assert.equal(src.split('export const DOODLE_STICKERS')[1].split('\n];')[0].match(/\{ name: "/g).length, DRAW.STICKER_KINDS);
});
