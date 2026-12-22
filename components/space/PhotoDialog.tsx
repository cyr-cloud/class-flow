"use client";

// 광장 「📷 마을 사진관」 (GAME-93, 2026-12-05 처음엔 광장 게시판 옆 → 같은 날 도서관 앞으로 옮김).
// 사진마다 좋아요 · 댓글을 단다(GAME-210, SocialBar).
// 마을 회원이 찍어 올린 사진을 최신순으로 본다. 크게 보기 · 신고(한 번, 3번이면 숨김) · 내 사진 지우기 · 관리자 숨김/다시 보이기.

import { useCallback, useEffect, useRef, useState } from "react";
import { PHOTO_DAILY, PHOTO_REASONS, PLACE_NAME, type PhotoReason, type VillagePhoto } from "@/lib/space/photos";
import SocialBar from "./SocialBar";

const when = (iso: string) => new Date(iso).toLocaleString("ko-KR", { timeZone: "Asia/Seoul", month: "numeric", day: "numeric", hour: "numeric", minute: "2-digit" });

export default function PhotoDialog({ image, onClose, onShoot }: { image?: string; onClose: () => void; onShoot: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  const [photos, setPhotos] = useState<VillagePhoto[] | null>(null);
  const [admin, setAdmin] = useState(false);
  const [error, setError] = useState("");
  const [open, setOpen] = useState<VillagePhoto | null>(null);
  const [reporting, setReporting] = useState(false);
  const [busy, setBusy] = useState(false);
  /** 서버에 묻는다. 받은 목록(또는 오류 글)을 돌려준다 */
  const send = (body: Record<string, unknown>) => fetch("/api/space/photos", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) })
    .then(async (r) => { const d = await r.json().catch(() => null); if (!r.ok) throw new Error(typeof d?.message === "string" ? d.message : "사진을 불러오지 못했어요."); return d as { photos: VillagePhoto[]; admin: boolean }; });
  const apply = useCallback((d: { photos: VillagePhoto[]; admin: boolean }) => { setError(""); setPhotos(d.photos); setAdmin(!!d.admin); }, []);
  useEffect(() => {
    ref.current?.showModal();
    send({}).then(apply).catch((e: Error) => setError(e.message));
  }, [apply]);
  async function call(body: Record<string, unknown>) {
    setBusy(true);
    try { apply(await send(body)); return true; } catch (e) { setError((e as Error).message); return false; } finally { setBusy(false); }
  }
  // GAME-125 · 2026-12-08 사용자 「다운로드 버튼도 없네」 — 사진 주소가 다른 출처라 받아서 파일로 내려준다
  async function download(p: VillagePhoto) {
    setBusy(true);
    try {
      const r = await fetch(p.url);
      if (!r.ok) throw new Error();
      const blob = await r.blob();
      const ext = blob.type.includes("webp") ? "webp" : blob.type.includes("png") ? "png" : "jpg";
      const t = new Date(p.createdAt).toLocaleString("sv-SE", { timeZone: "Asia/Seoul" }).slice(0, 16).replace(/[-: ]/g, "");
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = `마을사진-${t}.${ext}`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 10000);
    } catch { setError("사진을 내려받지 못했어요. 잠시 뒤 다시 해 주세요."); } finally { setBusy(false); }
  }
  async function act(body: Record<string, unknown>, sure?: string) {
    if (sure && !window.confirm(sure)) return;
    if (await call(body)) { setOpen(null); setReporting(false); }
  }
  return (
    <dialog ref={ref} onClose={onClose} onClick={(e) => { if (e.target === ref.current) ref.current?.close(); }} onPointerDown={(e) => e.stopPropagation()} onKeyDown={(e) => e.stopPropagation()} aria-labelledby="photos-title"
      className="m-auto max-h-[90dvh] w-[min(var(--space-dialog-w),calc(100vw-24px))] overflow-auto rounded-3xl border-0 bg-paper p-0 text-ink shadow-xl backdrop:bg-ink/50">
      <div className="sticky top-0 z-10 flex items-start justify-between gap-3 bg-cream px-6 pb-4 pt-6">
        <div className="flex items-center gap-3">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {image && <img src={image} alt="" className="h-14 w-14 object-contain" />}
          <div>
            <p className="text-xs font-bold text-mocha-deep">도서관 앞</p>
            <h2 id="photos-title" className="mt-0.5 text-2xl font-bold">📷 마을 사진관</h2>
            <p className="mt-0.5 text-sm text-ink-soft">아래 📷 단추로 지금 화면을 찍어 올려요. 하루 {PHOTO_DAILY}장까지.</p>
          </div>
        </div>
        <div className="flex shrink-0 items-center gap-1">
          <button type="button" onClick={() => { ref.current?.close(); onShoot(); }} className="rounded-full bg-ink px-4 py-2 text-sm font-bold text-white">📷 찍기</button>
          <button type="button" aria-label="닫기" onClick={() => ref.current?.close()} className="grid h-10 w-10 place-items-center rounded-full text-xl hover:bg-paper/70">✕</button>
        </div>
      </div>
      <div className="px-6 py-5 text-sm" aria-live="polite">
        {error && <p role="alert" className="mb-3 text-mocha-deep">{error}</p>}
        {!photos && !error && <p className="py-10 text-center text-mute">사진을 거는 중…</p>}
        {photos && !photos.length && <p className="py-10 text-center text-mute">아직 걸린 사진이 없어요. 첫 사진의 주인공이 되어 보세요!</p>}
        {open ? (
          <div className="space-y-3">
            <button type="button" onClick={() => { setOpen(null); setReporting(false); }} className="text-sm font-semibold text-mute hover:text-ink">‹ 사진 목록</button>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={open.url} alt={open.caption || `${open.nickname ?? "누군가"}가 찍은 ${PLACE_NAME[open.place]} 사진`} className="w-full rounded-2xl border border-line" />
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p><b>{open.nickname ?? "탈퇴한 회원"}</b> <span className="text-mute">· {PLACE_NAME[open.place]} · {when(open.createdAt)}</span>{open.status === "hidden" && <em className="ml-2 rounded-full bg-mocha-tint px-2 py-0.5 text-xs not-italic text-mocha-deep">숨김{admin ? ` · 신고 ${open.reportCount}` : ""}</em>}</p>
              <div className="flex flex-wrap gap-1.5">
                <button type="button" disabled={busy} onClick={() => void download(open)} className="rounded-full border border-line px-3 py-1.5 text-xs font-semibold hover:bg-cream">⬇️ 내려받기</button>
                {(open.mine || admin) && <button type="button" disabled={busy} onClick={() => act({ do: "delete", id: open.id }, "이 사진을 지울까요? 지우면 되돌릴 수 없어요.")} className="rounded-full bg-[#e5342a] px-3 py-1.5 text-xs font-bold text-paper hover:bg-[#c92a21] disabled:opacity-50">🗑️ 지우기</button>}
                {admin && <button type="button" disabled={busy} onClick={() => act({ do: open.status === "hidden" ? "show" : "hide", id: open.id })} className="rounded-full border border-line px-3 py-1.5 text-xs font-semibold hover:bg-cream">{open.status === "hidden" ? "👀 다시 보이기" : "🙈 숨기기"}</button>}
                {!open.mine && open.status === "visible" && (open.reported
                  ? <span className="rounded-full bg-gardenia px-3 py-1.5 text-xs text-mute">신고했어요</span>
                  : <button type="button" onClick={() => setReporting((v) => !v)} className="rounded-full border border-line px-3 py-1.5 text-xs font-semibold text-mocha-deep hover:bg-cream">🚨 신고</button>)}
              </div>
            </div>
            {open.caption && <p className="rounded-2xl bg-cream px-4 py-3">{open.caption}</p>}
            {/* 좋아요 · 댓글(GAME-210). 수가 바뀌면 목록 카드에도 반영한다 */}
            <SocialBar key={open.id} kind="photo" id={open.id} likes={open.likes} liked={open.liked} comments={open.comments} locked={open.status === "hidden"} startOpen
              onChange={(v) => setPhotos((ps) => ps && ps.map((p) => (p.id === open.id ? { ...p, ...v } : p)))} />
            {reporting && (
              <div className="rounded-2xl border border-line p-3">
                <p className="mb-2 text-xs font-bold text-mute">어떤 문제인가요? 내 얼굴·닉네임이 원치 않게 찍혔다면 「개인정보·초상」을 골라 주세요.</p>
                <div className="flex flex-wrap gap-1.5">
                  {(Object.keys(PHOTO_REASONS) as PhotoReason[]).map((k) => (
                    <button key={k} type="button" disabled={busy} onClick={() => act({ do: "report", id: open.id, reason: k })} className="rounded-full bg-gardenia px-3 py-1.5 text-xs font-semibold hover:bg-mocha-tint">{PHOTO_REASONS[k]}</button>
                  ))}
                </div>
              </div>
            )}
          </div>
        ) : photos && photos.length > 0 && (
          <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            {photos.map((p) => (
              <li key={p.id}>
                <button type="button" onClick={() => setOpen(p)} className="block w-full rounded-2xl bg-white p-2 pb-3 text-left shadow-[0_2px_10px_#0001] ring-1 ring-line transition hover:-rotate-1 hover:shadow-md">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={p.url} alt="" loading="lazy" className={`aspect-video w-full rounded-lg object-cover ${p.status === "hidden" ? "opacity-40" : ""}`} />
                  <p className="mt-2 truncate text-xs"><b>{p.nickname ?? "탈퇴한 회원"}</b> <span className="text-mute">· {when(p.createdAt)}</span></p>
                  {p.caption && <p className="truncate text-xs text-ink-soft">{p.caption}</p>}
                  <p className="mt-1 text-[11px] tabular-nums text-mute"><span aria-hidden="true">{p.liked ? "❤️" : "🤍"}</span> <span className="sr-only">좋아요</span>{p.likes} · <span aria-hidden="true">💬</span> <span className="sr-only">댓글</span>{p.comments}</p>
                  {p.status === "hidden" && <p className="text-[11px] text-mocha-deep">숨김{admin ? ` · 신고 ${p.reportCount}` : ""}</p>}
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </dialog>
  );
}
