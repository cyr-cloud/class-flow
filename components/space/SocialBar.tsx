"use client";

// 좋아요 · 댓글 줄 (GAME-210). 사진관 사진과 방명록 글 아래에 같이 쓴다.
// 좋아요는 한 사람 한 번(다시 누르면 취소), 댓글은 100자. 신고 3번이면 저절로 숨김(사진과 같은 규칙).

import { useState } from "react";
import { COMMENT_MAX, TEXT_REASONS, type SocialKind, type VillageComment } from "@/lib/space/guestbook";
import type { PhotoReason } from "@/lib/space/photos";

const when = (iso: string) => new Date(iso).toLocaleString("ko-KR", { timeZone: "Asia/Seoul", month: "numeric", day: "numeric", hour: "numeric", minute: "2-digit" });
async function post<T>(body: object): Promise<T> {
  const r = await fetch("/api/space/social", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) }).catch(() => null);
  const d = await r?.json().catch(() => null);
  if (!r?.ok) throw Error(typeof d?.message === "string" ? d.message : "연결하지 못했어요. 잠시 뒤 다시 해 주세요.");
  return d as T;
}

export default function SocialBar({ kind, id, likes, liked, comments, locked = false, startOpen = false, onChange }: {
  kind: SocialKind; id: number; likes: number; liked: boolean; comments: number;
  /** 숨김 글·사진: 보기만 한다 */ locked?: boolean; /** 댓글을 처음부터 펼친다(사진 크게 보기) */ startOpen?: boolean;
  /** 수가 바뀌면 목록에도 알린다 */ onChange?: (v: { likes: number; liked: boolean; comments: number }) => void;
}) {
  const [like, setLike] = useState({ likes, liked });
  const [count, setCount] = useState(comments);
  const [list, setList] = useState<VillageComment[] | null>(null);
  const [admin, setAdmin] = useState(false);
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [reporting, setReporting] = useState<number | null>(null);
  const apply = (d: { comments: VillageComment[]; admin: boolean }, l = like) => {
    const n = d.comments.filter((c) => c.status === "visible").length;
    setList(d.comments); setAdmin(!!d.admin); setCount(n); onChange?.({ ...l, comments: n });
  };
  const run = async (fn: () => Promise<void>) => { setBusy(true); setError(""); try { await fn(); } catch (e) { setError((e as Error).message); } setBusy(false); };
  const load = () => run(async () => apply(await post({ do: "comments", kind, id })));
  const [asked, setAsked] = useState(false);
  if (startOpen && !asked) { setAsked(true); setOpen(true); void load(); }
  const toggleLike = () => run(async () => { const r = await post<{ liked: boolean; likes: number }>({ do: "like", kind, id }); setLike(r); onChange?.({ ...r, comments: count }); });
  const act = (body: object) => run(async () => { apply(await post({ kind, id, ...body })); setReporting(null); });
  return (
    <div className="text-sm">
      <div className="flex items-center gap-2">
        <button type="button" disabled={busy || locked} aria-pressed={like.liked} onClick={() => void toggleLike()}
          className={`rounded-full border px-3 py-1 text-xs font-bold tabular-nums disabled:opacity-50 ${like.liked ? "border-[#e0392b] bg-[#fdeceb] text-[#b3261e]" : "border-line text-ink-soft hover:bg-cream"}`}>
          <span aria-hidden="true">{like.liked ? "❤️" : "🤍"}</span> 좋아요 {like.likes}
        </button>
        <button type="button" aria-expanded={open} onClick={() => { setOpen(!open); if (!open && !list) void load(); }}
          className="rounded-full border border-line px-3 py-1 text-xs font-bold tabular-nums text-ink-soft hover:bg-cream">💬 댓글 {count}</button>
      </div>
      {open && (
        <div className="mt-2 rounded-2xl bg-cream px-3 py-2.5">
          {!list && !error && <p className="py-2 text-xs text-mute">댓글을 불러오는 중…</p>}
          {list && !list.length && <p className="py-1 text-xs text-mute">아직 댓글이 없어요. 첫 댓글을 남겨 보세요!</p>}
          {list && list.length > 0 && (
            <ul className="grid gap-1.5">
              {list.map((c) => (
                <li key={c.id} className={`rounded-xl bg-paper px-3 py-2 ${c.status === "hidden" ? "opacity-60" : ""}`}>
                  <div className="flex flex-wrap items-baseline justify-between gap-x-2">
                    <p className="min-w-0 text-xs"><b>{c.nickname ?? "탈퇴한 회원"}</b> <span className="text-mute">· {when(c.createdAt)}</span>{c.status === "hidden" && <em className="ml-1.5 rounded-full bg-mocha-tint px-1.5 py-0.5 text-[11px] not-italic text-mocha-deep">숨김{admin ? ` · 신고 ${c.reportCount}` : ""}</em>}</p>
                    <span className="flex shrink-0 gap-2 text-[11px] font-semibold text-mute">
                      {(c.mine || admin) && <button type="button" disabled={busy} onClick={() => { if (confirm("이 댓글을 지울까요?")) void act({ do: "uncomment", comment: c.id }); }} className="hover:text-ink">지우기</button>}
                      {admin && <button type="button" disabled={busy} onClick={() => void act({ do: c.status === "hidden" ? "show" : "hide", comment: c.id })} className="hover:text-ink">{c.status === "hidden" ? "다시 보이기" : "숨기기"}</button>}
                      {!c.mine && c.status === "visible" && (c.reported ? <span>신고했어요</span> : <button type="button" onClick={() => setReporting(reporting === c.id ? null : c.id)} className="text-mocha-deep hover:text-ink">신고</button>)}
                    </span>
                  </div>
                  <p className="mt-0.5 whitespace-pre-wrap break-words leading-6">{c.body}</p>
                  {reporting === c.id && (
                    <div className="mt-1.5 flex flex-wrap gap-1.5">
                      {(Object.keys(TEXT_REASONS) as PhotoReason[]).map((k) => (
                        <button key={k} type="button" disabled={busy} onClick={() => void act({ do: "report", comment: c.id, reason: k })} className="rounded-full bg-gardenia px-2.5 py-1 text-[11px] font-semibold hover:bg-mocha-tint">{TEXT_REASONS[k]}</button>
                      ))}
                    </div>
                  )}
                </li>
              ))}
            </ul>
          )}
          {!locked && (
            <form className="mt-2 flex gap-2" onSubmit={(e) => { e.preventDefault(); const t = draft.trim(); if (t) void run(async () => { apply(await post({ do: "comment", kind, id, body: t })); setDraft(""); }); }}>
              <input value={draft} maxLength={COMMENT_MAX} onChange={(e) => setDraft(e.target.value)} onKeyDown={(e) => e.stopPropagation()} placeholder={`댓글 달기 (${COMMENT_MAX}자)`} aria-label="댓글"
                className="min-w-0 flex-1 rounded-full border border-line-strong bg-paper px-3.5 py-1.5 text-sm" />
              <button type="submit" disabled={busy || !draft.trim()} className="rounded-full bg-ink px-3.5 py-1.5 text-xs font-bold text-white disabled:opacity-40">달기</button>
            </form>
          )}
          {error && <p role="alert" className="mt-1.5 text-xs text-mocha-deep">{error}</p>}
        </div>
      )}
      {!open && error && <p role="alert" className="mt-1 text-xs text-mocha-deep">{error}</p>}
    </div>
  );
}
