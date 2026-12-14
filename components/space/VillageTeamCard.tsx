"use client";

// 마을 왼쪽에 늘 보이는 팀 카드 (2026-12-14 사용자 「겹쳐져있는데 팀버튼이 — 왼쪽으로 보내고 팀 목록을 같이 보여주는게 좋지않나」).
// 오른쪽 도구 묶음의 「👥 팀」 버튼을 대신한다. 팀원 이름·팀장·지금 같은 마을에 있는지를 보여 주고, 누르면 팀 창(VillageTeamDialog)이 열린다.

import type { TeamState } from "@/lib/space/villageTeam";
import styles from "./SpaceRoom.module.css";

const SHOW = 10; // 팀은 10명까지(2026-12-14 사용자 「팀은 10명 제한으로 두자」)

export default function VillageTeamCard({ state, invites, online, onOpen }: {
  state: TeamState | null; invites: number; online: (name: string) => boolean; onOpen: () => void;
}) {
  const team = state?.team ?? null;
  const members = team?.members ?? [];
  const here = members.filter((m) => online(m.name)).length;
  return (
    <button type="button" className={styles.teamCard} aria-haspopup="dialog" onClick={onOpen}
      aria-label={team ? `팀 ${team.name} · ${members.length}명 중 ${here}명 접속${invites ? ` · 받은 초대 ${invites}건` : ""}` : invites ? `팀 · 받은 초대 ${invites}건` : "팀"}
      onPointerDown={(e) => e.stopPropagation()} onKeyDown={(e) => { if (e.key === " " || e.key === "Enter") e.stopPropagation(); }}>
      <span className={styles.teamCardHead}>
        <span aria-hidden="true">👥</span>
        <b>{team ? team.name : "팀"}</b>
        {team && <small>{here}/{members.length}명</small>}
        {invites > 0 && <em>초대 {invites}</em>}
      </span>
      {team ? (
        <ul>
          {members.slice(0, SHOW).map((m, i) => (
            <li key={i} data-on={online(m.name) || undefined}>
              <i aria-hidden="true" />
              <span>{m.name}</span>
              {m.me && <small>나</small>}
              {m.leader && <small className={styles.teamLeader}>팀장</small>}
            </li>
          ))}
          {members.length > SHOW && <li className={styles.teamMore}>+{members.length - SHOW}명 더</li>}
        </ul>
      ) : (
        <span className={styles.teamCardHint}>캐릭터를 눌러 팀에 초대해요</span>
      )}
    </button>
  );
}
