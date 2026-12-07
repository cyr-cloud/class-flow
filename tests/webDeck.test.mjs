import {test} from 'node:test';
import assert from 'node:assert/strict';
import {webDeckUrl, cleanWebDeck, parseWebDeckHtml, webPage, nextWebStep, cleanWebParts, buildWebSlides, parseWebDeckNotes} from '../lib/lecture/webDeck.ts';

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
  assert.deepEqual(parseWebDeckHtml(html), {title: '3주차 & 1일', slides: [{title: '표지', steps: 0}, {title: '약속', steps: 3}], parts: {}});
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

test('CLS-45 교안에 적은 워드클라우드·설문 장을 그 장 뒤에 끼우고 퀴즈·실습 장을 표시한다', () => {
  const html = `<title>t</title><section class="s" data-title="A" data-steps="1"></section><section class="s" data-title="B" data-steps="0"></section>
<section class="s" data-title="C" data-steps="2"></section>
<script type="application/json" id="classflow">{"1":{"after":[{"type":"wordcloud","prompt":"분야는?"},{"type":"survey","display":"bar","prompt":"얼마나?","options":["적게","많이"],"multiple":false}]},
"2":{"quiz":[{"q":"맞나?","o":["O","X"],"a":[1]}]},"3":{"lab":1}}</script>`;
  const parsed = parseWebDeckHtml(html);
  const parts = cleanWebParts(parsed.parts, parsed.slides.length);
  const slides = buildWebSlides(parsed.slides.map((s) => s.steps), parsed.slides.map((s) => s.title), parts);
  assert.deepEqual(slides.map((s) => [s.slideNo, s.pdfPage ?? null, s.kind, s.content?.type ?? null]),
    [[1, 1, 'normal', null], [2, null, 'normal', 'wordcloud'], [3, null, 'normal', 'survey'], [4, 2, 'quiz', null], [5, 3, 'lab', null]]);
  assert.equal(slides[1].content.id, 'web-p001-a1');
  assert.deepEqual(slides[3].items[0], {id: 'web-p002-q1', slideNo: 4, no: 1, question: '맞나?', options: ['O', 'X'], answers: [1]});
  assert.equal(slides[4].labNo, 1);
  // 웹교안 장만 웹교안으로 띄우고, 끼운 장은 참여 화면으로
  const deck = {url: '/lectures/a/', title: 't', steps: parsed.slides.map((s) => s.steps)};
  assert.equal(webPage(deck, slides[3].pdfPage, false), 2);
  assert.equal(webPage(deck, 2, true), null);
});

test('CLS-45 참여 정보가 틀리면 받지 않는다', () => {
  assert.deepEqual(cleanWebParts(undefined, 3), {});
  assert.throws(() => cleanWebParts({'9': {lab: 1}}, 3));
  assert.throws(() => cleanWebParts({'1': {after: [{type: 'script', prompt: 'x'}]}}, 3));
  assert.throws(() => cleanWebParts({'1': {after: [{type: 'survey', display: 'bar', prompt: 'x', options: ['하나']}]}}, 3));
  assert.throws(() => cleanWebParts({'1': {quiz: [{q: 'x', o: ['O']}]}}, 3));
  assert.throws(() => cleanWebParts({'1': {lab: -1}}, 3));
  assert.throws(() => parseWebDeckHtml('<script type="application/json" id="classflow">{깨짐</script>'));
  // 정답 번호가 선택지 밖이면 버린다
  assert.deepEqual(cleanWebParts({'1': {quiz: [{q: 'x', o: ['O', 'X'], a: [5, 1, 1]}]}}, 3)['1'].quiz[0].a, [1]);
});

test('deck notes follow section order, so inserted guide slides keep scripts aligned', () => {
  const html = `<section class="s" id="s12"><h2>실습</h2><template class="notes">실습 1 대본 &amp; 키</template></section>
<section class="s guide" id="s12g"><template class="notes">실습 1 대본</template></section>
<section class="s" id="s13"><p>표지</p></section>
<section class="other"><template class="notes">무시</template></section>`;
  assert.deepEqual(parseWebDeckNotes(html), ['실습 1 대본 & 키', '실습 1 대본', '']);
});

test('step progress quiz keeps no answer and marks items as progress', () => {
  const parts = cleanWebParts({'2': {lab: 1, quiz: [{q: '실습 1 어디까지 했나요?', o: ['Step 1', 'Step 2'], a: [0], p: true}]}}, 3);
  assert.deepEqual(parts['2'].quiz[0], {q: '실습 1 어디까지 했나요?', o: ['Step 1', 'Step 2'], a: [], p: true});
  const slides = buildWebSlides([1, 1, 1], ['a', 'b', 'c'], parts);
  const item = slides[1].items[0];
  assert.equal(item.progress, true);
  assert.deepEqual(item.answers, []);
});
