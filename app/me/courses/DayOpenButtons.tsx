'use client';
// 차시마다 교안 · 가이드를 학생에게 공개할지 켜고 끄는 버튼 (CLS-118)
import { useFormStatus } from 'react-dom';
import { toggleDayOpen } from './dayActions';

function Switch({ on, label }: { on: boolean; label: string }) {
  const { pending } = useFormStatus();
  return (
    <button role="switch" aria-checked={on} aria-label={label} disabled={pending} className="flex items-center gap-2 disabled:opacity-50">
      <span className={`w-12 text-right text-sm font-semibold ${on ? 'text-mocha-deep' : 'text-mute'}`}>{pending ? '바꾸는 중' : on ? '공개' : '잠금'}</span>
      <span aria-hidden className={`relative h-7 w-12 rounded-full transition-colors ${on ? 'bg-mocha' : 'bg-line-strong'}`}>
        <span className={`absolute left-0.5 top-0.5 h-6 w-6 rounded-full bg-white shadow transition-transform ${on ? 'translate-x-5' : ''}`} />
      </span>
    </button>
  );
}

export function DayOpenButtons({ slug, day, deck, guide, survey }: { slug: string; day: string; deck: boolean; guide: boolean; survey: boolean }) {
  const off = survey ? '수업 시간과 설문을 보낸 사람에게만 열려요' : '실시간 수업을 켜 둔 동안에만 열려요';
  const row = (part: 'deck' | 'guide', name: string, on: boolean) => (
    <form action={toggleDayOpen} className="flex items-center gap-3 px-5 py-3.5">
      <input type="hidden" name="slug" value={slug} />
      <input type="hidden" name="day" value={day} />
      <input type="hidden" name="part" value={part} />
      <input type="hidden" name="on" value={on ? '0' : '1'} />
      <span className="min-w-0 flex-1">
        <span className="block font-semibold text-ink">{name}</span>
        <span className="block text-xs text-ink-soft">{on ? '수업 링크를 받은 사람은 언제든 볼 수 있어요' : off}</span>
      </span>
      <Switch on={on} label={`${name} 공개`} />
    </form>
  );
  return (
    <section aria-labelledby="open-title" className="mt-6 overflow-hidden rounded-2xl border border-line-strong bg-paper">
      <h2 id="open-title" className="border-b border-line bg-gardenia px-5 py-3 text-sm font-bold text-ink">🔓 학생에게 자료 공개</h2>
      <div className="divide-y divide-line">
        {row('deck', '교안', deck)}
        {row('guide', '실습가이드와 추가 자료', guide)}
      </div>
      <p className="border-t border-line px-5 py-3 text-xs text-mute">웹교안 안에 실습가이드 장이 들어 있으면, 교안만 공개해도 그 장은 함께 보여요.</p>
    </section>
  );
}
