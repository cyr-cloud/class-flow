'use client';
// 주간 랭킹 표와 선물 줄 사람 고르기 (CLS-147). 기프티콘은 강사가 직접 보낸다. 여기서는 명단과 축하 문구만 만든다
import Link from 'next/link';
import { useState } from 'react';
import type { PersonRow, TeamRow } from '@/lib/course/weekRanking';
import { drawHref } from './DayRewardBox';

interface Props {
  board: string; title: string; week: string;
  people: PersonRow[]; teams: TeamRow[]; unmatched: string[];
  /** 팀을 어디서 가져왔나: 「중간 프로젝트」 팀 또는 학생 정보 표 */
  teamSource: string; hasRoster: boolean; rosterHref: string;
}

const MEDAL = ['🥇', '🥈', '🥉'];
const pill = (on: boolean) => `rounded-full border px-4 py-1.5 text-sm font-medium ${on ? 'border-ink bg-ink text-white' : 'border-line-strong text-ink'}`;

export default function WeekRankBox({ board, title, week, people, teams, unmatched, teamSource, hasRoster, rosterHref }: Props) {
  const [by, setBy] = useState<'person' | 'team'>('person');
  const [top, setTop] = useState(3);
  const [copied, setCopied] = useState(false);
  const rows = by === 'person' ? people : teams.filter((t) => t.total > 0);
  const winners = rows.filter((r) => r.rank <= top);
  const members = by === 'person' ? winners.map((w) => w.name) : people.filter((p) => winners.some((w) => w.name === p.team)).map((p) => p.name);
  const pick = (fn: () => void) => { fn(); setCopied(false); };
  const message = `🎉 ${week} 참여 랭킹\n${winners.map((w) => `${MEDAL[w.rank - 1]} ${w.rank}등 ${w.name}`).join('\n')}\n한 주 동안 열심히 참여해 주셔서 고마워요. 선물은 따로 보내 드릴게요!`;
  const cell = 'px-3 py-2 text-right tabular-nums';
  return (
    <>
      <div role="group" aria-label="랭킹 종류" className="mt-4 flex flex-wrap gap-2">
        <button type="button" aria-pressed={by === 'person'} onClick={() => pick(() => setBy('person'))} className={pill(by === 'person')}>개인</button>
        <button type="button" aria-pressed={by === 'team'} onClick={() => pick(() => setBy('team'))} className={pill(by === 'team')}>팀</button>
      </div>

      {by === 'team' && !hasRoster ? (
        <p className="mt-4 rounded-2xl bg-gardenia px-5 py-4 text-sm leading-relaxed text-ink">팀 랭킹은 그 주에 열린 팀 프로젝트의 팀으로 만들어요. 팀 프로젝트가 없으면 「학생 정보」 표의 조를 봐요. 표에는 첫 줄에 「조」와 「이름」 칸을 적어 주세요. <Link href={rosterHref} className="font-semibold text-mocha underline underline-offset-2">학생 정보 적으러 가기</Link></p>
      ) : rows.length === 0 ? (
        <p className="mt-4 text-sm text-ink-soft">이 주에는 점수가 있는 {by === 'person' ? '학생' : '팀'}이 아직 없어요.</p>
      ) : (
        <>
          <div className="mt-4 overflow-x-auto rounded-2xl border border-line">
            <table className="w-full text-[15px]">
              <thead>
                <tr className="bg-cream text-xs text-mute">
                  <th scope="col" className="px-3 py-2 text-left font-normal">등수</th>
                  <th scope="col" className="px-3 py-2 text-left font-normal">{by === 'person' ? '이름' : '팀'}</th>
                  {by === 'person'
                    ? <><th scope="col" className="px-3 py-2 text-left font-normal">팀</th><th scope="col" className="px-3 py-2 text-right font-normal">참여한 날</th><th scope="col" className="px-3 py-2 text-right font-normal">점수</th></>
                    : <><th scope="col" className="px-3 py-2 text-right font-normal">참여</th><th scope="col" className="px-3 py-2 text-right font-normal">합계</th><th scope="col" className="px-3 py-2 text-right font-normal">한 사람 평균</th></>}
                </tr>
              </thead>
              <tbody>
                {by === 'person' ? people.map((p) => (
                  <tr key={p.name} className={`border-t border-line ${p.rank <= top ? 'bg-gardenia font-semibold' : ''}`}>
                    <td className="whitespace-nowrap px-3 py-2 tabular-nums">{MEDAL[p.rank - 1] ?? ''} {p.rank}등</td>
                    <th scope="row" className="px-3 py-2 text-left font-[inherit] text-ink">{p.name}</th>
                    <td className="px-3 py-2 text-ink-soft">{p.team || '없음'}</td>
                    <td className={cell}>{p.days}일</td>
                    <td className={`${cell} text-ink`}>{p.score}점</td>
                  </tr>
                )) : teams.filter((t) => t.total > 0).map((t) => (
                  <tr key={t.name} className={`border-t border-line ${t.rank <= top ? 'bg-gardenia font-semibold' : ''}`}>
                    <td className="whitespace-nowrap px-3 py-2 tabular-nums">{MEDAL[t.rank - 1] ?? ''} {t.rank}등</td>
                    <th scope="row" className="px-3 py-2 text-left font-[inherit] text-ink">{t.name}</th>
                    <td className={cell}>{t.joined}/{t.members}명</td>
                    <td className={cell}>{t.total}점</td>
                    <td className={`${cell} text-ink`}>{t.average}점</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {by === 'team' && <p className="mt-2 text-xs text-mute">{teamSource}을 기준으로, 팀마다 인원이 달라서 합계를 팀 인원으로 나눈 평균으로 순위를 정해요.</p>}
          {unmatched.length > 0 && <p className="mt-2 break-keep text-sm text-ink-soft">{teamSource}에서 찾지 못한 이름: <b className="text-ink">{unmatched.join(', ')}</b>. 팀 점수에는 들어가지 않아요.</p>}

          <section aria-labelledby="week-gift" className="mt-5 rounded-2xl border border-line-strong px-5 py-4">
            <h3 id="week-gift" className="font-bold text-ink">🎁 선물 줄 {by === 'person' ? '사람' : '팀'}</h3>
            <div role="group" aria-label="몇 등까지" className="mt-3 flex flex-wrap items-center gap-2">
              {[1, 2, 3].map((n) => <button key={n} type="button" aria-pressed={top === n} onClick={() => pick(() => setTop(n))} className={pill(top === n)}>{n === 1 ? '1등만' : `${n}등까지`}</button>)}
              <span className="text-sm text-ink-soft">{winners.length}{by === 'person' ? '명' : '팀'}{winners.length > top ? ', 동점이라 같이 들어가요' : ''}</span>
            </div>
            <p className="mt-3 break-keep text-[15px] text-ink">{winners.map((w) => w.name).join(', ')}{by === 'team' && members.length > 0 && <span className="text-sm text-ink-soft"> ({members.join(', ')})</span>}</p>
            <div className="mt-4 flex flex-wrap gap-2">
              <button type="button" onClick={() => void navigator.clipboard.writeText(message).then(() => setCopied(true), () => setCopied(false))} className="rounded-full bg-ink px-5 py-2.5 text-sm font-semibold text-white hover:bg-mocha-deep">{copied ? '복사했어요' : '축하 문구 복사'}</button>
              {members.length > 0 && <a href={drawHref(`${board}-${by}-top${top}`, `${title} ${week}`, members)} target="_blank" rel="noopener" className="rounded-full border border-line-strong px-5 py-2.5 text-sm font-medium text-ink hover:border-mocha hover:text-mocha">{members.length}명으로 뽑기판 열기 ↗</a>}
            </div>
            <p className="mt-3 text-xs text-mute">기프티콘은 강사님이 직접 보내요. 학생 화면에는 이 랭킹이 나오지 않아요.</p>
          </section>
        </>
      )}
    </>
  );
}
