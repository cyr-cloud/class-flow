// 배움 오솔길 과목 공용 문제 틀(PRAC-46). 새 과목은 이 틀로 처음부터 여러 형식을 섞어 쓴다.
//   const { pick, fill, order, pair, group, ox, spot, steps } = kit('dd', 'doc-data');
// prefix = 문제 키 앞말(과목마다 다르게, 한 번 정하면 바꾸지 않는다 — 문제 id가 바뀐다) · subject = <과목>.img.json 이름
import { readFileSync, existsSync } from 'node:fs';

const F = '```';
export function kit(prefix, subject) {
const IMG_JSON = new URL(`./${subject}.img.json`, import.meta.url);
const IMG = existsSync(IMG_JSON) ? JSON.parse(readFileSync(IMG_JSON, 'utf8')) : {};
const img = (k, alt) => ({ file: IMG[k] ?? `missing-${k}.webp`, alt });


const HOW = {
  pick: '보기 중 **하나**를 눌러 고른 뒤 「채점하기」를 누르세요. 틀리면 왜 아닌지 알려 드려요.',
  order: '카드를 **끌어서** 옮기거나 카드 오른쪽 **▲ ▼ 버튼**을 눌러 순서를 맞춘 뒤 「채점하기」를 누르세요.',
  group: '카드마다 들어갈 **칸 이름**을 누른 뒤 「채점하기」를 누르세요.',
  ox: '문장마다 **O**나 **X**를 누른 뒤 「채점하기」를 누르세요.',
  spot: '문제에서 묻는 **줄**을 눌러 고른 뒤 「채점하기」를 누르세요.',
};
const DIALOG = /^[가-힣 ]{1,8}: "/;
const story = (ls) => ls.map((l) => (DIALOG.test(l) ? l : `> ${l}`)).join('\n\n');
const text = (b, q, how) => [
  story(b.story),
  `**이 문제에서 배우는 것** — ${b.learn}`,
  `**알아 둘 말**\n${b.notes.map((n) => `- ${n}`).join('\n')}`,
  ...(b.ex ? [`**예시**\n${F}\n${b.ex}\n${F}`] : []),
  `**문제** — ${q}`,
  `**푸는 방법** — ${how}`,
].join('\n\n');
const base = (key, unit, level, title, b) => ({ key: `${prefix}-${key}`, image: img(key, b.scene), unit, level, title });
const lines = (xs) => xs.map((x) => `- ${x}`).join('\n');

/** 고르기: opts = [보기, 왜 아닌지]. 정답은 두 번째 칸이 없는 보기 하나 */
const pick = (key, unit, level, title, b, q, opts, answer) => {
  const at = opts.findIndex((o) => o.length === 1);
  return { ...base(key, unit, level, title, b), kind: 'pick', problem: text(b, q, HOW.pick), options: opts.map((o) => o[0]), correct: [at], why: opts.map((o) => o[1] ?? null),
    answer: `정답: **${'①②③④⑤'[at]} ${opts[at][0]}**\n\n${lines(answer)}` };
};
/** 쓰기: 빈칸 하나 */
const fill = (key, unit, level, title, b, q, sentence, accept, label, hint, answer) => ({ ...base(key, unit, level, title, b), kind: 'fill',
  problem: text(b, q, `빈칸 **①** 하나만 채우고 「채점하기」를 누르세요. ①에 넣을 것: ${label}. 띄어쓰기와 대소문자는 달라도 괜찮아요.`),
  fill: sentence, blanks: [accept], label: [label], blankHint: [hint], answer: `정답: **${accept[0]}**\n\n${lines(answer)}` });
const order = (key, unit, level, title, b, q, cards, hint, answer) => ({ ...base(key, unit, level, title, b), kind: 'order', problem: text(b, q, HOW.order), cards, hint,
  answer: `정답: **${cards.join(' → ')}**\n\n${lines(answer)}` });
const pair = (key, unit, level, title, b, q, pairs, hint, answer) => ({ ...base(key, unit, level, title, b), kind: 'match', mode: 'pair', problem: text(b, q, `왼쪽 항목마다 알맞은 **${'ㄱㄴㄷㄹㅁ'.slice(0, pairs.length).split('').join(', ')}** 가운데 하나를 누른 뒤 「채점하기」를 누르세요.`),
  left: pairs.map((p) => p[0]), right: pairs.map((p) => p[1]), pairs: pairs.map((_, i) => i), hint, answer: `정답: **${pairs.map((p) => `${p[0]}: ${p[1]}`).join(' / ')}**\n\n${lines(answer)}` });
const group = (key, unit, level, title, b, q, bins, cards, hint, answer) => ({ ...base(key, unit, level, title, b), kind: 'match', mode: 'group', problem: text(b, q, HOW.group),
  left: cards.map((c) => c[0]), right: bins, pairs: cards.map((c) => c[1]), hint, answer: `정답: **${bins.map((n, i) => `${n}: ${cards.filter((c) => c[1] === i).map((c) => c[0]).join(', ')}`).join(' / ')}**\n\n${lines(answer)}` });
const ox = (key, unit, level, title, b, q, cards, hint, answer) => ({ ...base(key, unit, level, title, b), kind: 'match', mode: 'ox', problem: text(b, q, HOW.ox),
  left: cards.map((c) => c[0]), right: ['O', 'X'], pairs: cards.map((c) => (c[1] ? 0 : 1)), hint, answer: `정답: **${cards.map((c) => (c[1] ? 'O' : 'X')).join(', ')}**\n\n${lines(answer)}` });
const spot = (key, unit, level, title, b, q, ls, correct, hint, answer) => ({ ...base(key, unit, level, title, b), kind: 'spot', problem: text(b, q, HOW.spot), lines: ls, correct, hint,
  answer: `정답: **${correct.map((c) => `${c + 1}번째 줄`).join(', ')}**\n\n${lines(answer)}` });

const STEPS = `**단계별로 할 일**
1. **빈칸 채우기** — 코드 안의 번호 칸을 채워요. 칸 **바로 위 주석**에 무엇을 넣을지 적혀 있어요.
2. **한 줄 쓰기** — 「▶ 여기에 한 줄」이라고 적힌 자리에 코드 한 줄을 직접 써요. 나머지 코드는 그대로 있어요.
3. **전부 쓰기** — 「▶ 할 일」 주석을 보고 빈 곳의 코드를 직접 써요. 출력이 「출력 예시」와 같으면 통과예요.`;
const steps = (key, unit, level, title, b, question, code) => ({ ...base(key, unit, level, title, b), kind: 'steps', question,
  problem: [story(b.story), `**이 문제에서 배우는 것** — ${b.learn}`, `**알아 둘 말**\n${b.notes.map((n) => `- ${n}`).join('\n')}`, `**예시 (먼저 읽어 보세요)**\n${F}\n${b.ex}\n${F}`,
    `**주어진 변수**\n${b.given.map((n) => `- ${n}`).join('\n')}`, STEPS, `**막힐 때** — ${b.help}`].join('\n\n'), code });
return { pick, fill, order, pair, group, ox, spot, steps };
}
