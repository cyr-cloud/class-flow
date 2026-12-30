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

/** 글에서 「dots의 회사/Duet의 회사」를 읽는다. 회사를 하나도 안 적었으면 null */
function pairOf(text: string): string | null {
  const companies = find(text, COMPANIES).filter((c, i, all) => i === 0 || all[i - 1].name !== c.name);
  if (!companies.length) return null;
  const products = find(text, PRODUCTS).filter((p, i, all) => all.findIndex((x) => x.name === p.name) === i);
  const got: Record<string, string> = {};
  if (products.length) {
    // 「dots는 GPT, Duet은 클로드」도 「GPT dots, 클로드 Duet」도 적은 순서대로 짝이 맞는다
    products.forEach((p, i) => { if (companies[i]) got[p.name] = companies[i].name; });
  } else {
    // 이름 없이 회사만 적으면 화면에 나온 순서(dots, Duet)로 본다
    got.dots = companies[0].name;
    if (companies[1]) got.duet = companies[1].name;
  }
  return `${got.dots ?? "?"}/${got.duet ?? "?"}`;
}

/** 채팅 글이 답이면 보기 번호, 답이 아니면(회사 이름이 없으면) null */
export function chatChoice(item: { question: string; options: string[] } | null | undefined, text: string): number | null {
  if (!item?.question.startsWith(CHAT_QUIZ_MARK) || item.options.length < 2) return null;
  const mine = pairOf(text);
  if (!mine) return null;
  const at = item.options.findIndex((o) => pairOf(o) === mine);
  return at >= 0 ? at : item.options.length - 1;
}
