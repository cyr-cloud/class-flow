"use client";

// 강사 화면에서 움직이는 교안을 자동으로 붙인다 (CLS-44, 화면 없음).
// - 차시에서 「실시간 수업 시작」으로 들어오면 주소의 ?web= 교안을 붙인다.
// - 이미 붙은 교안은 화면을 열 때마다 다시 읽어, 교안 파일을 고친 만큼(장 수·단계 수) 바로 맞춘다.
//   같은 교안을 다시 읽을 때는 서버가 학생 응답·현재 장을 그대로 둔다.
// 수업 화면은 웹교안으로 진행하고, PDF는 내려받기용으로만 쓴다.

import { useEffect, useRef } from "react";
import { liveClient } from "@/lib/live/client";
import { parseWebDeckHtml, webDeckUrl, type WebDeck } from "@/lib/lecture/webDeck";

async function connect(sessionId: string, url: string, current: WebDeck | null | undefined) {
  const response = await fetch(`${url}index.html`, { cache: "no-store" });
  if (!response.ok) return;
  const parsed = parseWebDeckHtml(await response.text());
  if (!parsed.slides.length) return;
  const steps = parsed.slides.map((s) => s.steps);
  // 바뀐 게 없으면 보내지 않는다
  if (current?.url === url && current.title === parsed.title && current.steps.join() === steps.join()) return;
  await liveClient(sessionId).send({ action: "webDeck", deck: { url, title: parsed.title, steps }, titles: parsed.slides.map((s) => s.title) });
}

export default function WebDeckConnect({ sessionId, webDeck }: { sessionId: string; webDeck: WebDeck | null | undefined }) {
  const seen = useRef("");
  useEffect(() => {
    const url = webDeckUrl(new URLSearchParams(window.location.search).get("web")) ?? webDeck?.url ?? null;
    if (!url || seen.current === url) return;
    seen.current = url;
    void connect(sessionId, url, webDeck).catch(() => {});
  }, [sessionId, webDeck]);
  return null;
}
