"use client";

// 마을 게시판 「✍️ 방명록」 탭 (GAME-210). 누구나 한 줄(100자) 남기고, 서로 좋아요·댓글을 단다.
// 쓴 사람·관리자는 지우고, 남의 글은 신고(3번이면 숨김)할 수 있다. 발자국 보상은 없다.

import { useEffect, useState } from "react";
import { GUEST_DAILY, GUEST_MAX, TEXT_REASONS, type GuestEntry } from "@/lib/space/guestbook";
import type { PhotoReason } from "@/lib/space/photos";
import SocialBar from "./SocialBar";

const when = (iso: string) => new Date(iso).toLocaleString("ko-KR", { timeZone: "Asia/Seoul", month: "numeric", day: "numeric", hour: "numeric", minute: "2-digit" });
type Data = { entries: GuestEntry[]; admin: boolean };
async function post(body: object): Promise<Data> {
  const r = await fetch("/api/space/guestbook", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) }).catch(() => null);
  const d = await r?.json().catch(() => null);
  if (!r?.ok) throw Error(typeof d?.message === "string" ? d.message : "연결하지 못했어요. 잠시 뒤 다시 해 주세요.");
  return d as Data;
}

export default function GuestbookPanel() {
  const [data, setData] = useState<Data | null>(null);
  const [draft, setDraft] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [reporting, setReporting] = useState<number | null>(null);
  useEffect(() => { let on = true; post({}).then((d) => { if (on) setData(d); }).catch((e: Error) => { if (on) setError(e.message); }); return () => { on = false; }; }, []);
  const act = async (body: object) => {
    setBusy(true); setError("");
    try { setData(await post(body)); setReporting(null); return true; } catch (e) { setError((e as Error).message); return false; } finally { setBusy(false); }
  };
  const admin = !!data?.admin;
  return (
    <section role="tabpanel" aria-label="방명록" className="px-6 py-5">
      <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); const t = draft.trim(); if (t) void act({ do: "add", body: t }).then((ok) => { if (ok) setDraft(""); }); }}>
        <input value={draft} maxLength={GUEST_MAX} onChange={(e) => setDraft(e.target.value)} onKeyDown={(e) => e.stopPropagation()} placeholder={`마을에 한 줄 남기기 (${GUEST_MAX}자)`} aria-label="방명록 글"
          className="min-w-0 flex-1 rounded-full border border-line-strong bg-paper px-4 py-2 text-sm" />
        <button type="submit" disabled={busy || !draft.trim()} className="rounded-full bg-ink px-4 py-2 text-sm font-bold text-white disabled:opacity-40">남기기</button>
      </form>
      <p className="mt-1.5 text-xs text-mute">하루 {GUEST_DAILY}개까지 남길 수 있어요. 이름·연락처 같은 개인정보나 남을 불편하게 하는 글은 쓰지 말아 주세요. 신고가 쌓이면 글이 숨겨져요.</p>
      {error && <p role="alert" className="mt-2 text-sm text-mocha-deep">{error}</p>}
      {!data && !error && <p className="py-8 text-center text-sm text-mute">방명록을 펼치는 중…</p>}
      {data && !data.entries.length && <p className="mt-4 rounded-2xl bg-cream px-5 py-8 text-center text-sm text-ink-soft">아직 아무도 남기지 않았어요. 첫 줄의 주인공이 되어 보세요!</p>}
      {data && data.entries.length > 0 && (
        <ul className="mt-4 grid gap-2.5">
          {data.entries.map((g) => (
            <li key={g.id} className={`rounded-2xl border border-line px-4 py-3 ${g.status === "hidden" ? "bg-gardenia/60" : "bg-paper"}`}>
              <div className="flex flex-wrap items-baseline justify-between gap-x-2">
                <p className="min-w-0 text-sm"><b>{g.nickname ?? "탈퇴한 회원"}</b> <span className="text-xs text-mute">· {when(g.createdAt)}</span>{g.status === "hidden" && <em className="ml-2 rounded-full bg-mocha-tint px-2 py-0.5 text-xs not-italic text-mocha-deep">숨김{admin ? ` · 신고 ${g.reportCount}` : ""}</em>}</p>
                <span className="flex shrink-0 gap-2.5 text-xs font-semibold text-mute">
                  {(g.mine || admin) && <button type="button" disabled={busy} onClick={() => { if (confirm("이 글을 지울까요? 달린 댓글도 함께 지워져요.")) void act({ do: "delete", id: g.id }); }} className="rounded-full bg-[#e5342a] px-2 py-0.5 font-bold text-paper hover:bg-[#c92a21]">지우기</button>}
                  {admin && <button type="button" disabled={busy} onClick={() => void act({ do: g.status === "hidden" ? "show" : "hide", id: g.id })} className="hover:text-ink">{g.status === "hidden" ? "다시 보이기" : "숨기기"}</button>}
                  {!g.mine && g.status === "visible" && (g.reported ? <span>신고했어요</span> : <button type="button" onClick={() => setReporting(reporting === g.id ? null : g.id)} className="text-mocha-deep hover:text-ink">신고</button>)}
                </span>
              </div>
              <p className="mt-1 whitespace-pre-wrap break-words text-[15px] leading-7">{g.body}</p>
              {reporting === g.id && (
                <div className="mt-1.5 flex flex-wrap gap-1.5">
                  {(Object.keys(TEXT_REASONS) as PhotoReason[]).map((k) => (
                    <button key={k} type="button" disabled={busy} onClick={() => void act({ do: "report", id: g.id, reason: k })} className="rounded-full bg-gardenia px-3 py-1 text-xs font-semibold hover:bg-mocha-tint">{TEXT_REASONS[k]}</button>
                  ))}
                </div>
              )}
              <div className="mt-2"><SocialBar key={`${g.id}-${g.status}`} kind="guest" id={g.id} likes={g.likes} liked={g.liked} comments={g.comments} locked={g.status === "hidden"} /></div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
