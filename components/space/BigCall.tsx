"use client";

// 마을 큰 알림 창(GAME-291, 2026-12-24 사용자 「게임 인원 모집하는것도 크게 띄워줘 … 모르고 넘어갈수없게 해줘, 전수조사」).
// 모집 · 신청 · 부르기 · 공지 · 받은 선물이 모두 이 창 하나를 쓴다. 열어 둔 퀴즈 · 상점 창보다 위에 뜨고(showModal),
// 답하거나 닫을 때까지 남고, 다른 탭을 보고 있으면 탭 제목이 깜박인다.
import { useEffect, useLayoutEffect, useRef, type ReactNode } from "react";
import { useTabAlert } from "./useTabAlert";

export interface BigAction { label: string; onClick: () => void; main?: boolean; disabled?: boolean }

export default function BigCall({ icon, face, title, children, tab, actions, onClose, seconds, error }: {
  icon?: string; /** 부른 사람 얼굴 */ face?: string; title: ReactNode; children?: ReactNode;
  /** 다른 탭을 볼 때 탭 제목에 뜰 글자 */ tab: string;
  actions: BigAction[]; /** ESC */ onClose: () => void;
  /** 이만큼 지나면 저절로 닫는다(시간이 지나면 뜻이 없는 알림만) */ seconds?: number; error?: string;
}) {
  const box = useRef<HTMLDialogElement>(null);
  const close = useRef(onClose);
  useEffect(() => { close.current = onClose; });
  useTabAlert(tab);
  // 채팅을 치던 Enter · 스페이스로 눌리지 않게 단추가 아니라 창에 초점을 둔다
  useLayoutEffect(() => { const d = box.current; if (d && !d.open) { d.showModal(); d.focus(); } return () => d?.close(); }, []);
  useEffect(() => { if (!seconds) return; const t = setTimeout(() => close.current(), seconds * 1000); return () => clearTimeout(t); }, [seconds]);
  return (
    <dialog ref={box} tabIndex={-1} role="alertdialog" aria-labelledby="big-call-title" onCancel={(e) => { e.preventDefault(); onClose(); }}
      onPointerDown={(e) => e.stopPropagation()} onKeyDown={(e) => e.stopPropagation()}
      className="m-auto max-h-[calc(100dvh-24px)] w-[min(460px,calc(100vw-24px))] overflow-y-auto rounded-[28px] border-[3px] border-mocha bg-paper px-6 pb-6 pt-7 text-center text-ink shadow-2xl outline-none [word-break:keep-all] backdrop:bg-ink/60">
      {face
        // eslint-disable-next-line @next/next/no-img-element
        ? <i className="mx-auto mb-3 block h-28 w-28 overflow-hidden rounded-full border-2 border-mocha bg-gardenia"><img src={face} alt="" draggable={false} className="h-full w-full origin-[50%_6%] scale-[1.5] object-cover object-top" /></i>
        : icon && <p aria-hidden="true" className="mb-2 text-6xl leading-tight">{icon}</p>}
      <h2 id="big-call-title" className="text-[clamp(22px,6vw,30px)] font-black leading-snug [overflow-wrap:anywhere]">{title}</h2>
      {children && <div className="mt-2 space-y-1 text-base leading-relaxed text-ink-soft [overflow-wrap:anywhere]">{children}</div>}
      {error && <p role="alert" className="mt-3 text-sm font-bold text-[#b3402f]">{error}</p>}
      <div className={`mt-6 grid gap-2.5 ${actions.length > 1 ? "grid-cols-2" : ""}`}>
        {actions.map((a) => <button key={a.label} type="button" disabled={a.disabled} onClick={a.onClick}
          className={`rounded-full px-4 py-3.5 text-lg font-extrabold disabled:opacity-50 ${a.main ? "bg-mocha text-paper" : "border border-line-strong bg-paper text-ink"}`}>{a.label}</button>)}
      </div>
    </dialog>
  );
}
