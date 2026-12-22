import {test} from 'node:test';
import assert from 'node:assert/strict';
import {parseHtmlFile, parsePostInput, htmlPreviewPath, HTML_MAX_BYTES} from '../lib/gallery/model.ts';

const uid = '22222222-2222-4222-8222-222222222222';
const page = '<!DOCTYPE html><html lang="ko"><head><title>자기소개</title></head><body>안녕</body></html>';

test('parseHtmlFile accepts one .html file and keeps it as text', () => {
  const r = parseHtmlFile('최대한.html', page);
  assert.equal(r.ok, true);
  assert.equal(r.ok && r.value.name, '최대한.html');
  assert.equal(parseHtmlFile('share.HTM', page).ok, true);
});

test('parseHtmlFile rejects other files, path tricks, empty and oversized content', () => {
  assert.equal(parseHtmlFile('deck.pdf', page).ok, false);
  assert.equal(parseHtmlFile('notes.txt', 'hello').ok, false);
  assert.equal(parseHtmlFile('a.html', '').ok, false);
  assert.equal(parseHtmlFile('a.html', 'just text without tags').ok, false);
  assert.equal(parseHtmlFile('a.html', 'x\u0000<p>').ok, false);
  assert.equal(parseHtmlFile('a.html', '<p>' + 'a'.repeat(HTML_MAX_BYTES)).ok, false);
  const r = parseHtmlFile('../../etc/x.html', page);
  assert.equal(r.ok && r.value.name, '....etcx.html');
});

test('a post with only an HTML file needs no description', () => {
  assert.equal(parsePostInput({title: '자기소개', body: '', images: [], links: []}, uid).ok, false);
  assert.equal(parsePostInput({title: '자기소개', body: '', images: [], links: []}, uid, {hasHtml: true}).ok, true);
});

test('htmlPreviewPath keeps course, lesson and key in the query', () => {
  const id = '11111111-1111-4111-8111-111111111111';
  assert.equal(htmlPreviewPath('sesac-ax-planner-2', null, 3, id), `/preview-html/${id}?c=sesac-ax-planner-2&l=3`);
  assert.equal(htmlPreviewPath('s', 'abcdefghijklmnop', 1, id), `/preview-html/${id}?c=s&l=1&key=abcdefghijklmnop`);
});
