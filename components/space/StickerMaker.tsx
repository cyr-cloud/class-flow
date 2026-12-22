"use client";

// 친구 스티커 만들기(GAME-245, 2026-12-22 사용자 「다른 학생들도 자기 스티커를 그려서 업로드할수있게 만들고, 팔릴때마다 발자국 50프로 쉐어해줘」).
// 질문지: 분장실 안 그림판 + 파일 올리기(배경 자동 투명 · 작게 줄여 저장) · 값 10 / 20 / 50 · 올리면 바로 판매 + 신고.
import { useRef, useState } from "react";
import { FRIEND_PRICES } from "@/lib/space/decoList";
import { fileToSticker, strokesToSticker } from "@/lib/space/stickerImage";
import { DOODLE_COLORS, DOODLE_WIDTHS, StrokeSvg, type Stroke } from "./Doodle";
import styles from "./DecoEditor.module.css";

/** 올리기 약속(LEGAL-35). 화면과 DB 동의 기록(agreed_at)이 같은 내용을 가리킨다 */
export const STICKER_RULES = [
  "내가 직접 그린 그림만 올려요. 만화 · 게임 캐릭터, 연예인, 회사 그림을 따라 그리거나 가져오면 안 돼요.",
  "얼굴 사진, 이름, 학교, 전화번호처럼 누구인지 알 수 있는 것은 넣지 않아요.",
  "욕설, 놀리는 글, 무섭거나 불쾌한 그림은 안 돼요.",
  "친구 3명이 신고하면 바로 내려가고, 두 번 내려가면 더 올릴 수 없어요.",
  "발자국은 이 사이트 안에서만 쓰는 점수예요. 돈으로 바꾸거나 돌려받을 수 없어요.",
] as const;

function Pad({ strokes, color, width, onAdd }: { strokes: readonly Stroke[]; color: number; width: number; onAdd: (s: Stroke) => void }) {
  const box = useRef<HTMLDivElement>(null);
  const cur = useRef<number[] | null>(null);
  const [live, setLive] = useState<number[] | null>(null);
  const point = (e: React.PointerEvent) => {
    const r = box.current!.getBoundingClientRect();
    return [Math.round(((e.clientX - r.left) / r.width) * 1000), Math.round(((e.clientY - r.top) / r.height) * 1000)].map((v) => Math.max(0, Math.min(1000, v)));
  };
  const end = () => { const p = cur.current; cur.current = null; setLive(null); if (p && p.length >= 2) onAdd({ p, c: color, w: width }); };
  return (
    <div ref={box} className={styles.pad} aria-label="스티커 그림판"
      onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); cur.current = point(e); setLive([...cur.current]); }}
      onPointerMove={(e) => { const p = cur.current; if (!p) return; const [x, y] = point(e); if (Math.hypot(x - p[p.length - 2], y - p[p.length - 1]) < 4 || p.length >= 600) return; p.push(x, y); setLive([...p]); }}
      onPointerUp={end} onPointerCancel={end}>
      <StrokeSvg strokes={live ? [...strokes, { p: live, c: color, w: width }] : strokes} className={styles.padSvg} />
    </div>
  );
}

export interface StickerMade { id: string; deco: unknown }

export default function StickerMaker({ onDone, onClose }: { onDone: (made: StickerMade) => void; onClose: () => void }) {
  const [mode, setMode] = useState<"draw" | "file">("draw");
  const [strokes, setStrokes] = useState<Stroke[]>([]);
  const [color, setColor] = useState(0);
  const [width, setWidth] = useState(1);
  const [made, setMade] = useState<{ blob: Blob; url: string } | null>(null);
  const [name, setName] = useState("");
  const [price, setPrice] = useState<number>(10);
  const [agree, setAgree] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const setBlob = (blob: Blob | null) => setMade((old) => { if (old) URL.revokeObjectURL(old.url); return blob ? { blob, url: URL.createObjectURL(blob) } : null; });
  async function preview() {
    setMessage("");
    try { setBlob(await strokesToSticker(strokes)); } catch (e) { setMessage(e instanceof Error ? e.message : "그림을 만들지 못했어요."); }
  }
  async function pickFile(file: File | undefined) {
    if (!file) return;
    setMessage(""); setBusy(true);
    try { setBlob(await fileToSticker(file)); } catch (e) { setBlob(null); setMessage(e instanceof Error ? e.message : "그림을 열지 못했어요."); }
    finally { setBusy(false); }
  }
  async function submit() {
    if (!made) return;
    setBusy(true); setMessage("");
    try {
      const form = new FormData();
      form.append("file", made.blob, "sticker.webp");
      form.append("name", name.trim());
      form.append("price", String(price));
      form.append("agree", agree ? "yes" : "no");
      const r = await fetch("/api/space/sticker", { method: "POST", body: form });
      const d = await r.json().catch(() => null);
      if (!r.ok || typeof d?.id !== "string") throw Error(typeof d?.message === "string" ? d.message : "스티커를 올리지 못했어요.");
      setBlob(null);
      onDone({ id: d.id, deco: d.deco });
    } catch (e) { setMessage(e instanceof Error ? e.message : "스티커를 올리지 못했어요."); }
    finally { setBusy(false); }
  }
  return (
    <section className={styles.maker} aria-label="내 스티커 만들기">
      <div className={styles.groups} role="group" aria-label="만드는 방법">
        <button type="button" aria-pressed={mode === "draw"} onClick={() => { setMode("draw"); setBlob(null); }}>✏️ 그리기</button>
        <button type="button" aria-pressed={mode === "file"} onClick={() => { setMode("file"); setBlob(null); }}>📁 그림 파일 올리기</button>
      </div>
      {mode === "draw" ? (
        <>
          <Pad strokes={strokes} color={color} width={width} onAdd={(s) => { setStrokes((l) => [...l, s]); setBlob(null); }} />
          <div className={styles.palette} role="group" aria-label="색">
            {DOODLE_COLORS.map((c, i) => <button key={c} type="button" aria-label={`색 ${i + 1}`} aria-pressed={color === i} style={{ background: c }} onClick={() => setColor(i)} />)}
          </div>
          <div className={styles.actions}>
            {DOODLE_WIDTHS.map((w, i) => <button key={w} type="button" aria-pressed={width === i} onClick={() => setWidth(i)}>{["가늘게", "보통", "굵게", "아주 굵게"][i]}</button>)}
          </div>
          <div className={styles.actions}>
            <button type="button" disabled={!strokes.length} onClick={() => { setStrokes((l) => l.slice(0, -1)); setBlob(null); }}>↩ 되돌리기</button>
            <button type="button" disabled={!strokes.length} onClick={() => { setStrokes([]); setBlob(null); }}>모두 지우기</button>
            <button type="button" className={styles.save} disabled={!strokes.length} onClick={() => void preview()}>스티커로 만들기</button>
          </div>
        </>
      ) : (
        <label className={styles.file}>
          <span>내가 그린 그림(png · jpg · webp)을 고르면 배경을 지우고 작게 줄여요.</span>
          <input type="file" accept="image/png,image/jpeg,image/webp" disabled={busy} onChange={(e) => void pickFile(e.target.files?.[0])} />
        </label>
      )}
      {made && (
        <>
          <div className={styles.checker}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={made.url} alt="만든 스티커 미리 보기" />
          </div>
          <p className={styles.note}>바둑판 무늬는 투명한 곳이에요. 얼굴 위에는 그림만 붙어요.</p>
          <label className={styles.field}>스티커 이름<input value={name} maxLength={20} placeholder="예: 반짝 별" onChange={(e) => setName(e.target.value)} /></label>
          <div className={styles.actions} role="radiogroup" aria-label="값">
            {FRIEND_PRICES.map((p) => <button key={p} type="button" role="radio" aria-checked={price === p} onClick={() => setPrice(p)}>👣 {p}</button>)}
          </div>
          <p className={styles.note}>한 개 팔릴 때마다 값의 절반(👣 {Math.floor(price / 2)})이 내 발자국으로 들어와요. 내 스티커는 하나를 공짜로 가져요.</p>
          <div className={styles.rules}>
            <b>올리기 약속</b>
            <ul>{STICKER_RULES.map((r) => <li key={r}>{r}</li>)}</ul>
            <label><input type="checkbox" checked={agree} onChange={(e) => setAgree(e.target.checked)} /> 약속을 읽었고 지킬게요</label>
          </div>
        </>
      )}
      <div className={styles.actions}>
        <button type="button" disabled={busy} onClick={onClose}>닫기</button>
        {made && <button type="button" className={styles.save} disabled={busy || !agree || !name.trim()} onClick={() => void submit()}>{busy ? "올리는 중…" : "올려서 팔기"}</button>}
      </div>
      {message && <p role="status" className={styles.note}>{message}</p>}
      <p className={styles.note}>하루에 3개까지 올릴 수 있어요. 올리면 바로 「친구 스티커」에서 팔려요.</p>
    </section>
  );
}
