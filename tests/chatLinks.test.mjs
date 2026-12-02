import { test } from 'node:test';
import assert from 'node:assert/strict';
import { safeLink, splitLinks } from '../lib/space/links.ts';

const links = (t, here) => splitLinks(t, here).filter((p) => 'href' in p);

test('대화 링크: http·https만 링크가 된다', () => {
  for (const bad of ['javascript:alert(1)', 'data:text/html,<b>x</b>', 'file:///etc/passwd', 'vbscript:x', 'ftp://a.com', 'http://localhost']) assert.equal(safeLink(bad), null, bad);
  assert.deepEqual(links('javascript:alert(1) 눌러봐'), []);
  assert.deepEqual(links('<a href="https://x.com">'), [{ text: 'https://x.com', href: 'https://x.com/', host: 'x.com', inside: false }]);
});

test('대화 링크: 아이디가 붙은 주소와 흉내 낸 도메인', () => {
  assert.equal(safeLink('https://class.yuniq-coding.shop@evil.com/login'), null);
  assert.equal(safeLink('https://a:b@evil.com'), null);
  // 키릴 문자 а 로 흉내 낸 주소는 xn-- 로 드러난다
  assert.match(safeLink('https://аpple.com').host, /^xn--/);
});

test('대화 링크: 문장부호는 빼고, 우리 사이트는 안쪽으로 본다', () => {
  assert.deepEqual(splitLinks('여기 https://youtu.be/abc?t=3! 봐요', 'class.yuniq-coding.shop'), [
    { text: '여기 ' }, { text: 'https://youtu.be/abc?t=3', href: 'https://youtu.be/abc?t=3', host: 'youtu.be', inside: false }, { text: '! 봐요' },
  ]);
  assert.deepEqual(links('(https://class.yuniq-coding.shop/space)', 'class.yuniq-coding.shop'), [{ text: 'https://class.yuniq-coding.shop/space', href: 'https://class.yuniq-coding.shop/space', host: 'class.yuniq-coding.shop', inside: true }]);
  assert.deepEqual(links('www.naver.com 이랑 https://a.com/x 둘 다'), [
    { text: 'www.naver.com', href: 'https://www.naver.com/', host: 'www.naver.com', inside: false },
    { text: 'https://a.com/x', href: 'https://a.com/x', host: 'a.com', inside: false },
  ]);
  assert.deepEqual(splitLinks('링크 없음'), [{ text: '링크 없음' }]);
});
