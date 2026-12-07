import {test} from 'node:test';
import assert from 'node:assert/strict';
import {webDeckUrl, cleanWebDeck, parseWebDeckHtml, webPage, nextWebStep} from '../lib/lecture/webDeck.ts';

test('web deck url keeps only our /lectures/<name>/ path', () => {
  assert.equal(webDeckUrl('/lectures/sesac2-w3d1/'), '/lectures/sesac2-w3d1/');
  assert.equal(webDeckUrl('/lectures/sesac2-w3d1'), '/lectures/sesac2-w3d1/');
  assert.equal(webDeckUrl('http://127.0.0.1:3311/lectures/sesac2-w3d1/index.html#4'), '/lectures/sesac2-w3d1/');
  assert.equal(webDeckUrl('/lectures/../secret/'), null);
  assert.equal(webDeckUrl('/api/live/x/'), null);
  assert.equal(webDeckUrl('javascript:alert(1)'), null);
  assert.equal(webDeckUrl(42), null);
});

test('cleanWebDeck validates pages and steps', () => {
  assert.deepEqual(cleanWebDeck({url: '/lectures/a/', title: ' 강의 ', steps: [0, 3]}), {url: '/lectures/a/', title: '강의', steps: [0, 3]});
  assert.throws(() => cleanWebDeck({url: '/lectures/a', title: '', steps: [0]}));
  assert.throws(() => cleanWebDeck({url: '/lectures/a/', title: '', steps: []}));
  assert.throws(() => cleanWebDeck({url: '/lectures/a/', title: '', steps: [1.5]}));
  assert.throws(() => cleanWebDeck({url: '/lectures/a/', title: '', steps: [99]}));
});

test('parseWebDeckHtml reads sections in order', () => {
  const html = '<title>3주차 &amp; 1일</title><section class="s" id="s1" data-title="표지" data-steps="0"></section><section class="x"></section><section class="s on" data-title="약속" data-steps="3">';
  assert.deepEqual(parseWebDeckHtml(html), {title: '3주차 & 1일', slides: [{title: '표지', steps: 0}, {title: '약속', steps: 3}]});
});

test('web page falls back to PDF outside the web deck', () => {
  const deck = {url: '/lectures/a/', title: 'a', steps: [0, 2]};
  assert.equal(webPage(deck, 2, false), 2);
  assert.equal(webPage(deck, 3, false), null);
  assert.equal(webPage(deck, 1, true), null);
  assert.equal(webPage(null, 1, false), null);
});

test('arrow keys walk steps before slides', () => {
  const deck = {url: '/lectures/a/', title: 'a', steps: [0, 2]};
  assert.equal(nextWebStep(deck, 2, 0, 1), 1);
  assert.equal(nextWebStep(deck, 2, 1, 1), 2);
  assert.equal(nextWebStep(deck, 2, 2, 1), null);
  assert.equal(nextWebStep(deck, 2, 2, -1), 1);
  assert.equal(nextWebStep(deck, 2, 0, -1), null);
  assert.equal(nextWebStep(deck, 1, 0, 1), null);
  assert.equal(nextWebStep(deck, null, 0, 1), null);
});
