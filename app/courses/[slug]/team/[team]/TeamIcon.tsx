'use client';
// 팀 아이콘 보기와 고르기 (CLS-21). 올린 사진은 브라우저에서 정사각형 160px로 줄여 보내므로 원본과 촬영 정보는 나가지 않는다.
import { useRef, useState, useTransition } from 'react';
import { ICON_MAX, TEAM_ICONS, teamIconSrc } from '@/lib/course/teamPages';
import { setTeamIcon } from '../actions';

const SIZE = 160;

async function shrink(file: File): Promise<string | null> {
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    const side = Math.min(img.naturalWidth, img.naturalHeight);
    if (!side) return null;
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = SIZE;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;
    const draw = () => ctx.drawImage(img, (img.naturalWidth - side) / 2, (img.naturalHeight - side) / 2, side, side, 0, 0, SIZE, SIZE);
    draw();
    const webp = canvas.toDataURL('image/webp', 0.85);
    if (webp.startsWith('data:image/webp') && webp.length <= ICON_MAX) return webp;
    // webp를 못 만드는 브라우저(사파리)는 jpeg로. 투명한 곳은 흰 바탕
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, SIZE, SIZE);
    draw();
    const jpeg = canvas.toDataURL('image/jpeg', 0.82);
    return jpeg.length <= ICON_MAX ? jpeg : null;
  } catch {
    return null;
  } finally {
    URL.revokeObjectURL(url);
  }
}

export default function TeamIcon({ team, icon, name, canEdit }: { team: string; icon: string; name: string; canEdit: boolean }) {
  const [open, setOpen] = useState(false);
  const [note, setNote] = useState('');
  const [saving, start] = useTransition();
  const file = useRef<HTMLInputElement>(null);
  const src = teamIconSrc({ id: team, icon });
  const save = (next: string) => start(async () => {
    const message = await setTeamIcon(team, next).catch(() => '저장하지 못했어요. 인터넷 연결을 보고 다시 눌러 주세요.');
    setNote(message);
    if (!message) setOpen(false);
  });
  const upload = (f: File | undefined) => {
    if (!f) return;
    if (!f.type.startsWith('image/')) { setNote('이미지 파일을 골라 주세요.'); return; }
    start(async () => {
      const small = await shrink(f);
      if (small) save(small); else setNote('이 그림은 열 수 없어요. JPG나 PNG로 다시 올려 주세요.');
    });
  };
  const pic = <img src={src} alt={`${name} 아이콘`} width={SIZE} height={SIZE} className="h-20 w-20 rounded-3xl bg-paper object-cover shadow-sm ring-1 ring-line-strong sm:h-24 sm:w-24" />;
  if (!canEdit) return <div className="shrink-0">{pic}</div>;
  return (
    <div className="relative shrink-0">
      <button type="button" aria-expanded={open} onClick={() => { setNote(''); setOpen((v) => !v); }} className="group relative block rounded-3xl">
        {pic}
        <span className="absolute -bottom-2 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full bg-ink px-2.5 py-0.5 text-xs font-semibold text-white group-hover:bg-mocha-deep">아이콘 바꾸기</span>
      </button>
      {open && (
        <div role="dialog" aria-label="팀 아이콘 고르기" onKeyDown={(e) => { if (e.key === 'Escape') setOpen(false); }} className="absolute left-0 top-full z-20 mt-4 w-72 rounded-2xl border border-line-strong bg-paper p-4 shadow-xl">
          <div className="grid grid-cols-4 gap-2">
            {TEAM_ICONS.map((i) => (
              <button key={i.id} type="button" disabled={saving} aria-label={i.label} aria-pressed={src.endsWith(`icon-${i.id}.webp`)} title={i.label} onClick={() => save(`preset:${i.id}`)}
                className="rounded-2xl bg-cream p-1.5 ring-mocha hover:bg-mocha-tint aria-pressed:bg-mocha-tint aria-pressed:ring-2 disabled:opacity-50">
                <img src={`/ui/team/icon-${i.id}.webp`} alt="" width={SIZE} height={SIZE} className="h-full w-full" />
              </button>
            ))}
          </div>
          <input ref={file} type="file" accept="image/*" aria-label="팀 아이콘 이미지" className="sr-only" tabIndex={-1} onChange={(e) => { upload(e.target.files?.[0]); e.target.value = ''; }} />
          <div className="mt-3 flex gap-2">
            <button type="button" disabled={saving} onClick={() => file.current?.click()} className="flex-1 rounded-full bg-ink px-4 py-2 text-sm font-semibold text-white hover:bg-mocha-deep disabled:opacity-50">{saving ? '저장 중…' : '내 이미지 올리기'}</button>
            <button type="button" onClick={() => setOpen(false)} className="rounded-full border border-line-strong px-4 py-2 text-sm text-ink hover:border-mocha">닫기</button>
          </div>
          <p className="mt-2 break-keep text-xs text-mute">가운데를 정사각형으로 잘라 써요. 같은 과정 학생에게도 팀 이름과 함께 보여요.</p>
          {note && <p role="alert" className="mt-2 text-sm text-mocha-deep">{note}</p>}
        </div>
      )}
    </div>
  );
}
