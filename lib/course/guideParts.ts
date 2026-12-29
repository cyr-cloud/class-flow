// 차시 실습 안내(guide_md)를 글과 접는 칸으로 나눈다 (CLS-115). HTML을 그대로 그리지 않고 <details><summary> 한 가지만 알아본다.
export type GuidePart = { kind: 'text'; md: string } | { kind: 'fold'; title: string; md: string };

/** 줄 단위로 읽는다. 코드 칸 안의 <details>는 글자로 두고, 닫지 않은 접는 칸은 원문 그대로 보여 준다 */
export function splitGuide(source: string): GuidePart[] {
  const parts: GuidePart[] = [];
  let text: string[] = [], fence = '';
  const flush = () => { const md = text.join('\n').trim(); if (md) parts.push({ kind: 'text', md }); text = []; };
  const lines = source.replace(/\r\n?/g, '\n').split('\n');
  const fenceAfter = (line: string, now: string) => {
    const m = /^\s*(`{3,}|~{3,})(.*)$/.exec(line);
    if (!m) return now;
    if (!now) return m[1];
    return m[1][0] === now[0] && m[1].length >= now.length && !m[2].trim() ? '' : now;
  };
  for (let i = 0; i < lines.length; i++) {
    const title = !fence && lines[i].trim() === '<details>' ? /^<summary>(.+)<\/summary>$/.exec(lines[i + 1]?.trim() ?? '')?.[1].trim() : undefined;
    if (title) {
      let end = i + 2, inner = '';
      for (; end < lines.length; end++) {
        if (!inner && lines[end].trim() === '</details>') break;
        inner = fenceAfter(lines[end], inner);
      }
      if (end < lines.length) {
        flush();
        parts.push({ kind: 'fold', title, md: lines.slice(i + 2, end).join('\n').trim() });
        i = end;
        continue;
      }
    }
    fence = fenceAfter(lines[i], fence);
    text.push(lines[i]);
  }
  flush();
  return parts;
}

/** 제목이 스스로 무엇인지 말하는 글(「실습가이드 0: …」 · 「참고: …」 · 「… Q&A」)에는 「1차시」 같은 번호를 또 붙이지 않는다 */
export const namesItself = (title: string) => /^(실습가이드 \d+|참고: )|Q&A/.test(title);
