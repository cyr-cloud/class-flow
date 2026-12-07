"use client";

// 강사 화면 「움직이는 교안」 칸 (CLS-44).
// /lectures/<이름>/ 교안을 읽어 장 수·단계 수를 세고, 실시간 수업 슬라이드 자리에 붙인다.
// 차시에서 「실시간 수업 시작」으로 들어오면 주소의 ?web= 로 한 번 자동으로 붙인다.

import { useEffect, useRef, useState } from "react";
import { liveClient } from "@/lib/live/client";
import { parseWebDeckHtml, webDeckUrl, type WebDeck } from "@/lib/lecture/webDeck";

async function connect(sessionId: string, input: string) {
  const url = webDeckUrl(input);
  if (!url) throw new Error("「/lectures/교안이름/」 모양으로 넣어 주세요.");
  const response = await fetch(`${url}index.html`, { cache: "no-store" });
  if (!response.ok) throw new Error(`교안 파일을 찾지 못했어요 (${url}).`);
  const parsed = parseWebDeckHtml(await response.text());
  if (!parsed.slides.length) throw new Error("교안에서 장을 찾지 못했어요. <section class=\"s\"> 로 나눈 교안인지 확인해 주세요.");
  await liveClient(sessionId).send({
    action: "webDeck",
    deck: { url, title: parsed.title, steps: parsed.slides.map((s) => s.steps) },
    titles: parsed.slides.map((s) => s.title),
  });
  return parsed.slides.length;
}

export default function WebDeckConnect({ sessionId, webDeck, hasPdf }: { sessionId: string; webDeck: WebDeck | null | undefined; hasPdf: boolean }) {
  const [input, setInput] = useState(webDeck?.url ?? "/lectures/");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const auto = useRef(false);

  // 차시에서 넘어온 ?web= — 이 탭에서 한 번만 붙인다(해제한 뒤 새로고침해도 다시 붙지 않게)
  useEffect(() => {
    if (auto.current) return;
    auto.current = true;
    const url = webDeckUrl(new URLSearchParams(window.location.search).get("web"));
    if (!url) return;
    const key = `classflow:webdeck-auto:${sessionId}:${url}`;
    if (sessionStorage.getItem(key)) return;
    void connect(sessionId, url)
      .then((pages) => { sessionStorage.setItem(key, "1"); setMessage(`차시 교안을 붙였어요 · ${pages}장`); })
      .catch((error) => setMessage(error instanceof Error ? error.message : "교안을 붙이지 못했어요."));
  }, [sessionId]);

  const run = async (job: () => Promise<string>) => {
    setBusy(true);
    try { setMessage(await job()); }
    catch (error) { setMessage(error instanceof Error ? error.message : "교안을 붙이지 못했어요."); }
    finally { setBusy(false); }
  };

  return (
    <details className="mt-4 rounded-xl border border-line bg-paper p-4" open={!webDeck && !hasPdf ? true : undefined}>
      <summary className="cursor-pointer text-sm font-medium">
        🎞 움직이는 교안 {webDeck ? <span className="ml-1 text-mocha">· {webDeck.title} · {webDeck.steps.length}장 연결됨</span> : <span className="ml-1 text-mute">· HTML 웹교안을 슬라이드 자리에</span>}
      </summary>
      <p className="mt-3 text-xs leading-relaxed text-mute">
        웹교안 장이 슬라이드 자리에 뜨고 학생 화면도 같은 장을 봐요. → 를 누르면 장 안의 「클릭하면 하나씩」을 먼저 넘기고, 다 보이면 다음 장으로 가요.
        {hasPdf ? " 웹교안보다 뒤의 장은 올린 PDF로 보여요." : " PDF 없이 웹교안만으로 수업할 수 있어요."}
      </p>
      <form
        className="mt-3 flex flex-wrap items-center gap-2"
        onSubmit={(e) => { e.preventDefault(); void run(async () => `연결했어요 · ${await connect(sessionId, input)}장`); }}
      >
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="/lectures/교안이름/"
          aria-label="움직이는 교안 주소"
          className="min-w-0 flex-1 rounded-full border border-line-strong bg-cream px-4 py-2 font-mono text-sm"
        />
        <button disabled={busy} className="rounded-full bg-ink px-4 py-2 text-sm font-medium text-white disabled:opacity-40">
          {webDeck ? "다시 읽기" : "연결"}
        </button>
        {webDeck && (
          <button
            type="button"
            disabled={busy}
            onClick={() => void run(async () => { await liveClient(sessionId).send({ action: "webDeck", deck: null }); return "연결을 끊었어요."; })}
            className="rounded-full border border-line-strong px-4 py-2 text-sm text-ink-soft disabled:opacity-40"
          >
            연결 끊기
          </button>
        )}
      </form>
      {message && <p role="status" className="mt-2 text-sm text-mocha">{message}</p>}
    </details>
  );
}
