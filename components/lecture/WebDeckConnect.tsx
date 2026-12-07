"use client";

// 강사 화면에서 움직이는 교안을 자동으로 붙인다 (CLS-44, 화면 없음).
// - 차시에서 「실시간 수업 시작」으로 들어오면 주소의 ?web= 교안을 붙인다.
// - 이미 붙은 교안은 화면을 열 때마다 다시 읽어, 교안 파일을 고친 만큼(장 수·단계 수·참여 장) 바로 맞춘다.
//   같은 교안을 다시 읽을 때는 서버가 학생 응답·현재 장을 그대로 둔다.
// 수업 화면은 웹교안으로 진행하고, PDF는 내려받기용으로만 쓴다.

import { useEffect, useRef } from "react";
import { liveClient } from "@/lib/live/client";
import { lecturePassUrl } from "@/lib/lecture/passUrl";
import { parseWebDeckHtml, webDeckUrl, type WebDeck } from "@/lib/lecture/webDeck";

async function connect(sessionId: string, url: string) {
  const response = await fetch(lecturePassUrl(`${url}index.html`, { code: sessionId }), { cache: "no-store" });
  if (!response.ok) return;
  const parsed = parseWebDeckHtml(await response.text());
  if (!parsed.slides.length) return;
  const steps = parsed.slides.map((s) => s.steps);
  // 같은 교안을 다시 보내도 서버가 응답·현재 장을 그대로 두므로, 참여 장(워드클라우드·설문·퀴즈)이 바뀐 것까지 늘 맞춘다
  await liveClient(sessionId).send({ action: "webDeck", deck: { url, title: parsed.title, steps }, titles: parsed.slides.map((s) => s.title), parts: parsed.parts });
}

export default function WebDeckConnect({ sessionId, webDeck }: { sessionId: string; webDeck: WebDeck | null | undefined }) {
  const seen = useRef("");
  useEffect(() => {
    const url = webDeckUrl(new URLSearchParams(window.location.search).get("web")) ?? webDeck?.url ?? null;
    if (!url || seen.current === url) return;
    seen.current = url;
    void connect(sessionId, url).catch(() => {});
  }, [sessionId, webDeck]);
  return null;
}
