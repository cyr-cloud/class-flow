// CLS-106 내 수업 > 과정 > 「수업 채팅 기록」 탭. 서버에서 그린다.
// 날짜(차시)를 고르면 그날 실시간 수업 채팅을 시간순으로. 진행 중이면 위에 5초마다 새로 읽는 칸. 내려받기(csv · txt).
// 주강사는 차시마다 「학생에게 채팅 기록 공개」를 켜고 끈다(기본 끔). 읽기 권한은 DB 함수 day_chat_access가 정한다.
import Link from 'next/link';
import type { SupabaseClient } from '@supabase/supabase-js';
import { dayChatAccess, readDayLogs } from '@/lib/course/chatArchive';
import { mergeLogs } from '@/lib/course/chatLog';
import { setDayChatPublic } from '@/app/me/courses/chatActions';
import ChatLogList from './ChatLogList';
import LiveChatWatch from './LiveChatWatch';

type DayRow = { id: string; day: string; title: string; live_code: string | null; past_live_codes: string[] | null; chat_public?: boolean };

async function chatDays(client: SupabaseClient, courseId: string): Promise<{ days: DayRow[]; publicReady: boolean }> {
  const full = await client.from('class_days').select('id, day, title, live_code, past_live_codes, chat_public').eq('course_id', courseId).order('day');
  if (!full.error) return { days: (full.data ?? []) as DayRow[], publicReady: true };
  // 마이그레이션 전(chat_public 칸 없음): 공개 켜기만 숨긴다
  const base = await client.from('class_days').select('id, day, title, live_code, past_live_codes').eq('course_id', courseId).order('day');
  return { days: (base.data ?? []) as DayRow[], publicReady: false };
}

export default async function CourseChatArchive({ client, slug, courseId, canManage, chosen, today }: {
  client: SupabaseClient; slug: string; courseId: string; canManage: boolean; chosen: string | null; today: string;
}) {
  const { days: all, publicReady } = await chatDays(client, courseId);
  const days = all.filter((d) => d.live_code || (d.past_live_codes ?? []).length > 0);
  if (days.length === 0) return <p className="px-5 py-5 text-sm text-mute">아직 실시간 수업을 연 차시가 없어요. 수업을 열면 그날 채팅이 여기에 남아요.</p>;
  // 고른 날이 없으면: 오늘 수업 → 지난 수업 중 가장 최근 → 첫 차시
  const day = days.find((d) => d.id === chosen) ?? days.find((d) => d.day === today) ?? [...days].reverse().find((d) => d.day <= today) ?? days[0];
  const access = await dayChatAccess(client, day.id);
  const { logs, failed } = access ? await readDayLogs(access) : { logs: [], failed: 0 };
  const lines = mergeLogs(logs);
  const live = access?.codes.some((c) => c.live) ?? false;
  const href = (id: string) => `/me/courses/${slug}?tab=chat&chatDay=${id}`;

  return (
    <div className="grid gap-4 px-5 py-5">
      <nav aria-label="채팅 기록 날짜" className="flex flex-wrap gap-1.5">
        {days.map((d) => (
          <Link key={d.id} href={href(d.id)} aria-current={d.id === day.id ? 'page' : undefined}
            className={`rounded-full border px-3 py-1 text-xs tabular-nums ${d.id === day.id ? 'border-mocha bg-mocha text-white' : 'border-line-strong text-ink-soft hover:text-mocha'}`}>
            {d.day.slice(5).replace('-', '.')} {d.title}{d.chat_public ? ' · 공개' : ''}
          </Link>
        ))}
      </nav>

      <div className="flex flex-wrap items-center gap-2">
        <h3 className="mr-auto font-medium text-ink">{day.title} <span className="text-sm font-normal tabular-nums text-mute">{day.day}</span></h3>
        {access && (
          <>
            <a href={`/api/chat/day/${day.id}?format=csv`} className="rounded-full border border-line-strong px-3 py-1 text-xs text-ink hover:text-mocha" download>⬇ CSV 내려받기</a>
            <a href={`/api/chat/day/${day.id}?format=txt`} className="rounded-full border border-line-strong px-3 py-1 text-xs text-ink hover:text-mocha" download>⬇ TXT 내려받기</a>
          </>
        )}
      </div>

      {canManage && publicReady && (
        <form action={setDayChatPublic} className="flex flex-wrap items-center gap-2 rounded-xl bg-cream px-3 py-2 text-sm">
          <input type="hidden" name="slug" value={slug} />
          <input type="hidden" name="day_id" value={day.id} />
          <input type="hidden" name="on" value={day.chat_public ? '0' : '1'} />
          <span className="text-ink">학생에게 채팅 기록 공개: <b>{day.chat_public ? '켜짐' : '꺼짐'}</b></span>
          <span className="text-xs text-mute">켜면 이 과정 학생이 그날 차시 페이지에서 읽기 전용으로 봐요. 결석한 학생이 나중에 볼 때 써요.</span>
          <button className="ml-auto rounded-full border border-line-strong bg-paper px-3 py-1 text-xs text-ink hover:text-mocha">{day.chat_public ? '공개 끄기' : '공개 켜기'}</button>
        </form>
      )}

      {access?.staff && live && <LiveChatWatch dayId={day.id} />}

      {!access ? (
        <p className="text-sm text-mute">이 차시의 채팅 기록을 볼 수 없어요.</p>
      ) : (
        <>
          {failed > 0 && <p className="text-xs text-mocha-deep">채팅 서버에 닿지 못해 수업 {failed}개의 기록을 못 읽었어요. 잠시 뒤 새로고침해 주세요.</p>}
          {logs.some((l) => l.cut) && <p className="text-xs text-mute">기록이 길어 앞부분 일부는 빠졌을 수 있어요.</p>}
          <p className="text-xs text-mute">{live ? '지금까지 남은 채팅' : '그날 남은 채팅'} {lines.length}개 · 시간순 · 1년 동안 보관돼요.</p>
          <ChatLogList lines={lines} />
        </>
      )}
    </div>
  );
}
