import test from "node:test";
import assert from "node:assert/strict";
import { chatChoice } from "../lib/lecture/chatQuiz.ts";

const item = { question: "[채팅] dots와 Duet은 어디서 만든 걸까요?", options: ["dots는 ChatGPT, Duet은 Claude", "그 밖의 답"] };
const at = (t) => chatChoice(item, t);

test("맞힌 답은 여러 표기로 적어도 첫 보기로 들어간다", () => {
  for (const t of ["챗GPT, 클로드", "gpt 클로드", "지피티 / 클로드요!", "dots는 오픈AI, duet은 앤트로픽", "Duet은 클로드 dots는 gpt", "ChatGPT dots, Claude Duet", "openai anthropic", "챗지피티랑 클로드"]) assert.equal(at(t), 0, t);
});
test("틀리거나 하나만 적은 답은 마지막 보기로 들어간다", () => {
  for (const t of ["클로드, 챗GPT", "구글", "dots는 구글 duet은 클로드", "클로드", "gpt", "dots는 클로드, duet은 gpt"]) assert.equal(at(t), 1, t);
});
test("답이 아닌 채팅과 다른 퀴즈는 건드리지 않는다", () => {
  for (const t of ["안녕하세요", "소리 잘 들려요", "모르겠어요", "dots 처음 들어요"]) assert.equal(at(t), null, t);
  assert.equal(chatChoice({ ...item, question: "dots는?" }, "gpt 클로드"), null);
  assert.equal(chatChoice(undefined, "gpt"), null);
});

const last = (...texts) => chatChoice(item, texts.at(-1), texts.slice(0, -1));
test("하나씩 나눠 적어도 순서가 맞으면 맞힌 답이다", () => {
  for (const t of [["챗GPT", "클로드"], ["ChatGPT", "Claude"], ["gpt", "gpt요", "claude"], ["dots는 gpt", "duet은 클로드"], ["duet은 클로드", "dots는 gpt"],
    ["dots gpt", "클로드"], ["구글", "gpt", "클로드"], ["클로드, gpt", "gpt, 클로드"]]) assert.equal(last(...t), 0, t.join(" / "));
});
test("하나만 적었거나 순서가 바뀌면 그 밖의 답이다", () => {
  for (const t of [["gpt"], ["클로드", "gpt"], ["gpt", "구글"], ["gpt 클로드", "클로드, gpt"]]) assert.equal(last(...t), 1, t.join(" / "));
});
test("맞힌 뒤에 한 회사만 말한 글로는 답이 바뀌지 않는다", () => {
  assert.equal(last("gpt", "클로드", "gpt 저도 써요"), 0);
  assert.equal(last("gpt 클로드", "안녕하세요"), null);
});
