import {test} from 'node:test';
import assert from 'node:assert/strict';
import {addToTimer, checkTimer, formatLeft, musicEmbedUrl, parseYoutube, pauseTimer, resumeTimer, startNotice, startTimer, startUntil, timerLeft} from '../lib/live/timer.ts';

test('start, pause, resume keep the remaining time', () => {
  const t = startTimer(5 * 60_000, 1000);
  assert.equal(timerLeft(t, 1000 + 60_000), 4 * 60_000);
  const p = pauseTimer(t, 1000 + 60_000);
  assert.equal(p.endsAt, null);
  assert.equal(timerLeft(p, 999_999_999), 4 * 60_000);
  const r = resumeTimer(p, 500_000);
  assert.equal(timerLeft(r, 500_000 + 30_000), 4 * 60_000 - 30_000);
});

test('+1 minute works while running, paused and after the end', () => {
  const t = startTimer(60_000, 0);
  assert.equal(timerLeft(addToTimer(t, 60_000, 30_000), 30_000), 90_000);
  assert.equal(timerLeft(addToTimer(pauseTimer(t, 30_000), 60_000, 40_000), 0), 90_000);
  assert.equal(timerLeft(addToTimer(t, 60_000, 120_000), 120_000), 60_000);
});

test('format shows m:ss and h:mm:ss', () => {
  assert.equal(formatLeft(245_000), '4:05');
  assert.equal(formatLeft(12 * 60_000), '12:00');
  assert.equal(formatLeft(3_723_000), '1:02:03');
  assert.equal(formatLeft(400), '0:01');
  assert.equal(formatLeft(-5), '0:00');
});

test('server check refuses broken timers', () => {
  const ok = startTimer(60_000, Date.now());
  assert.deepEqual(checkTimer(ok), ok);
  assert.deepEqual(checkTimer({totalMs: 60_000, endsAt: null, pausedLeftMs: 1000}), {totalMs: 60_000, endsAt: null, pausedLeftMs: 1000, label: null, music: null, big: false});
  for (const bad of [null, [], {}, {totalMs: 0, endsAt: Date.now(), pausedLeftMs: null},
    {totalMs: 4 * 3600_000, endsAt: Date.now(), pausedLeftMs: null},
    {totalMs: 60_000, endsAt: null, pausedLeftMs: null},
    {totalMs: 60_000, endsAt: Date.now(), pausedLeftMs: 5},
    {totalMs: 60_000, endsAt: 'soon', pausedLeftMs: null},
    {totalMs: 60_000, endsAt: Date.now() + 24 * 3600_000, pausedLeftMs: null},
    {...ok, label: '아주아주아주아주긴쉬는시간이름'},
    {...ok, music: {video: 'bad'}},
    {...ok, music: {}},
    {...ok, big: 'yes'},
    {...ok, id: '<x>'},
    {...ok, music: {list: 'x"><script>'}}]) {
    assert.throws(() => checkTimer(bad));
  }
});

test('until mode ends at that clock time today', () => {
  const now = new Date(2026, 11, 6, 12, 10, 30).getTime();
  const t = startUntil('13:00', now, {label: '점심시간'});
  assert.equal(t.endsAt, new Date(2026, 11, 6, 13, 0, 0).getTime());
  assert.equal(timerLeft(t, now), 49 * 60_000 + 30_000);
  assert.equal(t.label, '점심시간');
  assert.throws(() => startUntil('12:00', now), /지난/);
  assert.throws(() => startUntil('16:00', now), /3시간/);
  assert.throws(() => startUntil('25:00', now));
});

test('label and music survive pause, resume and +1', () => {
  const music = {list: 'PLx0sYbCqOb8TBPRdmBHs5Iftvv9TPboYG'};
  let t = startTimer(600_000, 0, {label: '쉬는 시간', music});
  t = addToTimer(resumeTimer(pauseTimer(t, 1000), 2000), 60_000, 3000);
  assert.equal(t.label, '쉬는 시간');
  assert.deepEqual(t.music, music);
  assert.deepEqual(checkTimer({...t, endsAt: Date.now() + 1000}).music, music);
});

test('youtube addresses become playlist or video ids', () => {
  const L = 'PLx0sYbCqOb8TBPRdmBHs5Iftvv9TPboYG';
  assert.deepEqual(parseYoutube(`https://www.youtube.com/playlist?list=${L}`), {list: L});
  assert.deepEqual(parseYoutube(`https://music.youtube.com/playlist?list=${L}&si=abc`), {list: L});
  assert.deepEqual(parseYoutube(`https://www.youtube.com/watch?v=jfKfPfyJRdk&list=${L}`), {list: L, video: 'jfKfPfyJRdk'});
  assert.deepEqual(parseYoutube('youtu.be/jfKfPfyJRdk?si=x'), {video: 'jfKfPfyJRdk'});
  assert.deepEqual(parseYoutube('https://www.youtube.com/live/jfKfPfyJRdk'), {video: 'jfKfPfyJRdk'});
  assert.equal(parseYoutube('https://vimeo.com/123'), null);
  assert.equal(parseYoutube('그냥 글자'), null);
  assert.match(musicEmbedUrl({list: L}), /youtube-nocookie\.com\/embed\/videoseries\?.*list=PLx0/);
  assert.match(musicEmbedUrl({video: 'jfKfPfyJRdk'}), /embed\/jfKfPfyJRdk\?autoplay=1/);
  assert.doesNotMatch(musicEmbedUrl({video: 'jfKfPfyJRdk'}), /loop|playlist/);
});

test('big popup flag and id are kept', () => {
  const t = startTimer(600_000, 1000, {label: '쉬는 시간', big: true});
  assert.equal(t.big, true);
  assert.equal(t.id, (1000).toString(36));
  const p = pauseTimer(t, 2000);
  assert.equal(p.big, true);
  assert.equal(p.id, t.id);
  assert.equal(checkTimer({...t, endsAt: Date.now() + 1000}).big, true);
  assert.equal(startTimer(60_000, 0).big, false);
});

test('notice rides on a timer, or shows alone without time', () => {
  const t = startTimer(300_000, 0, {label: '쉬는 시간', notice: '  내려오실 때   노트북 가지고 오세요 '});
  assert.equal(t.notice, '내려오실 때 노트북 가지고 오세요');
  assert.equal(addToTimer(pauseTimer(t, 1000), 60_000, 2000).notice, t.notice);
  const n = startNotice(5000, {label: '공지', notice: '1층으로 내려오세요', big: true, music: {list: 'PLx0sYbCqOb8TBPRdmBHs5Iftvv9TPboYG'}});
  assert.equal(n.noticeOnly, true);
  assert.equal(n.endsAt, null);
  assert.equal(n.music, null);
  assert.equal(timerLeft(n, 999_999_999), 1000);
  assert.deepEqual(checkTimer(n), n);
  assert.throws(() => startNotice(0, {notice: '   '}), /공지/);
  assert.throws(() => checkTimer({...n, notice: 'ㄱ'.repeat(81)}), /80자/);
  assert.throws(() => checkTimer({...n, notice: null}), /공지/);
  assert.throws(() => checkTimer({...n, noticeOnly: 'yes'}));
  const plain = startTimer(60_000, Date.now());
  assert.equal('notice' in plain, false);
  assert.equal('noticeOnly' in plain, false);
});
