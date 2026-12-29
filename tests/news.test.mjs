import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {fresh, liveNews, daysSince, monthDay, todayKst, NEWS_DAYS} from '../lib/home/news.ts';

test('메인 배너 새 소식은 올린 날 포함 7일만 보이고 keep은 계속 보인다(2026-12-07)', () => {
  assert.equal(NEWS_DAYS, 7);
  assert.equal(daysSince('2026-12-02', '2026-12-08'), 6);
  assert.equal(fresh({posted: '2026-12-02'}, '2026-12-08'), true);
  assert.equal(fresh({posted: '2026-12-02'}, '2026-12-09'), false);
  assert.equal(fresh({posted: '2026-12-02', keep: true}, '2027-01-30'), true);
  assert.equal(monthDay('2026-12-07'), '12/7');
  assert.equal(todayKst(Date.parse('2026-12-07T15:30:00Z')), '2026-12-08');
});

test('배너마다 올린 날이 있고, 태그의 NEW 옆에 날짜를 보여 준다(12/7 사용자 「NEW 옆에 12/7 정도로만」)', () => {
  const src = readFileSync(new URL('../components/home/EventSlider.tsx', import.meta.url), 'utf8');
  const ids = [...src.matchAll(/id: "([a-z]+)", posted: "(\d{4}-\d{2}-\d{2})"/g)];
  const all = [...src.matchAll(/^\s+id: "([a-z]+)",/gm)];
  assert.ok(ids.length >= 10);
  assert.equal(ids.length, all.length);
  assert.match(src, /tagWithDate\(fresh\(s\) \? s\.tag : [^,]+, \"\"\), monthDay\(s\.posted\)\)/);
  assert.match(src, /liveNews\(SLIDES/);
});

// 2026-12-29 사용자 「그동안의 배너들이 다 없어졌네? 예전 배너만 남고」
test('새 소식이 뜸해도 최신 소식 여섯 개는 남고, 7일 안의 소식이 많으면 모두 보인다', () => {
  const day = (n) => new Date(Date.parse('2026-12-29') - n * 86400000).toISOString().slice(0, 10), mk = (id, n, keep) => ({id, posted: day(n), keep});
  const few = [mk('a', 1), mk('b', 7), mk('c', 8), mk('d', 9), mk('e', 12), mk('f', 12), mk('g', 15), mk('k', 27, true)];
  assert.equal(liveNews(few, '2026-12-29').map((s) => s.id).join(), 'a,b,c,d,e,f,k');
  const many = Array.from({length: 8}, (_, n) => mk(`n${n}`, Math.min(n, 6)));
  assert.equal(liveNews([...many, mk('old', 9)], '2026-12-29').length, 8);
});
