'use client';
import { useRef, useState, type ReactNode } from 'react';

// 코드 칸 + 복사 버튼. 휴대폰에서는 긴 요청문을 끌어서 고르기 어렵다
export default function CopyPre({ children }: { children?: ReactNode }) {
  const box = useRef<HTMLPreElement>(null);
  const [say, setSay] = useState('복사');
  async function copy() {
    const text = (box.current?.textContent ?? '').replace(/\n$/, '');
    try {
      await navigator.clipboard.writeText(text);
      setSay('복사했어요');
    } catch {
      // 카톡 안 브라우저처럼 복사가 막힌 곳에서는 글을 골라 둔다
      const range = document.createRange();
      if (box.current) { range.selectNodeContents(box.current); const s = getSelection(); s?.removeAllRanges(); s?.addRange(range); }
      setSay('길게 눌러 복사');
    }
    setTimeout(() => setSay('복사'), 2500);
  }
  return (
    <div className="overflow-hidden rounded-xl bg-[#252525]">
      <div className="flex justify-end px-2 pt-2">
        <button type="button" onClick={copy} aria-live="polite" className="min-h-9 rounded-lg bg-white/15 px-3 text-xs font-semibold text-white hover:bg-white/25">{say}</button>
      </div>
      <pre ref={box} className="max-h-96 whitespace-pre-wrap break-words !pt-2">{children}</pre>
    </div>
  );
}
