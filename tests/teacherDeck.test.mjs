import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {zipSync, strToU8} from 'fflate';
import {isTeacherDeck, withPathPass, cleanZipPath, stripCommonFolder, PATH_PASS_RE} from '../lib/lecture/teacherDeck.ts';
import {checkDeckZip, patchEngine} from '../lib/lecture/teacherDeckUpload.ts';
import {makePass, checkPass, cleanPassTarget, deckNameOf} from '../lib/lecture/pass.ts';

const template = readFileSync(new URL('../docs/web-lecture-kit/template/index.html', import.meta.url), 'utf8');

test('teacher deck names are t- + 12 chars and pass the existing deck rules', () => {
  assert.equal(isTeacherDeck('t-abcdef123456'), true);
  assert.equal(isTeacherDeck('sesac2-w3d1'), false);
  assert.equal(isTeacherDeck('t-short'), false);
  assert.equal(deckNameOf('/lectures/t-abcdef123456/index.html'), 't-abcdef123456');
  assert.equal(cleanPassTarget('/lectures/t-abcdef123456/index.html?live=1'), '/lectures/t-abcdef123456/index.html?live=1');
});

test('path pass goes inside the address and is checked like the cookie pass', () => {
  const pass = makePass('secret', 't-abcdef123456');
  const to = withPathPass('/lectures/t-abcdef123456/index.html?live=1', pass);
  assert.equal(to, `/lectures/t-abcdef123456/~${pass}/index.html?live=1`);
  const seg = to.split('/')[3];
  assert.equal(PATH_PASS_RE.exec(seg)[1], pass);
  assert.equal(checkPass('secret', 't-abcdef123456', pass), true);
  assert.equal(checkPass('secret', 't-other0000000', pass), false);
});

test('zip paths: safe names and served file types only', () => {
  assert.equal(cleanZipPath('assets/a.png'), 'assets/a.png');
  assert.equal(cleanZipPath('./index.html'), 'index.html');
  assert.equal(cleanZipPath('../x.html'), null);
  assert.equal(cleanZipPath('assets/.env'), null);
  assert.equal(cleanZipPath('notes.md'), null);
  assert.equal(cleanZipPath('assets/그림.png'), null);
  assert.equal(stripCommonFolder(['deck/index.html', 'deck/assets/a.png']), 'deck/');
  assert.equal(stripCommonFolder(['index.html', 'assets/a.png']), '');
});

test('engine patch lets the isolated document talk to ClassFlow and is idempotent', () => {
  const src = "parent.postMessage({type:'cf-ready'},location.origin);if(e.origin!==location.origin||e.source!==parent)return;";
  const once = patchEngine(src);
  assert.ok(once.includes("(location.origin==='null'?'*':location.origin))"));
  assert.ok(once.includes("(location.origin!=='null'&&e.origin!==location.origin)"));
  assert.equal(patchEngine(once), once);
});

test('the kit template passes the upload check', () => {
  const zip = zipSync({
    'my-deck/index.html': strToU8(template),
    'my-deck/assets/example.svg': strToU8('<svg xmlns="http://www.w3.org/2000/svg"/>'),
    'my-deck/README.md': strToU8('skip me'),
    '__MACOSX/my-deck/._index.html': strToU8('x'),
  });
  const r = checkDeckZip(zip);
  assert.equal(r.slides, 5);
  assert.equal(r.quizzes, 1);
  assert.equal(r.labs, 1);
  assert.deepEqual(r.files.map((f) => f.path).sort(), ['assets/example.svg', 'index.html']);
  assert.deepEqual(r.skipped, ['my-deck/README.md']);
});

test('upload check rejects a zip without the engine or without index.html', () => {
  assert.throws(() => checkDeckZip(zipSync({'a/b.png': strToU8('x')})), /index\.html/);
  const noEngine = '<title>x</title><section class="s" id="s1" data-title="a" data-steps="0"></section>';
  assert.throws(() => checkDeckZip(zipSync({'index.html': strToU8(noEngine)})), /엔진/);
});

test('upload adds the ClassFlow decoration once and stops click-to-advance inside the live screen', async () => {
  const {injectDecor} = await import('../lib/lecture/teacherDeckUpload.ts');
  const once = injectDecor('<html><body><p>x</p></body></html>');
  assert.ok(once.includes('id="cf-decor"'));
  assert.ok(once.includes("d.type==='cf-decor'"));
  assert.equal(injectDecor(once), once);
  const eng = "document.getElementById('stage').addEventListener('click',()=>next());";
  assert.ok(patchEngine(eng).includes('if(!EMBED)next()'));
});

test('lab progress check allows long guides (20 steps), normal quizzes stay at 9 options', async () => {
  const {cleanWebParts} = await import('../lib/lecture/webDeck.ts');
  const o = Array.from({length: 40}, (_, i) => `s${i}`);
  assert.equal(cleanWebParts({'1': {lab: 1, quiz: [{q: 'p', o, a: [], p: true}]}}, 1)['1'].quiz[0].o.length, 40);
  assert.throws(() => cleanWebParts({'1': {quiz: [{q: 'q', o: o.slice(0, 10), a: [0]}]}}, 1));
});
