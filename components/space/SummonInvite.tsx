"use client";

// 내 옆으로 부르기(GAME-158 · 2026-12-11 사용자 「반대로 해당 캐릭터 내가 있는곳으로 부르기 도 만들어줘, 대신 상대가 수락해야 오는걸로」).
// 받은 부르기. 화면 가운데 큰 창(BigCall)으로 뜨고, 부른 지 1분이 지나면 사라진다(마을 서버도 1분 뒤 답을 받지 않는다)
import { useEffect, useRef, useState } from "react";
import BigCall from "./BigCall";

export const SUMMON_WAIT = 60_000;

export default function SummonInvite({ name, face, cave, at, answer, onClose }: { name: string; face?: string; /** 동굴 보스 부르기(GAME-228) */ cave?: boolean; /** 부른 시각 */ at: number; answer: (yes: boolean) => Promise<{ ok: boolean; error?: string }>; onClose: () => void }) {
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const close = useRef(onClose);
  useEffect(() => { close.current = onClose; });
  useEffect(() => { const t = setTimeout(() => close.current(), Math.max(0, at + SUMMON_WAIT - Date.now())); return () => clearTimeout(t); }, [at]);
  const reply = async (yes: boolean) => {
    if (busy) return;
    setBusy(true);
    const r = await answer(yes);
    if (r.ok || !yes) { onClose(); return; }
    setMessage(r.error ?? "가지 못했어요.");
    setBusy(false);
  };
  return (
    <BigCall face={face} icon={cave ? "🕳️" : "📣"} tab={`📣 ${name}님이 불러요`} title={cave ? <>{name}님이 동굴 보스에 같이 가재요</> : <>📣 {name}님이 불러요</>} error={message} onClose={() => void reply(false)}
      actions={[{ label: "거절", disabled: busy, onClick: () => void reply(false) }, { label: "수락", main: true, disabled: busy, onClick: () => void reply(true) }]}>
      <p>{cave ? "수락하면 판타지 모험대 동굴 입구로 바로 가서 동굴에 들어가요." : `수락하면 ${name}님 옆으로 바로 이동해요.`}</p>
    </BigCall>
  );
}
