"use client";

// 크리에이터 스튜디오 AI 갤러리 · 이번 주 주제전(GAME-233, 2026-12-19 사용자 「스튜디오 AI 갤러리 주제전」).
// 질문지 답: 본인 얼굴만 허용 + 확인 체크 · 1인 3표 · 1~3등 발자국 + 칭호 · 「매주 새로운 프롬프트 만들어내서 인기몰이해보자」.
// 2026-12-22 사용자 「월별 시상으로 변경해줘」 · 질문지 「주제도 한 달에 하나」 「1등 300 · 2등 150 · 3등 100」(yuco-store 202612220030):
// 한 달에 주제 하나 · 그 달 내내 출품(한 사람 한 장, 발자국 5)과 투표(누가 올렸는지 가림, 내 작품 제외)를 함께 → 다음 달 1일에 1~3등 발표.
// 이번 주 프롬프트를 복사해 ChatGPT · Gemini 같은 AI에 내 사진과 함께 넣고, 나온 그림을 올린다.

import { useCallback, useEffect, useState } from "react";
import { compressImage, MAX_UPLOAD_BYTES } from "@/lib/board/image";
import { AI_CAPTION_MAX, AI_ENTRY_PAWS, AI_PRIZES, AI_VOTES, type AiEntry, type AiGalleryState } from "@/lib/space/aiGallery";
import { PHOTO_REASONS, type PhotoReason } from "@/lib/space/photos";
import { ImagePicker } from "./ImagePicker";
import AiComments from "./AiComments";
import { footprintsChanged } from "@/lib/footprints/changed";

async function call(body: Record<string, unknown>): Promise<{ gallery?: AiGalleryState; note?: string; message?: string }> {
  const r = await fetch("/api/space/aigallery", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) }).catch(() => null);
  const d = await r?.json().catch(() => null);
  if (!r?.ok) return { message: typeof d?.message === "string" ? d.message : "잠시 뒤 다시 해 주세요." };
  return d ?? {};
}

const SCHEDULE = "한 달 내내 출품, 투표, 다음 달 1일 발표";

export default function AiGallery() {
  const [g, setG] = useState<AiGalleryState | null>(null);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState(false);
  const [open, setOpen] = useState<AiEntry | null>(null);
  const [zoom, setZoom] = useState<string | null>(null);
  useEffect(() => {
    if (!open && !zoom) return;
    const onKey = (ev: KeyboardEvent) => { if (ev.key === "Escape") { ev.preventDefault(); ev.stopPropagation(); setOpen(null); setZoom(null); } };
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
  }, [open, zoom]);

  const load = useCallback(async (body: Record<string, unknown> = { do: "state" }) => {
    setBusy(true);
    const d = await call(body);
    setBusy(false);
    if (d.gallery) { setG(d.gallery); setMessage(d.note === "hidden" ? "신고가 쌓여 숨겨졌어요." : d.note === "reported" ? "신고했어요. 고마워요." : d.note === "already" ? "이미 신고했어요." : ""); }
    else setMessage(d.message ?? "갤러리를 불러오지 못했어요.");
    return d;
  }, []);
  useEffect(() => {
    let live = true;
    void call({ do: "state" }).then((d) => { if (!live) return; if (d.gallery) setG(d.gallery); else setMessage(d.message ?? "갤러리를 불러오지 못했어요."); });
    return () => { live = false; };
  }, []);

  // 아지트에 올리고 돌아오면 새 작품이 보이게 다시 읽는다(GAL-11)
  const linked = !!g?.theme?.code;
  useEffect(() => {
    if (!linked) return;
    const again = () => { void call({ do: "state" }).then((d) => { if (d.gallery) setG(d.gallery); }); };
    window.addEventListener("focus", again);
    return () => window.removeEventListener("focus", again);
  }, [linked]);

  if (!g) return <p className="px-6 py-5 text-sm text-ink-soft">{message || "갤러리를 불러오는 중이에요…"}</p>;
  const mine = g.entries.find((e) => e.mine);
  const copy = async () => { if (!g.theme) return; await navigator.clipboard.writeText(g.theme.prompt).catch(() => {}); setCopied(true); setTimeout(() => setCopied(false), 1600); };

  return (
    <div className="space-y-5 px-6 py-5 text-sm">
      {g.theme ? (
        <section className="space-y-2 rounded-2xl border border-line bg-cream p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-xs font-bold text-mocha-deep">이번 달 주제: {Number(g.week.slice(5, 7))}월</p>
            <span className={`rounded-full px-2.5 py-1 text-xs font-bold ${g.phase === "entry" ? "bg-[#eef6e8] text-[#4e6b3a]" : "bg-mocha-tint text-mocha-deep"}`}>{g.phase === "entry" ? "출품, 투표 중" : "지금은 투표 기간"}</span>
          </div>
          <h3 className="text-lg font-bold">🖼️ {g.theme.title}</h3>
          <pre className="max-h-48 overflow-auto whitespace-pre-wrap rounded-xl border border-line bg-paper p-3 font-sans text-[13px] leading-6 text-ink-soft">{g.theme.prompt}</pre>
          <div className="flex flex-wrap items-center gap-2">
            <button type="button" onClick={copy} className="rounded-full bg-ink px-4 py-1.5 text-xs font-bold text-paper">{copied ? "복사했어요 ✓" : "📋 프롬프트 복사"}</button>
            <p className="text-xs text-mute">ChatGPT, Gemini 같은 AI에 {g.theme.face ? "내 사진과 함께 " : ""}붙여 넣고, 나온 그림을 아래에 올려요.</p>
          </div>
          {g.theme.tip && <p className="text-xs text-ink-soft">💡 {g.theme.tip}</p>}
          <p className="text-xs text-mute">{SCHEDULE}, 출품하면 🐾 {AI_ENTRY_PAWS}, 1~3등 🐾 {AI_PRIZES.join(", ")}, 1등은 칭호 「👑 이달의 주인공」</p>
        </section>
      ) : (
        <p className="rounded-2xl bg-gardenia px-4 py-3 text-ink-soft">이번 달 주제를 준비하고 있어요. 곧 새 프롬프트와 함께 열려요.</p>
      )}

      {g.theme?.code && (
        <section className="space-y-2.5 rounded-2xl border border-line p-4">
          <h3 className="font-bold">✨ 내 작품 출품하기</h3>
          <p className="text-xs leading-5 text-ink-soft">이번 달은 유코의 아지트와 함께해요. 결과를 한 번 올리면 여기 벽에도 걸리고, 받은 좋아요가 곧 투표예요.</p>
          <a href={`/p/${g.theme.code}?up=1`} target="_blank" rel="noopener" className="block w-full rounded-full bg-ink py-2.5 text-center font-bold text-paper">🖼️ 작품 올리러 가기</a>
        </section>
      )}
      {g.theme && !linked && g.phase === "entry" && !mine && <EntryForm face={g.theme.face} onDone={async () => { await load(); footprintsChanged(); }} />}
      {g.theme && !linked && g.phase === "entry" && mine && <p className="rounded-2xl bg-[#eef6e8] px-4 py-2.5 text-xs text-[#4e6b3a]">이번 달 작품을 냈어요! 바꾸려면 내 작품을 열어 지우고 다시 올려 주세요. 다른 사람 작품에는 지금 바로 투표할 수 있어요.</p>}
      {linked && g.entries.some((e) => !e.mine) && <p className="text-xs font-semibold text-mocha-deep">마음에 드는 작품에 좋아요를 눌러 주세요. 여러 작품에 누를 수 있어요</p>}
      {!linked && g.entries.some((e) => !e.mine) && <p className="text-xs font-semibold text-mocha-deep">마음에 드는 작품에 투표해요. 남은 표 {g.votesLeft} / {AI_VOTES}, 누가 올렸는지는 발표 때 공개돼요</p>}
      {message && <p role="status" className="text-xs text-mocha-deep">{message}</p>}

      {g.entries.length > 0 ? (
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          {g.entries.map((e) => (
            <li key={e.id} className={`overflow-hidden rounded-2xl border ${e.voted ? "border-mocha" : "border-line"} bg-paper`}>
              <button type="button" onClick={() => setOpen(e)} className="block w-full cursor-zoom-in">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={e.url} alt={e.caption || "AI 갤러리 작품"} className="aspect-[4/5] w-full object-cover" loading="lazy" />
              </button>
              <div className="space-y-1 px-2.5 py-2">
                <p className="truncate text-xs text-ink-soft">{e.mine && <b className="mr-1 text-mocha-deep">내 작품</b>}{e.status === "hidden" && <b className="mr-1 text-rosetan">숨김</b>}{e.caption}</p>
                {!e.mine && e.status === "visible" && (
                  <button type="button" disabled={busy || (!e.post && !e.voted && g.votesLeft <= 0)} aria-pressed={e.voted} onClick={() => load({ do: "vote", id: e.id })}
                    className={`w-full rounded-full py-1 text-xs font-bold disabled:opacity-40 ${e.voted ? "bg-mocha text-paper" : "border border-line-strong text-ink-soft"}`}>{e.post ? (e.voted ? "❤️ 좋아요 누름" : "🤍 좋아요") : e.voted ? "❤️ 투표함 (다시 누르면 취소)" : "🤍 투표"}</button>
                )}
                {e.votes !== null && <p className="text-[11px] text-mute">{e.post ? `${e.post.author}, ♥ ${e.votes}` : `받은 표 ${e.votes}`}{e.reports ? `, 신고 ${e.reports}` : ""}</p>}
                <button type="button" onClick={() => setOpen(e)} className="text-[11px] font-semibold text-mocha-deep hover:underline">💬 댓글 {e.comments}</button>
              </div>
            </li>
          ))}
        </ul>
      ) : g.theme && <p className="text-xs text-mute">아직 올라온 작품이 없어요. 첫 작품의 주인공이 되어 보세요!</p>}

      {g.last && g.last.ranks.length > 0 && (
        <section className="space-y-2">
          <h3 className="font-bold">🏆 지난 달 결과: {g.last.title}</h3>
          <ol className="grid grid-cols-3 gap-2">
            {g.last.ranks.map((r) => (
              <li key={r.rank} className="overflow-hidden rounded-2xl border border-line bg-cream text-center">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                {r.url ? <button type="button" onClick={() => setZoom(r.url)} className="block w-full cursor-zoom-in"><img src={r.url} alt={`${r.rank}등 작품`} className="aspect-[4/5] w-full object-cover" loading="lazy" /></button> : <div className="grid aspect-[4/5] place-items-center text-xs text-mute">지운 작품</div>}
                <p className="px-1 py-1.5 text-xs"><b>{["🥇", "🥈", "🥉"][r.rank - 1]} {r.nickname ?? "탈퇴한 회원"}</b>{r.mine && " (나)"}<br /><span className="text-mute">{r.votes}표</span></p>
              </li>
            ))}
          </ol>
        </section>
      )}

      {open && (
        <div className="fixed inset-0 z-[200] flex flex-col items-center justify-center gap-3 bg-black/80 p-4" onClick={() => setOpen(null)}>
          <div className="flex max-h-full w-full max-w-3xl flex-col items-center gap-2" onClick={(ev) => ev.stopPropagation()}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={open.url} alt={open.caption || "AI 갤러리 작품"} className="max-h-[52dvh] max-w-full rounded-xl object-contain shadow-2xl" />
          <div className="w-full space-y-2 overflow-y-auto rounded-2xl bg-cream p-3">
          {open.caption && <p className="text-ink-soft">{open.caption}</p>}
          <AiComments key={open.id} id={open.id} admin={g.admin} locked={open.status === "hidden"} onCount={(n) => setG((s) => s && { ...s, entries: s.entries.map((x) => (x.id === open.id ? { ...x, comments: n } : x)) })} />
          <div className="flex flex-wrap gap-1.5">
            {(open.mine || g.admin) && <button type="button" disabled={busy} onClick={async () => { if (!confirm("이 작품을 지울까요? 지우면 되돌릴 수 없어요.")) return; await load({ do: "delete", id: open.id }); setOpen(null); }} className="rounded-full bg-[#e5342a] px-3 py-1.5 text-xs font-bold text-paper hover:bg-[#c92a21] disabled:opacity-50">🗑 지우기</button>}
            {g.admin && <button type="button" disabled={busy} onClick={async () => { await load({ do: open.status === "hidden" ? "show" : "hide", id: open.id }); setOpen(null); }} className="rounded-full border border-line px-3 py-1.5 text-xs font-semibold">{open.status === "hidden" ? "다시 보이기" : "숨기기"}</button>}
            {!open.mine && !open.reported && open.status === "visible" && (Object.keys(PHOTO_REASONS) as PhotoReason[]).map((k) => (
              <button key={k} type="button" disabled={busy} onClick={async () => { await load({ do: "report", id: open.id, reason: k }); setOpen(null); }} className="rounded-full bg-gardenia px-3 py-1.5 text-xs font-semibold text-ink-soft">신고: {PHOTO_REASONS[k]}</button>
            ))}
            <button type="button" onClick={() => setOpen(null)} className="ml-auto rounded-full px-3 py-1.5 text-xs font-semibold text-mute">닫기</button>
          </div>
          </div>
          </div>
        </div>
      )}
      {zoom && (
        <div className="fixed inset-0 z-[200] grid cursor-zoom-out place-items-center bg-black/80 p-4" onClick={() => setZoom(null)}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={zoom} alt="확대한 작품" className="max-h-[90dvh] max-w-full rounded-xl object-contain shadow-2xl" />
        </div>
      )}
    </div>
  );
}

function EntryForm({ face, onDone }: { face: boolean; onDone: () => Promise<void> }) {
  const [file, setFile] = useState<File | null>(null);
  const [caption, setCaption] = useState("");
  const [agree, setAgree] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  async function send() {
    if (!file || !agree || busy) return;
    if (file.size > MAX_UPLOAD_BYTES) { setMessage("그림이 너무 커요."); return; }
    setBusy(true); setMessage("");
    try {
      const form = new FormData();
      const small = await compressImage(file);
      form.append("file", small, "ai.webp"); form.append("caption", caption.trim()); form.append("agree", "yes");
      const r = await fetch("/api/space/aigallery", { method: "POST", body: form }).catch(() => null);
      const d = await r?.json().catch(() => null);
      if (!r?.ok) { setMessage(typeof d?.message === "string" ? d.message : "올리지 못했어요."); return; }
      await onDone();
    } catch { setMessage("그림을 읽지 못했어요. 다른 그림으로 해 주세요."); }
    finally { setBusy(false); }
  }
  return (
    <section className="space-y-2.5 rounded-2xl border border-line p-4">
      <h3 className="font-bold">✨ 내 작품 출품하기 <span className="text-xs font-normal text-mute">(한 주에 한 장)</span></h3>
      <ImagePicker file={file} onChange={setFile} label="🖼️ 그림 고르기" />
      <input value={caption} maxLength={AI_CAPTION_MAX} onChange={(e) => setCaption(e.target.value)} placeholder="한 줄 설명 (선택) 예) 저는 수달이 나왔어요!" className="w-full rounded-xl border border-line px-3 py-2 outline-none focus:border-mocha" />
      <label className="flex items-start gap-2 rounded-xl bg-gardenia px-3 py-2.5 text-xs leading-5 text-ink-soft">
        <input type="checkbox" checked={agree} onChange={(e) => setAgree(e.target.checked)} className="mt-0.5" />
        <span><b className="text-ink">{face ? "그림 속 얼굴은 내 얼굴이에요." : "내 얼굴이거나 얼굴이 없는 그림이에요."}</b> 친구, 가족, 연예인 등 다른 사람의 얼굴이나 남의 캐릭터는 올리지 않아요.
          올린 그림은 스튜디오 회원 모두가 보고, 신고가 3번 쌓이면 숨겨지며, 내가 언제든 지울 수 있어요.</span>
      </label>
      {message && <p role="alert" className="text-xs text-rosetan">{message}</p>}
      <button type="button" onClick={send} disabled={!file || !agree || busy} className="w-full rounded-full bg-ink py-2.5 font-bold text-paper disabled:opacity-40">{busy ? "올리는 중…" : "🖼️ 출품하기"}</button>
    </section>
  );
}
