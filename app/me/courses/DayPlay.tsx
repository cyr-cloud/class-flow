// 강사 차시 화면의 「레크레이션」 칸 (CLS-148)
import type { SupabaseClient } from '@supabase/supabase-js';
import Link from 'next/link';
import { cleanPlan, type PlayPlan } from '@/lib/play/model';
import { dayPlay } from '@/lib/play/store';
import { startPlay } from './playActions';
import { PlayForm } from './PlayForm';

export async function DayPlay({ client, slug, day }: { client: SupabaseClient; slug: string; day: { id: string; day: string } }) {
  const [{ data, error }, live] = await Promise.all([client.from('class_day_recreations').select('plan').eq('day_id', day.id).maybeSingle(), dayPlay(day.id).catch(() => null)]);
  if (error) return null; // 표를 아직 만들지 않은 곳에서는 이 칸만 빠진다
  const saved = data ? cleanPlan(data.plan) : null, plan: PlayPlan = saved?.ok ? saved.plan : { teams: 10, size: 4, items: [], guide: null };
  const pill = 'rounded-full px-5 py-2.5 text-sm font-semibold';
  return (
    <section id="play" aria-labelledby="play-title" className="mt-6 rounded-2xl border border-line-strong bg-paper px-5 py-5">
      <h2 id="play-title" className="text-sm font-bold text-ink">🎮 레크레이션</h2>
      <p className="mt-1 text-sm text-ink-soft">수업과 따로 여는 팀 게임이에요. 오피스에서 해도 되고, 큰 화면을 띄우고 학생이 휴대폰으로 들어와도 돼요. 학생에게는 시작하기 전까지 안 보여요.</p>
      {plan.items.length > 0 && (
        <div className="mt-4 flex flex-wrap items-center gap-2 rounded-2xl bg-gardenia px-4 py-3">
          <p className="mr-auto text-sm font-semibold text-ink">{live ? `🔴 진행 중이에요. 코드 ${live}` : plan.items.map((i, n) => `${n + 1}. ${i.title}`).join(', ')}</p>
          {live ? <Link href={`/me/courses/${slug}/d/${day.day}/play`} className={`${pill} bg-ink text-white hover:bg-mocha-deep`}>강사 화면 열기 →</Link> : (
            <form action={startPlay} className="flex flex-wrap gap-2">
              <input type="hidden" name="slug" value={slug} /><input type="hidden" name="day" value={day.day} />
              <button name="where" value="office" className={`${pill} bg-ink text-white hover:bg-mocha-deep`}>🏢 오피스에서 시작</button>
              <button name="where" value="deck" className={`${pill} border border-line-strong bg-paper text-ink hover:border-mocha`}>📽️ 덱으로 시작</button>
            </form>
          )}
        </div>
      )}
      <PlayForm key={JSON.stringify(plan)} slug={slug} day={day.day} initial={plan} />
    </section>
  );
}
