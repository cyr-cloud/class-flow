'use client';
// 결과물 영상 고르기 (GAL-12): 고른 영상을 브라우저가 열어 보고(길이 · 재생되는지) 한 장면을 표지로 뽑은 뒤, 표지와 영상을 올린다.
import { useRef, useState } from 'react';
import type { PickedImage } from './ImagePicker';
import { MAX_VIDEO_SECONDS, MAX_VIDEO_BYTES, VIDEO_EXT } from '@/lib/gallery/model';

export interface PickedVideo { path: string; url: string; poster: PickedImage }

const json = async (url: string, method: string, body: unknown) => {
  const r = await fetch(url, { method, headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
  const d = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(d.message || '영상을 올리지 못했어요.');
  return d;
};
const once = (el: HTMLVideoElement, name: string, ms: number) => new Promise<void>((ok, no) => {
  const t = setTimeout(() => no(new Error('timeout')), ms);
  el.addEventListener(name, () => { clearTimeout(t); ok(); }, { once: true });
  el.addEventListener('error', () => { clearTimeout(t); no(new Error('error')); }, { once: true });
});

// 영상을 열어 길이를 보고 3분의 1 지점의 장면을 표지로 만든다. 열리지 않으면 다른 사람 화면에서도 안 나오므로 받지 않는다.
async function openVideo(file: File): Promise<Blob> {
  const src = URL.createObjectURL(file), v = document.createElement('video');
  v.muted = true; v.playsInline = true; v.preload = 'auto';
  try {
    v.src = src;
    await once(v, 'loadeddata', 15000).catch(() => { throw new Error('이 영상은 열리지 않아요. mp4로 다시 저장해서 올려 주세요.'); });
    if (!v.videoWidth) throw new Error('화면이 없는 파일이에요. 영상을 골라 주세요.');
    if (Number.isFinite(v.duration) && v.duration > MAX_VIDEO_SECONDS + 0.5) throw new Error(`영상은 ${MAX_VIDEO_SECONDS}초까지예요. 짧게 잘라서 올려 주세요.`);
    v.currentTime = Number.isFinite(v.duration) ? v.duration / 3 : 0.1;
    await once(v, 'seeked', 8000).catch(() => {});
    const k = Math.min(1, 1280 / Math.max(v.videoWidth, v.videoHeight)), c = document.createElement('canvas');
    c.width = Math.round(v.videoWidth * k); c.height = Math.round(v.videoHeight * k);
    c.getContext('2d')!.drawImage(v, 0, 0, c.width, c.height);
    const blob = await new Promise<Blob | null>((r) => c.toBlob(r, 'image/webp', 0.84));
    if (!blob) throw new Error('표지 그림을 만들지 못했어요. 다른 브라우저로 해 주세요.');
    return blob;
  } finally { v.removeAttribute('src'); v.load(); URL.revokeObjectURL(src); }
}

export default function VideoPicker({ value, onChange, onBusy }: { value: PickedVideo | null; onChange: (v: PickedVideo | null) => void; onBusy: (b: boolean) => void }) {
  const [percent, setPercent] = useState<number | null>(null);
  const [message, setMessage] = useState('');
  const input = useRef<HTMLInputElement>(null);

  async function pick(file: File) {
    setMessage('');
    if (!Object.hasOwn(VIDEO_EXT, file.type)) { setMessage('mp4 · webm 영상만 올릴 수 있어요. 아이폰 영상은 mp4로 바꿔서 올려 주세요.'); return; }
    if (file.size > MAX_VIDEO_BYTES) { setMessage('30MB가 넘는 영상은 올릴 수 없어요.'); return; }
    setPercent(0); onBusy(true);
    try {
      const cover = await openVideo(file);
      const form = new FormData(); form.append('file', cover, 'cover');
      const p = await fetch('/api/gallery/images', { method: 'POST', body: form }), poster = await p.json().catch(() => ({}));
      if (!p.ok) throw new Error(poster.message || '표지 그림을 올리지 못했어요.');
      const slot = await json('/api/gallery/videos', 'POST', { type: file.type, size: file.size });
      await new Promise<void>((ok, no) => {
        const x = new XMLHttpRequest();
        x.open('PUT', slot.upload); x.setRequestHeader('content-type', file.type); x.setRequestHeader('cache-control', 'max-age=31536000');
        x.upload.onprogress = (e) => { if (e.lengthComputable) setPercent(Math.round((e.loaded / e.total) * 100)); };
        x.onload = () => (x.status >= 200 && x.status < 300 ? ok() : no(new Error('영상을 올리지 못했어요. 잠시 후 다시 시도해주세요.')));
        x.onerror = () => no(new Error('인터넷 연결이 끊겼어요. 다시 올려 주세요.'));
        x.send(file);
      });
      onChange({ path: slot.path, url: slot.url, poster: { path: poster.path, url: poster.url } });
    } catch (e) { setMessage(e instanceof Error ? e.message : '영상을 올리지 못했어요.'); }
    finally { setPercent(null); onBusy(false); }
  }
  function remove() {
    if (!value) return;
    void json('/api/gallery/videos', 'DELETE', { path: value.path }).catch(() => {});
    void json('/api/gallery/images', 'DELETE', { path: value.poster.path }).catch(() => {});
    onChange(null);
  }

  return (
    <div>
      {value ? (
        <div className="flex items-end gap-3">
          <video src={value.url} poster={value.poster.url} controls playsInline preload="metadata" className="max-h-80 max-w-full rounded-xl border border-line bg-ink" />
          <button type="button" onClick={remove} className="shrink-0 rounded-full border border-line-strong px-4 py-2 text-sm text-ink-soft hover:border-mocha hover:text-mocha">영상 빼기</button>
        </div>
      ) : (
        <button type="button" disabled={percent !== null} onClick={() => input.current?.click()}
          className="w-full rounded-xl border-2 border-dashed border-line-strong px-4 py-5 text-center text-sm text-mute hover:border-mocha hover:text-mocha disabled:opacity-70">
          {percent === null ? <>🎬 영상 고르기</> : <span role="status">올리는 중… {percent}%</span>}
        </button>
      )}
      <input ref={input} type="file" accept="video/mp4,video/webm" hidden onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ''; if (f) void pick(f); }} />
      <p className="mt-2 text-xs text-mute">{MAX_VIDEO_SECONDS}초 · 30MB까지 한 개. 표지 그림은 영상에서 자동으로 만들어요.</p>
      {message && <p role="alert" className="mt-1 text-xs text-mocha-deep">{message}</p>}
    </div>
  );
}
