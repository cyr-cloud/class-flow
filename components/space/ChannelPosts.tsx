"use client";

// 채널 게시글 · 좋아요 · 댓글(GAME-262, 2026-12-22 사용자 「다른 사람 채널에 가서 댓글 달수있음 좋겠어, 실제 유튜브처럼 자기 채널에 게시글 올리면 좋댓구알 가능하도록」).
// 질문지: 글 + 사진 직접 올리기 · 좋아요 +20 · 댓글 +30(구독자) · 순위 · 전광판 · 프로필 카드 · ON AIR에서 연다. 「댓글 제한은 1명당 1게시글에 3개」(DB가 막는다).
// 채널을 열 때 · 무엇을 누른 뒤에만 다시 읽는다(주기적으로 부르지 않는다).
import { useEffect, useRef, useState } from "react";
import { COMMENT_MAX, POST_MAX, channelTitle, subsText, type ChannelPage, type ChannelPost } from "@/lib/space/channel";
import { PHOTO_REASONS, type PhotoReason } from "@/lib/space/photos";
import { ChannelFace } from "./MyChannel";
import { ImagePicker } from "./ImagePicker";
import { compressImage, MAX_UPLOAD_BYTES } from "@/lib/board/image";

/** 마을 어디서든 「이 채널 열기」: SpaceRoom이 듣고 채널 창을 띄운다 */
export const OPEN_CHANNEL = "classflow:open-channel";
export const openChannel = (key: string) => window.dispatchEvent(new CustomEvent(OPEN_CHANNEL, { detail: key }));

type Res = { page?: ChannelPage; note?: string; message?: string };
async function send(body: object | FormData): Promise<Res> {
  const r = await fetch("/api/space/channel", body instanceof FormData ? { method: "POST", body } : { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
  const d = (await r.json().catch(() => ({}))) as Res;
  return r.ok ? d : { message: d.message ?? "잠시 뒤 다시 해 주세요." };
}
const when = (at: string) => { const t = new Date(at); return Number.isNaN(t.getTime()) ? "" : t.toLocaleString("ko-KR", { month: "numeric", day: "numeric", hour: "numeric", minute: "2-digit" }); };
const RED = "rounded-full bg-[#e5342a] px-3 py-1 text-xs font-bold text-paper hover:bg-[#c92a21] disabled:opacity-50";

/** 채널 한 곳: 위에 채널 한 줄(남의 채널이면 구독 버튼), 내 채널이면 글쓰기, 아래 글 목록 */
export default function ChannelPosts({ channelKey, showHead = true }: { channelKey: string; showHead?: boolean }) {
  const [pg, setPg] = useState<ChannelPage | null>(null);
  const [err, setErr] = useState("");
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    let live = true;
    send({ do: "page", key: channelKey }).then((d) => { if (!live) return; if (d.page) setPg(d.page); else setErr(d.message ?? "채널을 불러오지 못했어요."); });
    return () => { live = false; };
  }, [channelKey]);
  const run = async (body: object | FormData) => {
    setBusy(true); setNote("");
    const d = await send(body);
    setBusy(false);
    if (d.page) setPg(d.page);
    setNote(d.note ?? d.message ?? "");
    return !!d.page;
  };
  const sub = async () => {
    setBusy(true); setNote("");
    const r = await fetch("/api/space/channel", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ do: "subscribe", key: channelKey, from: "card", nickname: pg?.channel.nickname ?? "" }) });
    const d = await r.json().catch(() => ({}));
    if (r.ok) { setNote(d.result === "subscribed" ? "구독했어요!" : "구독을 취소했어요."); await run({ do: "page", key: channelKey }); }
    else { setBusy(false); setNote(d.message ?? "구독하지 못했어요."); }
  };

  if (err) return <p className="px-1 py-4 text-sm text-ink-soft">{err}</p>;
  if (!pg) return <p className="px-1 py-4 text-sm text-mute">채널을 불러오는 중…</p>;
  const ch = pg.channel;
  return (
    <div className="space-y-4">
      {showHead && (
        <section className="flex items-center gap-3 rounded-2xl bg-ink px-4 py-3 text-paper">
          <ChannelFace c={ch} size={48} />
          <div className="min-w-0 flex-1">
            <p className="truncate text-lg font-bold">{channelTitle(ch)}</p>
            <p className="text-xs text-paper/70">{ch.nickname} · 구독자 {subsText(ch.subs)} · 구독한 사람 {ch.followers}명</p>
          </div>
          {!ch.mine && <button type="button" disabled={busy} onClick={sub} className={`shrink-0 rounded-full px-4 py-2 text-sm font-bold ${ch.subscribed ? "bg-paper/15 text-paper" : "bg-[#e5342a] text-paper hover:bg-[#c92a21]"}`}>{ch.subscribed ? "구독 중 ✓" : "🔔 구독"}</button>}
        </section>
      )}
      {note && <p className="rounded-xl bg-mocha-tint px-4 py-2 text-sm font-bold text-mocha-deep" role="status">{note}</p>}
      {ch.mine && <Composer channelKey={channelKey} busy={busy} onPost={run} />}
      {pg.posts.length ? pg.posts.map((p) => <PostCard key={p.id} p={p} channelKey={channelKey} owner={ch.mine} admin={pg.admin} busy={busy} run={run} />)
        : <p className="rounded-2xl bg-cream px-4 py-6 text-center text-sm text-mute">{ch.mine ? "아직 게시글이 없어요. 첫 글을 올려 보세요!" : "아직 게시글이 없어요."}</p>}
    </div>
  );
}

function Composer({ channelKey, busy, onPost }: { channelKey: string; busy: boolean; onPost: (f: FormData) => Promise<boolean> }) {
  const [text, setText] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [agree, setAgree] = useState(false);
  const [warn, setWarn] = useState("");
  const [pickKey, setPickKey] = useState(0);
  const submit = async () => {
    setWarn("");
    const f = new FormData();
    f.set("kind", "post"); f.set("key", channelKey); f.set("text", text);
    if (file) {
      try {
        const small = await compressImage(file);
        if (small.size > MAX_UPLOAD_BYTES) { setWarn("사진이 너무 커요."); return; }
        f.set("file", small, "photo.webp");
      } catch { setWarn("사진을 읽지 못했어요. 다른 사진으로 해 주세요."); return; }
      if (agree) f.set("agree", "yes");
    }
    if (await onPost(f)) { setText(""); setFile(null); setAgree(false); setPickKey((k) => k + 1); }
  };
  return (
    <section className="space-y-2 rounded-2xl border border-line px-4 py-3">
      <p className="text-sm font-bold">📝 게시글 올리기 <span className="text-xs font-normal text-mute">하루 5개 · 글 {POST_MAX}자 · 사진 1장(2MB)</span></p>
      <textarea value={text} maxLength={POST_MAX} onChange={(e) => setText(e.target.value)} onKeyDown={(e) => e.stopPropagation()} rows={3} placeholder="구독자에게 하고 싶은 말을 써 보세요"
        className="w-full resize-none rounded-xl border border-line-strong px-3 py-2 text-sm" />
      <div className="flex flex-wrap items-center gap-2">
        {file && <button type="button" onClick={() => { setFile(null); setAgree(false); setPickKey((k) => k + 1); }} className={RED}>사진 빼기</button>}
        <span className="ml-auto text-xs text-mute tabular-nums">{text.length}/{POST_MAX}</span>
        <button type="button" disabled={busy || !text.trim() || (!!file && !agree)} onClick={submit} className="rounded-full bg-mocha px-4 py-1.5 text-sm font-bold text-paper hover:bg-mocha-deep disabled:opacity-50">올리기</button>
      </div>
      <ImagePicker key={pickKey} file={file} onChange={setFile} label="📷 사진 붙이기(선택)" />
      {warn && <p className="text-xs font-bold text-[#b3261e]">{warn}</p>}
      {file && (
        <label className="flex items-start gap-2 text-xs text-ink-soft">
          <input type="checkbox" checked={agree} onChange={(e) => setAgree(e.target.checked)} className="mt-0.5" />
          <span>내가 찍었거나 써도 되는 사진이에요. 다른 사람 얼굴 · 개인정보 · 남의 캐릭터나 작품은 올리지 않아요. 신고 3번이면 숨겨져요.</span>
        </label>
      )}
    </section>
  );
}

function PostCard({ p, channelKey, owner, admin, busy, run }: { p: ChannelPost; channelKey: string; owner: boolean; admin: boolean; busy: boolean; run: (b: object) => Promise<boolean> }) {
  const [text, setText] = useState("");
  const [report, setReport] = useState<{ kind: "reportPost" | "reportComment"; id: number } | null>(null);
  const full = p.myComments >= 3;
  return (
    <article className="space-y-2 rounded-2xl border border-line px-4 py-3" data-hidden={p.hidden || undefined}>
      <div className="flex items-start gap-2">
        <p className="min-w-0 flex-1 whitespace-pre-wrap break-words text-sm">{p.body}</p>
        <span className="shrink-0 text-xs text-mute">{when(p.at)}</span>
      </div>
      {p.hidden && <p className="text-xs font-bold text-[#b3261e]">신고가 쌓여 숨겨진 글이에요(쓴 사람 · 관리자만 보여요){admin && p.reports != null ? ` · 신고 ${p.reports}` : ""}</p>}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {p.photo && <img src={p.photo} alt="" className="max-h-80 w-full rounded-xl bg-cream object-contain" />}
      <div className="flex flex-wrap items-center gap-2">
        <button type="button" disabled={busy || p.hidden} onClick={() => void run({ do: "like", key: channelKey, id: p.id })}
          className={`rounded-full px-3 py-1 text-xs font-bold ${p.liked ? "bg-[#e5342a] text-paper" : "border border-line-strong hover:bg-cream"}`}>👍 좋아요 {p.likes}</button>
        <span className="text-xs text-ink-soft">💬 댓글 {p.comments.length}</span>
        <span className="ml-auto flex gap-1.5">
          {!owner && !p.reported && <button type="button" onClick={() => setReport({ kind: "reportPost", id: p.id })} className="rounded-full border border-line px-3 py-1 text-xs text-ink-soft hover:bg-cream">신고</button>}
          {admin && <button type="button" disabled={busy} onClick={() => void run({ do: p.hidden ? "postShow" : "postHide", key: channelKey, id: p.id })} className="rounded-full border border-line px-3 py-1 text-xs hover:bg-cream">{p.hidden ? "다시 보이기" : "숨기기"}</button>}
          {(owner || admin) && <button type="button" disabled={busy} onClick={() => { if (window.confirm("이 글을 지울까요? 좋아요 · 댓글도 함께 지워져요.")) void run({ do: "postDel", key: channelKey, id: p.id }); }} className={RED}>🗑️ 글 지우기</button>}
        </span>
      </div>
      {report && (
        <div className="flex flex-wrap items-center gap-1.5 rounded-xl bg-cream px-3 py-2 text-xs">
          <span className="font-bold">신고 이유</span>
          {(Object.keys(PHOTO_REASONS) as PhotoReason[]).map((r) => (
            <button key={r} type="button" disabled={busy} onClick={async () => { await run({ do: report.kind, key: channelKey, id: report.id, reason: r }); setReport(null); }} className="rounded-full border border-line-strong px-2.5 py-1 hover:bg-paper">{PHOTO_REASONS[r]}</button>
          ))}
          <button type="button" onClick={() => setReport(null)} className="ml-auto text-mute">닫기</button>
        </div>
      )}
      {!!p.comments.length && (
        <ul className="space-y-1 rounded-xl bg-cream px-3 py-2">
          {p.comments.map((c) => (
            <li key={c.id} className="flex items-start gap-2 text-sm">
              <b className="shrink-0 text-xs text-mocha-deep">{c.nickname}</b>
              <span className={`min-w-0 flex-1 break-words text-xs ${c.hidden ? "text-mute" : ""}`}>{c.body ?? "신고가 쌓여 숨겨진 댓글이에요."}</span>
              {!c.mine && !c.reported && !c.hidden && <button type="button" onClick={() => setReport({ kind: "reportComment", id: c.id })} className="shrink-0 text-[11px] text-mute hover:text-ink">신고</button>}
              {(c.mine || owner || admin) && <button type="button" disabled={busy} onClick={() => { if (window.confirm("이 댓글을 지울까요?")) void run({ do: "commentDel", key: channelKey, id: c.id }); }} className="shrink-0 rounded-full bg-[#e5342a] px-2 py-0.5 text-[11px] font-bold text-paper hover:bg-[#c92a21]">지우기</button>}
            </li>
          ))}
        </ul>
      )}
      {!p.hidden && (full
        ? <p className="text-xs text-mute">이 글에는 댓글 3개를 다 달았어요.</p>
        : (
          <form className="flex gap-2" onSubmit={async (e) => { e.preventDefault(); if (text.trim() && await run({ do: "comment", key: channelKey, id: p.id, text })) setText(""); }}>
            <input value={text} maxLength={COMMENT_MAX} onChange={(e) => setText(e.target.value)} onKeyDown={(e) => e.stopPropagation()} placeholder={`댓글 달기 (한 글에 3개까지 · 남은 ${3 - p.myComments}개)`}
              className="min-w-0 flex-1 rounded-full border border-line-strong px-3 py-1.5 text-xs" />
            <button type="submit" disabled={busy || !text.trim()} className="rounded-full bg-mocha px-3 py-1.5 text-xs font-bold text-paper hover:bg-mocha-deep disabled:opacity-50">달기</button>
          </form>
        ))}
    </article>
  );
}

/** 다른 사람 채널 창(마을 어디서든 openChannel(key)로 연다) */
export function ChannelDialog({ channelKey, onClose }: { channelKey: string; onClose: () => void }) {
  // 스튜디오 방 창(<dialog>) 위에서도 열리도록 같은 맨 위 층(showModal)을 쓴다
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => { const d = ref.current; if (d && !d.open) d.showModal(); }, []);
  return (
    <dialog ref={ref} onClose={onClose} onClick={(e) => { if (e.target === ref.current) ref.current?.close(); }} onPointerDown={(e) => e.stopPropagation()} onKeyDown={(e) => e.stopPropagation()} aria-label="채널"
      className="m-auto max-h-[90dvh] w-[min(640px,calc(100vw-24px))] overflow-y-auto rounded-3xl border-0 bg-paper p-0 text-ink shadow-xl backdrop:bg-ink/50">
      <div>
        <div className="sticky top-0 z-10 flex items-center justify-between bg-mocha-tint px-5 py-3">
          <b className="text-lg">📺 채널</b>
          <button type="button" aria-label="닫기" onClick={() => ref.current?.close()} className="grid h-9 w-9 place-items-center rounded-full text-lg hover:bg-paper/70">✕</button>
        </div>
        <div className="px-5 py-4"><ChannelPosts channelKey={channelKey} /></div>
      </div>
    </dialog>
  );
}
