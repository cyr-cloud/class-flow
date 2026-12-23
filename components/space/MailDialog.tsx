"use client";

// 마을 우편함 (GAME-62). 버그 신고와 의견을 만든 사람에게 보낸다.

import { useEffect, useRef, useState } from "react";
import { compressImage } from "@/lib/board/image";
import { useTouch } from "./touch";
import styles from "./Mail.module.css";

const KINDS = [{ id: "bug", name: "🐞 버그 신고", hint: "무엇을 했을 때 어떻게 됐는지 적어 주세요. 예) 광장에서 대결 신청을 눌렀는데 창이 안 떠요." }, { id: "idea", name: "💡 의견 · 바라는 점", hint: "이런 기능이 있으면 좋겠어요, 이건 불편해요 같은 이야기를 들려주세요." }, { id: "etc", name: "✉️ 기타", hint: "하고 싶은 말을 적어 주세요." }];

/** image: 마을 우편함 그림(사이트 다른 화면에서는 없음). page: 사이트 어디서나 쓰는 「의견 · 버그 신고」(HOME-20)에서 지금 보던 화면 주소 */
export default function MailDialog({ image, onClose, title = "우편함", page }: { image?: string; onClose: () => void; title?: string; page?: string }) {
  const touch = useTouch(), ref = useRef<HTMLDialogElement>(null);
  const [kind, setKind] = useState("bug");
  const [text, setText] = useState("");
  const [device, setDevice] = useState(true);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [pics, setPics] = useState<{ id: number; url: string; blob: Blob }[]>([]);
  const next = useRef(0), sent = useRef(new Map<number, string>()), shown = useRef<string[]>([]);
  useEffect(() => { const all = shown.current; return () => all.forEach((u) => URL.revokeObjectURL(u)); }, []);
  // Ctrl+V로 붙이거나 골라 넣는다. 세 장까지
  async function put(files: Iterable<File>) {
    for (const f of files) {
      if (!f.type.startsWith("image/")) continue;
      try {
        const blob = await compressImage(f);
        if (blob.size > 4 * 1024 * 1024) { setMessage("사진은 장당 4MB까지예요."); continue; }
        const url = URL.createObjectURL(blob);
        shown.current.push(url);
        setPics((l) => (l.length >= 3 ? l : [...l, { id: ++next.current, url, blob }]));
      } catch (e) { setMessage(e instanceof Error ? e.message : "사진을 읽지 못했어요."); }
    }
  }
  const [done, setDone] = useState(false);
  useEffect(() => { if (!ref.current?.open) ref.current?.showModal(); }, []);
  async function send(e: React.FormEvent) {
    e.preventDefault();
    if (busy || text.trim().length < 2) return;
    setBusy(true);
    setMessage("");
    try {
      const ua = device ? `${window.innerWidth}x${window.innerHeight} · ${navigator.userAgent}` : "";
      // 서버가 200자에서 자른다 → 화면 주소를 맨 앞에 둔다
      const info = [page ? `화면 ${page.slice(0, 80)}` : "", ua].filter(Boolean).join(" · ").slice(0, 200);
      const images: string[] = [];
      for (const p of pics) {
        // 다시 보낼 때 이미 올린 사진은 또 올리지 않는다
        let path = sent.current.get(p.id);
        if (!path) {
          const form = new FormData();
          form.append("file", p.blob);
          const up = await fetch("/api/feedback/image", { method: "POST", body: form });
          const d = await up.json().catch(() => null);
          if (!up.ok) { setMessage(d?.message ?? "사진을 넣지 못했어요."); return; }
          path = d.path as string;
          sent.current.set(p.id, path);
        }
        images.push(path);
      }
      const r = await fetch("/api/space/feedback", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ kind, text: text.trim(), device: info, images }) });
      if (r.ok) setDone(true); else setMessage((await r.json().catch(() => null))?.message ?? "보내지 못했어요.");
    } catch { setMessage("연결하지 못했어요. 잠시 뒤 다시 해 주세요."); } finally { setBusy(false); }
  }
  return (
    <dialog ref={ref} className={styles.mail} aria-label={title} onClose={onClose} onPointerDown={(e) => { e.stopPropagation(); if (e.target === ref.current && !text.trim()) ref.current?.close(); }}>
      <div className={styles.head}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {image ? <img src={image} alt="" draggable={false} /> : <span aria-hidden="true" style={{ fontSize: 34, lineHeight: 1 }}>📮</span>}
        <div><h2>{title}</h2><p>클래스플로우를 만드는 사람에게 바로 전해져요.</p></div>
        <button type="button" aria-label="닫기" onClick={() => ref.current?.close()}>✕</button>
      </div>
      {done ? <div className={styles.done} role="status"><b>💌 잘 받았어요. 고마워요!</b><p>하나하나 읽고 고칠게요.</p><button type="button" className={styles.go} autoFocus onClick={() => ref.current?.close()}>닫기</button></div> : (
        <form onSubmit={send} onPaste={(e) => { const f = [...e.clipboardData.files].filter((x) => x.type.startsWith("image/")); if (f.length) { e.preventDefault(); void put(f); } }}>
          <div className={styles.kinds} role="group" aria-label="편지 종류">{KINDS.map((k) => <button key={k.id} type="button" aria-pressed={kind === k.id} onClick={() => setKind(k.id)}>{k.name}</button>)}</div>
          <textarea value={text} maxLength={1000} rows={6} autoFocus aria-label="편지 내용" placeholder={KINDS.find((k) => k.id === kind)?.hint} onChange={(e) => setText(e.target.value)} />
          <div className={styles.pics}>
            {pics.map((p) => (
              <span key={p.id}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={p.url} alt="붙인 사진" />
                <button type="button" aria-label="사진 빼기" onClick={() => setPics((l) => l.filter((x) => x.id !== p.id))}>✕</button>
              </span>
            ))}
            {pics.length < 3 && <label>{touch ? "📷 눌러서 사진 고르기" : <>📷 화면 캡처를 <b>Ctrl+V</b>로 붙이거나 눌러서 고르기</>} ({pics.length}/3)<input type="file" accept="image/png,image/jpeg,image/webp" multiple onChange={(e) => { void put([...(e.target.files ?? [])]); e.target.value = ""; }} /></label>}
          </div>
          <div className={styles.foot}>
            <label><input type="checkbox" checked={device} onChange={(e) => setDevice(e.target.checked)} /> 브라우저 종류와 화면 크기도 함께 보내기</label>
            <span>{text.length}/1000</span>
          </div>
          <p className={styles.note}>{page ? "지금 보던 화면 주소와 " : ""}닉네임과 함께 전해지고 사진은 만든 사람만 봐요. 비밀번호·전화번호 같은 개인정보는 적거나 찍지 마세요.</p>
          {message && <p className={styles.note} role="alert">{message}</p>}
          <button type="submit" className={styles.go} disabled={busy || text.trim().length < 2}>{busy ? "보내는 중…" : page ? "보내기" : "우편함에 넣기"}</button>
        </form>
      )}
    </dialog>
  );
}
