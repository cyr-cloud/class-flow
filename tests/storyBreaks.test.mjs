import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

// PRAC-32: 이야기 칸은 서술·대사 줄마다 문단(빈 줄)으로 나뉘고, 대사는 서술과 같은 줄에 붙지 않는다
const items = JSON.parse(readFileSync(new URL('../content/practice/course.json', import.meta.url), 'utf8')).items;
const prose = (l) => l.trim() && !/^\s*(\||```)/.test(l);

test('이야기 칸에 홑 줄바꿈으로 붙은 서술·대사가 없다(코드 칸·표 밖)', () => {
  for (const it of items) {
    let fence = false;
    const ls = it.sections.story.split('\n');
    ls.forEach((l, i) => {
      if (/^```/.test(l)) { fence = !fence; return; }
      if (!fence && i > 0 && prose(l) && prose(ls[i - 1]) && !/^```/.test(ls[i - 1])) assert.fail(`${it.title}: 「${l.slice(0, 20)}」가 앞줄과 한 문단`);
    });
  }
});
test('대사는 새 줄에서 시작하고 말하는 사람 이름이 굵다', () => {
  for (const it of items) {
    let fence = false;
    for (const l of it.sections.story.split('\n')) {
      if (/^```/.test(l)) { fence = !fence; continue; }
      if (fence || /^\s*\|/.test(l)) continue;
      assert.ok(!/^[가-힣A-Za-z][가-힣A-Za-z ]{0,7}: ["“]/.test(l), `${it.title}: 이름이 굵지 않은 대사 ${l.slice(0, 20)}`);
      assert.ok(!/^(?!\*\*)[^"“]*[.!?요다]\s+["“]/.test(l), `${it.title}: 서술 뒤에 붙은 대사 ${l.slice(0, 30)}`);
    }
  }
});
