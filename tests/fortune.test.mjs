import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { FORTUNE_COUNTS, fortuneOf, kstDate, starsOf } from '../lib/space/fortune.ts';

// 소원 분수 오늘의 운세(GAME-98, 2026-12-05): 미리 써 둔 문구에서 사람·날짜로 고른다
test('같은 사람·같은 날이면 늘 같은 운세, 날이 바뀌면 바뀐다', () => {
  const a = fortuneOf('user-a', '2026-12-05');
  assert.deepEqual(fortuneOf('user-a', '2026-12-05'), a);
  const days = Array.from({ length: 10 }, (_, i) => JSON.stringify(fortuneOf('user-a', `2026-12-${String(i + 5).padStart(2, '0')}`)));
  assert.ok(new Set(days).size >= 8);
  const people = Array.from({ length: 20 }, (_, i) => fortuneOf(`user-${i}`, '2026-12-05').total);
  assert.ok(new Set(people).size >= 6); // 사람마다 다르게
});

test('운세 값의 범위와 문구 묶음 크기', () => {
  for (let i = 0; i < 200; i++) {
    const f = fortuneOf(`u${i}`, '2026-12-05');
    assert.ok(f.stars >= 1 && f.stars <= 5);
    assert.ok(f.number >= 1 && f.number <= 9);
    assert.ok(f.total && f.study && f.tip && f.color);
  }
  assert.ok(FORTUNE_COUNTS.total >= 12 && FORTUNE_COUNTS.study >= 10);
});

test('날짜는 한국 시간으로 바뀐다', () => {
  assert.equal(kstDate(new Date('2026-12-04T14:59:00Z')), '2026-12-04');
  assert.equal(kstDate(new Date('2026-12-04T15:00:00Z')), '2026-12-05');
});

test('분수대를 누르면 운세 창이 열리고, 마을 창 머리글은 스크롤해도 남는다', () => {
  const room = readFileSync(new URL('../components/space/SpaceRoom.tsx', import.meta.url), 'utf8');
  assert.match(room, /p\.kind === "fountain"\) return \{ title: "소원 분수/);
  assert.match(room, /<FortuneDialog /);
  for (const d of ['Board', 'Feed', 'Nest', 'Shop', 'Train', 'XmasBox', 'Fortune']) {
    const src = readFileSync(new URL(`../components/space/${d}Dialog.tsx`, import.meta.url), 'utf8');
    assert.match(src, /sticky top-0 z-10 flex items-start justify-between/, d); // 2026-12-05 「밑으로 내리면 x 표시가 안 보임」
  }
});

// 2026-12-05 「나쁜 운세를 넣어야 현실성 있는 거 아냐?」: 별 1~2개 조심하는 날도 나온다
test('나쁜 운세(별 1~2개)도 가끔 나온다', () => {
  assert.deepEqual([0, 7, 8, 24, 25, 54, 55, 82, 83, 99].map(starsOf), [1, 1, 2, 2, 3, 3, 4, 4, 5, 5]);
  const stars = Array.from({ length: 1000 }, (_, i) => fortuneOf(`u${i}`, '2026-12-05').stars);
  const bad = stars.filter((n) => n <= 2).length;
  assert.ok(bad > 150 && bad < 350, String(bad));
  assert.ok(FORTUNE_COUNTS.bad >= 6);
});

// 2026-12-05 「더 다양하게 만들어줘」: 문구 묶음을 늘리고 행운의 장소를 더했다
test('운세 문구가 다양하고 겹치지 않는다', () => {
  assert.ok(FORTUNE_COUNTS.total >= 50 && FORTUNE_COUNTS.study >= 30 && FORTUNE_COUNTS.tip >= 25 && FORTUNE_COUNTS.color >= 20 && FORTUNE_COUNTS.place >= 10);
  const f = fortuneOf('u1', '2026-12-05');
  assert.equal(typeof f.place, 'string');
  // 한 사람이 한 달(30일) 동안 같은 총운을 거의 다시 보지 않는다
  const days = Array.from({ length: 30 }, (_, i) => fortuneOf('u1', `2026-12-${String(i + 1).padStart(2, '0')}`).total);
  assert.ok(new Set(days).size >= 18, String(new Set(days).size));
});

// 2026-12-05 「스크롤 내리면 위에 헤더가 안 보여, 헤더는 고정되게」: 마을·캐릭터 창 머리글이 붙어 있는다
test('스크롤해도 창 머리글(닫기)이 위에 붙어 있다', () => {
  const css = (f) => readFileSync(new URL(`../components/${f}`, import.meta.url), 'utf8');
  for (const [f, cls] of [['space/Billboard.module.css', '.head'], ['space/Duel.module.css', '.head'], ['space/Mail.module.css', '.head'], ['space/Quiz.module.css', '.top'], ['space/Quiz.module.css', '.stampTop'], ['space/SpaceRoom.module.css', '.lookTop'], ['characters/CharacterRoom.module.css', '.close']]) {
    const rule = css(f).split(/\r?\n/).find((l) => l.startsWith(`${cls} {`));
    assert.match(rule, /position: sticky/, `${f} ${cls}`);
  }
  assert.match(css('space/LibraryDialog.tsx'), /sticky top-0/);
});

// 2026-12-05 「앞 1초 자르고 붙여」: 분수를 누르면 동전 영상을 먼저 보여 주고, 건너뛰기·움직임 줄이기를 지킨다
test('운세 창은 동전 영상을 먼저 보여 주고 건너뛸 수 있다', () => {
  const src = readFileSync(new URL('../components/space/FortuneDialog.tsx', import.meta.url), 'utf8');
  assert.match(src, /\/media\/fountain-coin\.mp4/);
  assert.match(src, /muted playsInline/);
  assert.match(src, /prefers-reduced-motion: reduce/);
  assert.match(src, /건너뛰기/);
  assert.match(src, /onEnded=\{\(\) => setCoin\(false\)\}/);
  const size = readFileSync(new URL('../public/media/fountain-coin.mp4', import.meta.url)).length;
  assert.ok(size > 10_000 && size < 400_000, String(size));
});
