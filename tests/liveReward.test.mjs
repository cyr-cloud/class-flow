// CLS-45 실시간 수업 발자국: 정답 공개 뒤 맞힌 퀴즈 · 올린 실습 결과에만 ref를 준다
import { test } from "node:test";
import assert from "node:assert/strict";
import { createHmac } from "node:crypto";
import { rewardRef, signReward } from "../lib/live/reward.ts";

const base = () => ({
  session: { currentSlide: 24, revealAnswer: true },
  deck: { slides: [
    { slideNo: 24, kind: "quiz", items: [{ id: "web-p024-q1", answers: [2] }] },
    { slideNo: 25, kind: "quiz", items: [{ id: "multi", answers: [0, 3] }] },
    { slideNo: 23, kind: "lab", items: [] },
    { slideNo: 22, kind: "normal", items: [] },
  ] },
  responses: [
    { itemId: "web-p024-q1", responderId: "r_me", choiceIndex: 2 },
    { itemId: "web-p024-q1", responderId: "r_wrong", choiceIndex: 1 },
  ],
  posts: [{ slideNo: 23, ownerId: "r_me" }, { slideNo: 22, ownerId: "r_me" }],
});

test("맞힌 퀴즈는 정답 공개 뒤 지금 장에서만", () => {
  const s = base();
  assert.equal(rewardRef(s, "r_me", { kind: "quiz", itemId: "web-p024-q1" }), "q:web-p024-q1");
  assert.equal(rewardRef(s, "r_wrong", { kind: "quiz", itemId: "web-p024-q1" }), null);
  assert.equal(rewardRef(s, "r_none", { kind: "quiz", itemId: "web-p024-q1" }), null);
  assert.equal(rewardRef({ ...s, session: { currentSlide: 24, revealAnswer: false } }, "r_me", { kind: "quiz", itemId: "web-p024-q1" }), null);
  assert.equal(rewardRef({ ...s, session: { currentSlide: 25, revealAnswer: true } }, "r_me", { kind: "quiz", itemId: "web-p024-q1" }), null);
  assert.equal(rewardRef(s, "r_me", { kind: "quiz", itemId: "../x" }), null);
});

test("여러 개 고르는 문항은 정답을 모두, 그것만 골라야", () => {
  const s = { ...base(), session: { currentSlide: 25, revealAnswer: true } };
  s.responses = [
    { itemId: "multi", responderId: "a", choiceIndex: 3, choiceIndices: [3, 0] },
    { itemId: "multi", responderId: "b", choiceIndex: 0, choiceIndices: [0] },
    { itemId: "multi", responderId: "c", choiceIndex: 0, choiceIndices: [0, 1, 3] },
  ];
  assert.equal(rewardRef(s, "a", { kind: "quiz", itemId: "multi" }), "q:multi");
  assert.equal(rewardRef(s, "b", { kind: "quiz", itemId: "multi" }), null);
  assert.equal(rewardRef(s, "c", { kind: "quiz", itemId: "multi" }), null);
});

test("실습은 실습 장에 내가 올린 결과물이 있어야", () => {
  const s = base();
  assert.equal(rewardRef(s, "r_me", { kind: "lab", slideNo: 23 }), "lab:23");
  assert.equal(rewardRef(s, "r_other", { kind: "lab", slideNo: 23 }), null);
  assert.equal(rewardRef(s, "r_me", { kind: "lab", slideNo: 22 }), null);
  assert.equal(rewardRef(s, "r_me", { kind: "lab", slideNo: 1.5 }), null);
});

test("서명은 DB(pgcrypto hmac(글, 비밀값, 'sha256'))와 같은 계산", () => {
  const secret = "x".repeat(40);
  const want = createHmac("sha256", secret).update("uid:abcd1234:q:web-p024-q1").digest("hex");
  assert.equal(signReward(secret, "uid", "abcd1234", "q:web-p024-q1"), want);
});

test("CLS-91: 복습 화면에서 낸 답은 발자국을 주지 않는다", () => {
  const s = base();
  s.responses = [{ itemId: "web-p024-q1", responderId: "r_me", choiceIndex: 2, review: true }];
  assert.equal(rewardRef(s, "r_me", { kind: "quiz", itemId: "web-p024-q1" }), null);
});
