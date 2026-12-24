"use client";

// 마을 사진 찍기 → 마을 갤러리에 올리기 (GAME-93, 2026-12-05 사용자 「사진찍고나서 마을 갤러리에 올리기 누르면 … 거기다 올리면 좋을듯」).
// 찍은 화면을 미리 보여 주고, 한 줄 설명을 붙여 광장 「📷 마을 사진관」에 올리거나 내 기기에 저장한다.

import { useEffect, useMemo, useRef, useState } from "react";
import { CAPTION_MAX, PHOTO_HIDE_AT, PLACE_NAME, type PhotoPlace } from "@/lib/space/photos";

/** studio: 크리에이터 스튜디오 촬영 세트장에서 찍은 화보(GAME-232). 내 캐릭터만 나오니 장소 · 제목 · 안내 글을 화보에 맞춘다
 *  (2026-12-18 사용자 「고쳐줘」: 「마을 광장」과 「다른 사람 캐릭터도 찍혀요」가 어색했다). 사진관에는 마을 광장 칸으로 올라간다 */
export default function CameraDialog({ photo, place, onClose, studio = false }: { photo: Blob; place: PhotoPlace; onClose: () => void; studio?: boolean }) {
  const ref = useRef<HTMLDialogElement>(null);
  const url = useMemo(() => URL.createObjectURL(photo), [photo]);
  useEffect(() => () => URL.revokeObjectURL(url), [url]);
  const [caption, setCaption] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [done, setDone] = useState(false);
  useEffect(() => { ref.current?.showModal(); }, []);
  async function post() {
    if (busy) return;
    setBusy(true); setMessage("");
    const form = new FormData();
    form.append("file", photo, `village.${photo.type === "image/jpeg" ? "jpg" : "webp"}`);
    form.append("caption", caption.trim());
    form.append("place", place);
    const r = await fetch("/api/space/photo", { method: "POST", body: form }).catch(() => null);
    const d = await r?.json().catch(() => null);
    setBusy(false);
    if (!r?.ok) { setMessage(typeof d?.message === "string" ? d.message : "사진을 올리지 못했어요."); return; }
    setDone(true);
  }
  const save = () => {
    const a = document.createElement("a");
    a.href = url; a.download = `classflow-${studio ? "studio" : "village"}-${new Date().toISOString().slice(0, 10)}.${photo.type === "image/jpeg" ? "jpg" : "webp"}`;
    a.click();
  };
  return (
    <dialog ref={ref} onClose={onClose} onClick={(e) => { if (e.target === ref.current) ref.current?.close(); }} onPointerDown={(e) => e.stopPropagation()} onKeyDown={(e) => e.stopPropagation()} aria-labelledby="camera-title"
      className="m-auto max-h-[92dvh] w-[min(var(--space-dialog-w),calc(100vw-24px))] overflow-auto rounded-3xl border-0 bg-paper p-0 text-ink shadow-xl backdrop:bg-ink/50">
      <div className="sticky top-0 z-10 flex items-start justify-between bg-cream px-6 pb-4 pt-6">
        <div>
          <p className="text-xs font-bold text-mocha-deep">{studio ? "크리에이터 스튜디오 · 촬영 세트장" : PLACE_NAME[place]}</p>
          <h2 id="camera-title" className="mt-1 text-2xl font-bold">{studio ? "📸 찰칵! 내 화보" : "📷 찰칵! 마을 사진"}</h2>
        </div>
        <button type="button" aria-label="닫기" onClick={() => ref.current?.close()} className="grid h-10 w-10 shrink-0 place-items-center rounded-full text-xl hover:bg-paper/70">✕</button>
      </div>
      <div className="space-y-3 px-6 py-5 text-sm">
        {/* 휴대폰은 세로 사진이라 미리보기가 창을 다 채워 올리기 단추가 안 보였다(2026-12-06 사용자 「여긴 왜 마을 갤러리 업로드가 없어?」) → 높이를 줄이고 단추 줄은 아래에 붙인다 */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={url} alt={studio ? "방금 찍은 내 화보" : "방금 찍은 마을 화면"} className="max-h-[38dvh] w-full rounded-2xl border border-line bg-cream object-contain" />
        {done ? (
          <p role="status" className="rounded-2xl bg-[#eef6e8] px-4 py-3 text-center font-semibold">마을 사진관에 올렸어요! 도서관 앞 📷 마을 사진관에서 볼 수 있어요.</p>
        ) : (
          <>
            <p className="rounded-2xl bg-gardenia px-4 py-2.5 text-xs leading-5 text-ink-soft">
              {studio ? <>화보에는 <b className="text-ink">내 캐릭터만</b> 나와요. 사진관에 올리면 마을 회원 모두가 볼 수 있어요.</>
                : <>화면에 보이는 <b className="text-ink">다른 사람의 캐릭터·닉네임·말풍선도 그대로</b> 찍혀요. 마을 회원 모두가 보게 되니, 친구가 싫어할 만한 사진은 올리지 말아 주세요.</>}
              {" "}올린 사진은 내가 언제든 지울 수 있고, 신고가 {PHOTO_HIDE_AT}번 쌓이면 저절로 숨겨져요.
            </p>
            <label className="block">
              <span className="text-xs font-bold text-mute">한 줄 설명 (선택, {CAPTION_MAX}자까지)</span>
              <input value={caption} maxLength={CAPTION_MAX} onChange={(e) => setCaption(e.target.value)} placeholder={studio ? "예) 오늘은 밤하늘 무대에서 한 컷!" : "예) 오늘 다 같이 집중 25분 완료!"} className="mt-1 w-full rounded-xl border border-line px-3 py-2 outline-none focus:border-mocha" />
            </label>
            {message && <p role="alert" className="text-mocha-deep">{message}</p>}
            <div className="sticky -bottom-5 -mx-6 flex flex-wrap justify-end gap-2 border-t border-line bg-paper px-6 pb-5 pt-3">
              <button type="button" onClick={save} className="rounded-full border border-line px-4 py-2 font-semibold hover:bg-cream">💾 내 기기에 저장</button>
              <button type="button" onClick={post} disabled={busy} className="rounded-full bg-ink px-5 py-2 font-bold text-white disabled:opacity-60">{busy ? "올리는 중…" : "📮 마을 갤러리에 올리기"}</button>
            </div>
          </>
        )}
      </div>
    </dialog>
  );
}
