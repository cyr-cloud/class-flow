// 빈칸 놀이터 3단계(빈칸 → 한 줄 → 전체) 만들기 도구. build-practice.mjs(파이썬 기초)와 build-practice-steps.mjs(문제은행)가 함께 쓴다.

const KEYWORD_SCORE = {
  def: 9, return: 9, lambda: 9, for: 8, while: 8, elif: 8, break: 8, continue: 8, if: 7, import: 7, else: 5, in: 6, not: 6, and: 6, or: 6, None: 4, True: 3, False: 3,
  append: 8, split: 8, join: 8, enumerate: 8, zip: 8, map: 8, filter: 8, items: 8, sep: 8, end: 8,
  len: 7, range: 7, sum: 7, max: 7, min: 7, sorted: 7, sort: 7, type: 7, round: 7, keys: 7, values: 7, get: 7, count: 7, index: 7,
  upper: 7, lower: 7, replace: 7, strip: 7, format: 7, pop: 7, insert: 7, remove: 7, startswith: 7, endswith: 7, find: 7, extend: 7, update: 7, reverse: 7, title: 6,
  list: 6, int: 6, str: 6, float: 6, abs: 6, dict: 6, set: 6, tuple: 6, bool: 6, isinstance: 6, add: 6,
  print: 3,
};
const OP_SCORE = { '//': 8, '**': 8, '%': 8, '+=': 7, '-=': 7, '*=': 7, '!=': 7, '==': 6, '>=': 6, '<=': 6 };


/** 정답 코드 줄에서 글자(문자열 안)와 주석을 공백으로 가린다. 세 따옴표 안의 줄은 통째로 가린다 */
export function maskLines(code) {
  const lines = code.split('\n');
  let triple = null;
  return lines.map((line) => {
    let out = '';
    let i = 0;
    let quote = null;
    while (i < line.length) {
      const c = line[i];
      if (triple) {
        if (line.startsWith(triple, i)) { out += '   '; i += 3; triple = null; continue; }
        out += ' '; i++; continue;
      }
      if (quote) {
        if (c === '\\') { out += '  '; i += 2; continue; }
        if (c === quote) quote = null;
        out += ' '; i++; continue;
      }
      if (line.startsWith('"""', i) || line.startsWith("'''", i)) { triple = line.slice(i, i + 3); out += '   '; i += 3; continue; }
      if (c === '"' || c === "'") { quote = c; out += ' '; i++; continue; }
      if (c === '#') { out += ' '.repeat(line.length - i); break; }
      out += c; i++;
    }
    return out;
  });
}

export function candidates(code) {
  const masked = maskLines(code);
  const lines = code.split('\n');
  // 코드에서 값을 넣은 변수 이름 — 출력·계산에서 다시 꺼내 쓰는 자리가 빈칸 후보가 된다
  const assigned = new Set(masked.flatMap((m) => [...m.matchAll(/^\s*([A-Za-z_]\w*)\s*=(?!=)/g)].map((x) => x[1])));
  const out = [];
  masked.forEach((m, line) => {
    const forLine = /\bfor\b/.test(m);
    for (const t of m.matchAll(/[A-Za-z_]\w*|\/\/|\*\*|\+=|-=|\*=|!=|==|>=|<=|%|\*/g)) {
      const text = t[0];
      const after = m.slice(t.index + text.length);
      let score = KEYWORD_SCORE[text] ?? OP_SCORE[text] ?? (text === '*' ? 5 : 0);
      if (!score && assigned.has(text) && !/^\s*=(?!=)/.test(after) && !/\.\s*$/.test(m.slice(0, t.index))) score = 5;
      if (!score) continue;
      if (text === 'in' && !forLine) score = 5;
      if ((text === 'sep' || text === 'end') && !/^\s*=/.test(after)) continue;
      // 메서드(.append)·함수 이름(len()·print())은 뒤에 괄호가 와야 의미 있는 자리다
      if (KEYWORD_SCORE[text] && /^[a-z]/.test(text) && !['def', 'return', 'lambda', 'for', 'while', 'elif', 'break', 'continue', 'if', 'import', 'else', 'in', 'not', 'and', 'or', 'sep', 'end'].includes(text)
        && !/^\(/.test(after)) continue;
      out.push({ line, col: t.index, text, score });
    }
    // 인덱스·슬라이싱 [0] [1:5] [::-1] — 괄호 안 숫자 자리만 비운다
    for (const t of m.matchAll(/(?<=[\w\])])\[([^\[\]]+)\]/g)) {
      const inner = lines[line].slice(t.index + 1, t.index + 1 + t[1].length);
      if (!/^\s*-?\d*\s*(:\s*-?\d*\s*){0,2}$/.test(inner) || !/[\d:]/.test(inner)) continue;
      out.push({ line, col: t.index + 1, text: inner, score: inner.includes(':') ? 7 : 6 });
    }
  });
  return out;
}

export function chooseBlanks(code) {
  const lines = code.split('\n');
  const codeLines = lines.filter((l) => l.trim() && !l.trim().startsWith('#')).length;
  const want = codeLines <= 5 ? 2 : codeLines <= 15 ? 3 : 4;
  const all = candidates(code).sort((a, b) => b.score - a.score || a.line - b.line || a.col - b.col);
  const picked = [];
  const usedLines = new Set();
  const usedText = new Set();
  for (const pass of [true, false]) {
    for (const c of all) {
      if (picked.length >= want) break;
      if (usedLines.has(c.line)) continue;
      if (pass && usedText.has(c.text)) continue; // 처음엔 서로 다른 문법으로 고른다
      if (c.score < 5 && picked.length >= 2) continue;
      picked.push(c); usedLines.add(c.line); usedText.add(c.text);
    }
  }
  return picked.sort((a, b) => a.line - b.line || a.col - b.col);
}

export function applyBlanks(code, picked) {
  const lines = code.split('\n');
  picked.forEach((p, i) => {
    const l = lines[p.line];
    lines[p.line] = l.slice(0, p.col) + `[[${i + 1}]]` + l.slice(p.col + p.text.length);
  });
  return lines.join('\n');
}

export function chooseLine(code) {
  const lines = code.split('\n');
  const best = new Map();
  for (const c of candidates(code)) best.set(c.line, Math.max(best.get(c.line) ?? 0, c.score));
  let pick = -1, score = -1;
  for (const [line, s0] of best) {
    const text = lines[line].trim();
    let s = s0;
    if (text.endsWith(':')) s -= 1; // 블록 머리줄보다 몸통 줄이 낫다
    if (text === 'else:' || text === 'break' || text === 'continue') s -= 4;
    if (/^print\(\s*\)$/.test(maskLines(lines[line])[0].trim().replace(/\s+/g, ' ').replace(/\(\s*[\s,]*\)/, '()'))) s -= 3; // 글자만 찍는 줄은 피한다
    if (s > score || (s === score && line < pick)) { pick = line; score = s; }
  }
  if (pick < 0) pick = lines.findIndex((l) => l.trim() && !l.trim().startsWith('#'));
  return pick;
}

export function makeLineCode(code, line) {
  const lines = code.split('\n');
  const indent = lines[line].match(/^\s*/)[0];
  // 바로 위 주석이 있으면 그 할 일을 힌트로 쓴다(GAME-173 「문제가 명확해야지」)
  let hint = '';
  for (let i = line - 1; i >= Math.max(0, line - 3); i--) {
    const t = lines[i].trim();
    if (t.startsWith('#')) { hint = t.replace(/^#+\s*/, ''); break; }
    if (t) break;
  }
  const trailing = lines[line].match(/#\s*(.+)$/);
  if (!hint && trailing && maskLines(lines[line])[0].trim() !== lines[line].trim()) hint = trailing[1];
  lines[line] = `${indent}# ✏️ 빠진 한 줄을 여기에 써 보세요${hint ? ` — ${hint}` : ' (출력 예시와 같아지게)'}`;
  return lines.join('\n');
}

/** 3단계 시작 코드: 정답의 주석(할 일)과 문제에서 주어진 자료 줄만 남긴다 */
export function makeStarter(code, given) {
  const givenLines = new Set(given.flatMap((g) => g.split('\n')).map((l) => l.trimEnd()).filter((l) => l.trim() && !/^\s*print\(/.test(l)));
  const kept = [];
  for (const raw of code.split('\n')) {
    const l = raw.trimEnd();
    if (l.trim().startsWith('#')) kept.push(l.trim()); // 할 일 주석은 들여쓰기 없이
    else if (givenLines.has(l)) kept.push(l);
    else if (!l.trim() && kept.length && kept.at(-1) !== '') kept.push('');
  }
  while (kept.at(-1) === '') kept.pop();
  const head = '# 요구사항과 출력 예시를 보고 코드를 전부 써 보세요';
  return kept.length ? `${head}\n\n${kept.join('\n')}\n` : `${head}\n`;
}

