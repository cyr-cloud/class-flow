'use client';
// HTML 결과물 고르기 (GAL-09). 파일 한 개를 브라우저에서 글자로 읽어 폼에 담는다.
// 미리보기도 sandbox iframe(srcdoc, allow-same-origin 없음)으로만 띄운다 — 내 파일이어도 사이트 권한을 주지 않는다.
import { useRef, useState } from 'react';
import { HTML_MAX_BYTES, parseHtmlFile, type HtmlFile } from '@/lib/gallery/model';

export default function HtmlPicker({ onChange, error }: { onChange: (file: HtmlFile | null) => void; error?: string }) {
  const input = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<HtmlFile | null>(null);
  const [message, setMessage] = useState('');

  async function pick(f: File | undefined) {
    setMessage('');
    if (!f) return;
    if (f.size > HTML_MAX_BYTES) { setMessage('HTML 파일은 1MB까지예요.'); return; }
    const parsed = parseHtmlFile(f.name, await f.text());
    if (!parsed.ok) { setMessage(parsed.message); return; }
    setFile(parsed.value);
    onChange(parsed.value);
  }

  function clear() {
    setFile(null);
    onChange(null);
    if (input.current) input.current.value = '';
  }

  const shown = message || error;
  return (
    <div className="grid gap-2">
      <input type="hidden" name="html_name" value={file?.name ?? ''} />
      <input type="hidden" name="html" value={file?.content ?? ''} />
      <div
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => { e.preventDefault(); void pick(e.dataTransfer.files[0]); }}
        className="flex flex-wrap items-center gap-3 rounded-2xl border border-dashed border-line-strong bg-paper px-4 py-4"
      >
        <input ref={input} type="file" accept=".html,.htm,text/html" className="sr-only" id="html-file"
          onChange={(e) => void pick(e.target.files?.[0])} />
        <label htmlFor="html-file" className="cursor-pointer rounded-xl border border-line-strong px-4 py-2 text-sm font-medium text-ink hover:border-mocha hover:text-mocha">
          {file ? '다른 파일 고르기' : 'HTML 파일 고르기'}
        </label>
        {file ? (
          <span className="flex min-w-0 items-center gap-2 text-sm text-ink">
            <span aria-hidden>📄</span>
            <span className="min-w-0 truncate">{file.name}</span>
            <span className="text-xs text-mute">{Math.max(1, Math.round(new TextEncoder().encode(file.content).length / 1024))}KB</span>
            <button type="button" onClick={clear} aria-label="HTML 파일 빼기" className="text-mute hover:text-mocha">×</button>
          </span>
        ) : (
          <span className="text-sm text-mute">.html 파일 한 개 · 1MB까지 · 끌어다 놓아도 돼요</span>
        )}
      </div>
      {shown && <p className="text-xs text-mocha-deep">{shown}</p>}
      {file && (
        <iframe
          title="내 HTML 미리보기"
          srcDoc={file.content}
          sandbox="allow-scripts allow-popups allow-modals"
          referrerPolicy="no-referrer"
          className="h-72 w-full rounded-xl border border-line bg-white"
        />
      )}
    </div>
  );
}
