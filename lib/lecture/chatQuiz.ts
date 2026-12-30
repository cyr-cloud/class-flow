// 채팅으로 답하는 퀴즈 (CLS-128, 2026-12-30 사용자 「채팅으로만 받게해, 한곳에서만 받아 헷갈리잖아」).
// 문항 글이 「[채팅]」으로 시작하면 화면에 보기를 두지 않고, 학생이 수업 채팅에 적은 글을 보기와 비교해 응답으로 넣는다.
// 보기는 「dots는 ChatGPT, Duet은 Claude」처럼 두 이름의 짝을 적고, 마지막 보기는 어디에도 안 맞는 답이 들어가는 자리다.
// 정답이 무엇인지는 여기서 모른다(서버가 공개 전에는 내려주지 않는다). 고른 보기 번호만 정한다.

export const CHAT_QUIZ_MARK = "[채팅]";

const COMPANIES: [string, RegExp][] = [
  ["gpt", /chat\s*gpt|gpt|챗\s*지피티|쳇\s*지피티|챗\s*gpt|지피티|open\s*ai|오픈\s*ai|오픈\s*에이아이/gi],
  ["claude", /claude|클로드|anthropic|[앤엔]트로픽|[앤엔]쓰로픽/gi],
  ["google", /google|구글|gemini|제미나이|제미니/gi],
  ["meta", /meta|메타/gi],
];
const PRODUCTS: [string, RegExp][] = [
  ["dots", /dots?|닷츠|닷|도트/gi],
  ["duet", /duet|듀엣|듀엣트/gi],
];

const find = (text: string, words: [string, RegExp][]) => words
  .flatMap(([name, re]) => [...text.matchAll(re)].map((m) => ({ name, at: m.index })))
  .sort((a, b) => a.at - b.at);

type Pair = { dots?: string; duet?: string };
const same = (a: Pair, b: Pair) => a.dots === b.dots && a.duet === b.duet;

/**
 * 글 하나를 읽어 지금까지의 짝에 더한다. 회사를 하나도 안 적었으면 null.
 * 「챗GPT」, 「클로드」처럼 하나씩 나눠 보내도 보낸 순서대로 dots, Duet 자리에 넣는다.
 * single = 회사 하나만 적은 글(제품 이름도 없음)
 */
function addText(before: Pair, text: string): { pair: Pair; single: boolean } | null {
  const companies = find(text, COMPANIES).filter((c, i, all) => i === 0 || all[i - 1].name !== c.name).map((c) => c.name);
  if (!companies.length) return null;
  const products = find(text, PRODUCTS).filter((p, i, all) => all.findIndex((x) => x.name === p.name) === i);
  if (products.length) {
    // 「dots는 GPT, Duet은 클로드」도 「GPT dots, 클로드 Duet」도 적은 순서대로 짝이 맞는다
    const pair = { ...before };
    products.forEach((p, i) => { if (companies[i]) pair[p.name as keyof Pair] = companies[i]; });
    return { pair, single: false };
  }
  // 이름 없이 회사만 적으면 화면에 나온 순서(dots, Duet)로 본다
  if (companies.length > 1) return { pair: { dots: companies[0], duet: companies[1] }, single: false };
  const c = companies[0];
  if (!before.dots) return { pair: { ...before, dots: c }, single: true };
  if (!before.duet) return { pair: c === before.dots ? before : { ...before, duet: c }, single: true };
  // 이미 둘 다 적었으면 마지막에 적은 둘로 본다
  return { pair: c === before.duet ? before : { dots: before.duet, duet: c }, single: true };
}

/** 채팅 글이 답이면 보기 번호, 답이 아니면(회사 이름이 없으면) null. before = 같은 문항에서 이 학생이 먼저 보낸 글 */
export function chatChoice(item: { question: string; options: string[] } | null | undefined, text: string, before: string[] = []): number | null {
  if (!item?.question.startsWith(CHAT_QUIZ_MARK) || item.options.length < 2 || !addText({}, text)) return null;
  const options = item.options.map((o) => addText({}, o)?.pair ?? {});
  let pair: Pair = {}, choice = item.options.length - 1;
  for (const t of [...before, text]) {
    const next = addText(pair, t);
    if (!next) continue;
    const at = options.findIndex((o) => same(o, next.pair));
    // 이미 보기에 맞게 적은 뒤 「클로드 저도 써요」처럼 한 회사만 말한 글로는 답을 바꾸지 않는다
    if (at < 0 && next.single && choice < item.options.length - 1) continue;
    pair = next.pair;
    choice = at >= 0 ? at : item.options.length - 1;
  }
  return choice;
}
