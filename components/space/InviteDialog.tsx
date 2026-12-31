"use client";

// 마을의 「친구 초대」 창 (GAL-17, 2026-12-31 사용자 「마을 안에서도 잘 보이는곳에 넣어줘」). 위쪽 줄 버튼과 출석 달력에서 연다.

import { useEffect, useRef, useState } from "react";
import { InviteBody } from "@/components/me/InviteCard";
import { loadMyInvite } from "@/lib/invite/actions";
import type { MyInvite } from "@/lib/invite/model";
import styles from "./Quiz.module.css";

export default function InviteDialog({ onClose, load = loadMyInvite }: { onClose: () => void; load?: () => Promise<MyInvite | null> }) {
  const ref = useRef<HTMLDialogElement>(null), loader = useRef(load);
  const [invite, setInvite] = useState<MyInvite | null | undefined>(undefined);
  useEffect(() => { if (!ref.current?.open) ref.current?.showModal(); }, []);
  useEffect(() => {
    let alive = true;
    loader.current().then((v) => { if (alive) setInvite(v); }, () => { if (alive) setInvite(null); });
    return () => { alive = false; };
  }, []);
  return (
    <dialog ref={ref} className={styles.stamp} aria-label="친구 초대" onClose={onClose} onPointerDown={(e) => { e.stopPropagation(); if (e.target === ref.current) ref.current?.close(); }}>
      <div className={styles.stampTop}>
        <h2>친구 초대하고 둘 다 발자국 받기</h2>
        <button type="button" aria-label="닫기" onClick={() => ref.current?.close()}>✕</button>
      </div>
      {invite ? <InviteBody invite={invite} /> : <p role="status" className="py-6 text-center text-sm text-ink-soft">{invite === undefined ? "불러오는 중…" : "초대 링크를 불러오지 못했어요. 잠시 뒤 다시 열어 주세요."}</p>}
    </dialog>
  );
}
