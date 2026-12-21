"use client";

// 사진 고르기 칸: 눈에 띄는 버튼 + 미리보기, 복사한 그림을 Ctrl+V로 붙여 넣기, 끌어다 놓기
// (2026-12-22 사용자 「파일선택 버튼이 눈에 안띄네 / ctrl + c/ ctrl + v로도 올릴수있음좋을거같음」)
import { useEffect, useRef, useState } from "react";

const TYPES = ["image/webp", "image/jpeg", "image/png"];

export function ImagePicker({ file, onChange, label = "📷 사진 고르기" }: { file: File | null; onChange: (f: File | null) => void; label?: string }) {
  const [preview, setPreview] = useState<string | null>(null);
  const [warn, setWarn] = useState("");
  const [over, setOver] = useState(false);
  const urlRef = useRef<string | null>(null);

  function pick(f: File | null | undefined) {
    if (!f) return;
    if (!TYPES.includes(f.type)) { setWarn("webp · jpg · png 그림만 올릴 수 있어요."); return; }
    setWarn("");
    if (urlRef.current) URL.revokeObjectURL(urlRef.current);
    urlRef.current = URL.createObjectURL(f);
    setPreview(urlRef.current);
    onChange(f);
  }

  // 창 어디서든 Ctrl+V로 복사한 그림을 받는다. 그림이 없으면 글자 붙여 넣기는 그대로 둔다
  const pickRef = useRef(pick);
  useEffect(() => { pickRef.current = pick; });
  useEffect(() => {
    function onPaste(e: ClipboardEvent) {
      const item = [...(e.clipboardData?.items ?? [])].find((i) => i.kind === "file" && i.type.startsWith("image/"));
      const f = item?.getAsFile();
      if (!f) return;
      e.preventDefault();
      const ext = f.type === "image/png" ? "png" : f.type === "image/webp" ? "webp" : "jpg";
      pickRef.current(new File([f], f.name && f.name !== "image.png" ? f.name : `붙여넣은-그림.${ext}`, { type: f.type }));
    }
    window.addEventListener("paste", onPaste);
    return () => {
      window.removeEventListener("paste", onPaste);
      if (urlRef.current) URL.revokeObjectURL(urlRef.current);
    };
  }, []);

  const shown = file ? preview : null;
  return (
    <div>
      <label
        onDragOver={(e) => { e.preventDefault(); setOver(true); }}
        onDragLeave={() => setOver(false)}
        onDrop={(e) => { e.preventDefault(); setOver(false); pick(e.dataTransfer.files?.[0]); }}
        className={`flex cursor-pointer items-center gap-3 rounded-xl border-2 border-dashed px-3 py-2.5 font-normal hover:border-mocha ${over ? "border-mocha bg-mocha-tint" : "border-line-strong bg-cream"}`}
      >
        <input type="file" accept={TYPES.join(",")} onChange={(e) => pick(e.target.files?.[0])} className="sr-only" />
        {shown
          // eslint-disable-next-line @next/next/no-img-element -- 내 컴퓨터의 미리보기(blob 주소)
          ? <img src={shown} alt="고른 그림 미리보기" className="h-14 w-14 shrink-0 rounded-lg object-cover" />
          : <span className="shrink-0 rounded-full bg-mocha px-3 py-1.5 text-xs font-bold text-paper">{label}</span>}
        <span className="min-w-0 text-xs leading-5 text-ink-soft">
          {file ? <><b className="block truncate text-ink">{file.name}</b>다시 누르면 다른 그림으로 바꿔요</> : <>눌러서 고르거나, 그림을 복사해서 <b className="text-ink">Ctrl+V</b>로 붙여 넣거나, 여기로 끌어다 놓아요 (webp · jpg · png)</>}
        </span>
      </label>
      {warn && <p role="alert" className="mt-1 text-xs text-rosetan">{warn}</p>}
    </div>
  );
}
