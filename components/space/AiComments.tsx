"use client";

// AI 갤러리 작품 댓글 (GAL-14, 2026-12-31 사용자 「여기 댓글도 달수있게 해주고」). 작품을 크게 열면 그림 아래에서 바로 읽고 쓴다.
import { useEffect, useState } from "react";
import { COMMENT_MAX, TEXT_REASONS } from "@/lib/space/guestbook";
import type { PhotoReason } from "@/lib/space/photos";
import type { AiComment } from "@/lib/space/aiGallery";

const when = (iso: string) => new Date(iso).toLocaleString("ko-KR", { timeZone: "Asia/Seoul", month: "numeric", day: "numeric", hour: "numeric", minute: "2-digit" });
async function ask(body: object): Promise<{ comments?: AiComment[]; message?: string }> {
  const r = await fetch("/api/space/aigallery", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) }).catch(() => null);
  const d = await r?.json().catch(() => null);
  return r?.ok && Array.isArray(d?.comments) ? { comments: d.comments } : { message: typeof d?.message === "string" ? d.message : "연결하지 못했어요. 잠시 뒤 다시 해 주세요." };
}

export default function AiComments({ id, admin, locked, onCount }: { id: number; admin: boolean; /** 숨긴 작품은 보기만 */ locked: boolean; onCount: (n: number) => void }) {
  const [list, setList] = useState<AiComment[] | null>(null);
  const [draft, setDraft] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [reporting, setReporting] = useState<string | null>(null);
  const [told, setTold] = useState<string[]>([]);
  useEffect(() => {
    let live = true;
    void ask({ do: "comments", id }).then((d) => { if (!live) return; if (d.comments) setList(d.comments); else setError(d.message ?? ""); });
    return () => { live = false; };
  }, [id]);
  const run = async (body: object) => {
    setBusy(true); setError("");
    const d = await ask({ id, ...body });
    setBusy(false);
    if (!d.comments) { setError(d.message ?? ""); return false; }
    setList(d.comments); onCount(d.comments.filter((c) => !c.hidden).length); setReporting(null);
    return true;
  };
  return (
    <section aria-label="댓글" className="space-y-2">
      <p className="text-xs font-bold text-ink">💬 댓글 {list ? list.filter((c) => !c.hidden).length : ""}</p>
      {!list && !error && <p className="text-xs text-mute">댓글을 불러오는 중…</p>}
      {list?.length === 0 && <p className="text-xs text-mute">아직 댓글이 없어요. 첫 댓글을 남겨 보세요!</p>}
      {!!list?.length && (
        <ul className="grid max-h-44 gap-1.5 overflow-y-auto">
          {list.map((c) => (
            <li key={c.id} className={`rounded-xl bg-paper px-3 py-2 ${c.hidden ? "opacity-60" : ""}`}>
              <div className="flex flex-wrap items-baseline justify-between gap-x-2">
                <p className="min-w-0 text-xs"><b>{c.author}</b> <span className="text-mute">{when(c.at)}</span>{c.hidden && <span className="ml-1.5 text-mocha-deep">숨김</span>}</p>
                <span className="flex shrink-0 gap-2 text-[11px] font-semibold text-mute">
                  {(c.mine || admin) && <button type="button" disabled={busy} onClick={() => { if (confirm("이 댓글을 지울까요?")) void run({ do: "uncomment", comment: c.id }); }} className="hover:text-ink">지우기</button>}
                  {!c.mine && !c.hidden && (c.reported || told.includes(c.id) ? <span>신고했어요</span> : <button type="button" onClick={() => setReporting(reporting === c.id ? null : c.id)} className="text-mocha-deep hover:text-ink">신고</button>)}
                </span>
              </div>
              <p className="mt-0.5 whitespace-pre-wrap break-words text-sm leading-6">{c.body}</p>
              {reporting === c.id && (
                <div className="mt-1.5 flex flex-wrap gap-1.5">
                  {(Object.keys(TEXT_REASONS) as PhotoReason[]).map((k) => (
                    <button key={k} type="button" disabled={busy} onClick={async () => { if (await run({ do: "reportcomment", comment: c.id, reason: k })) setTold((t) => [...t, c.id]); }} className="rounded-full bg-gardenia px-2.5 py-1 text-[11px] font-semibold hover:bg-mocha-tint">{TEXT_REASONS[k]}</button>
                  ))}
                </div>
              )}
            </li>
          ))}
        </ul>
      )}
      {!locked && list && (
        <form className="flex gap-2" onSubmit={async (e) => { e.preventDefault(); const t = draft.trim(); if (t && (await run({ do: "comment", body: t }))) setDraft(""); }}>
          <input value={draft} maxLength={COMMENT_MAX} onChange={(e) => setDraft(e.target.value)} onKeyDown={(e) => { if (e.key !== "Escape") e.stopPropagation(); }} placeholder={`댓글 달기 (${COMMENT_MAX}자)`} aria-label="댓글"
            className="min-w-0 flex-1 rounded-full border border-line-strong bg-paper px-3.5 py-1.5 text-sm" />
          <button type="submit" disabled={busy || !draft.trim()} className="rounded-full bg-ink px-3.5 py-1.5 text-xs font-bold text-white disabled:opacity-40">달기</button>
        </form>
      )}
      {error && <p role="alert" className="text-xs text-mocha-deep">{error}</p>}
    </section>
  );
}
