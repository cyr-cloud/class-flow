"use client";

// 상단 바의 발자국·레벨 (2026-12-02 회원 의견). 누르면 발자국 내역으로 간다.
// 화면을 옮길 때, 창으로 돌아올 때, 마을에서 발자국이 바뀌었을 때 다시 읽는다.
// 읽을 때 닿은 레벨의 캐릭터도 받고(조건표 v4), 레벨이 올랐거나 캐릭터를 얻었으면 창을 띄운다.
// 수업 화면(강사·학생)에서는 수업을 가리지 않게 창을 미뤘다가 다른 화면에서 띄운다.
// 새 칭호(GAME-220): 읽을 때(15초에 한 번까지) 칭호 목록도 보고, 이 브라우저에서 이 사람에게 아직 알리지 않은 칭호가 있으면 창을 띄운다.

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import LevelUpDialog from "@/components/LevelUpDialog";
import TitleGotDialog, { type GotTitle } from "@/components/TitleGotDialog";
import type { ShelfTitle } from "@/lib/space/titles";
import ZoneOpenDialog, { ZONE_INFO } from "@/components/ZoneOpenDialog";
import { tellProfileChanged } from "@/lib/characters/mine";
import type { LevelClaim, NewCharacter } from "@/lib/footprints/claim";
import { FOOTPRINTS_CHANGED } from "@/lib/footprints/changed";
import { levelOf, type Footprints } from "@/lib/footprints/level";
import { footprintsShared } from "@/lib/footprints/shared";

const SEEN = "classflow-seen-level";
const IN_CLASS = /^\/(student|teacher)(\/|$)/;
const readSeen = () => { try { return Number(localStorage.getItem(SEEN)) || 0; } catch { return 0; } };
const writeSeen = (n: number) => { try { localStorage.setItem(SEEN, String(n)); } catch { /* 이번에만 */ } };
// 이 브라우저에서 이미 알린 존. 기록이 없으면(처음) 원래 있던 오피스는 알린 것으로 친다 — 중세 왕국은 2026-12-03에 열려 가진 사람에게 한 번 알린다
const ZONES_SEEN = "classflow-seen-zones";
const readZones = (): string[] | null => { try { const v: unknown = JSON.parse(localStorage.getItem(ZONES_SEEN) ?? "null"); return Array.isArray(v) ? v.filter((x) => typeof x === "string") : null; } catch { return null; } };
const writeZones = (z: string[]) => { try { localStorage.setItem(ZONES_SEEN, JSON.stringify(z)); } catch { /* 이번에만 */ } };

// 이미 알린 칭호(사람마다). 기록이 없으면(처음) 지금 가진 칭호는 알린 것으로 친다 — 예전에 얻은 칭호를 한꺼번에 띄우지 않게
const TITLES_SEEN = "classflow-seen-titles:";
const readTitlesSeen = (who: string): string[] | null => { try { const v: unknown = JSON.parse(localStorage.getItem(TITLES_SEEN + who) ?? "null"); return Array.isArray(v) ? v.filter((x) => typeof x === "string") : null; } catch { return null; } };
const writeTitlesSeen = (who: string, ids: string[]) => { try { localStorage.setItem(TITLES_SEEN + who, JSON.stringify(ids)); } catch { /* 이번에만 */ } };
const TITLE_GAP_MS = 15_000;

export default function HeaderFootprints({ pathname, newTab }: { pathname: string; newTab: object }) {
  const [mine, setMine] = useState<Footprints | null>(null);
  const [show, setShow] = useState<{ level: number; up: boolean; got: NewCharacter[]; bonus: number } | null>(null);
  const [zones, setZones] = useState<string[]>([]);
  const [newTitles, setNewTitles] = useState<GotTitle[]>([]);
  const titlesAt = useRef(0);
  // 수업 화면에서 받은 캐릭터는 다른 화면으로 갈 때까지 들고 있는다
  const waiting = useRef<NewCharacter[]>([]);
  const waitingBonus = useRef(0);
  const lastLevel = useRef(0);
  useEffect(() => {
    let alive = true, busy = false;
    const checkTitles = () => {
      if (IN_CLASS.test(pathname) || Date.now() - titlesAt.current < TITLE_GAP_MS) return;
      titlesAt.current = Date.now();
      fetch("/api/space/titles", { method: "POST", headers: { "Content-Type": "application/json" }, body: "{}", cache: "no-store" })
        .then((r) => (r.ok ? r.json() : null))
        .then((d: { titles?: { list?: ShelfTitle[]; owner?: string } } | null) => {
          const list = d?.titles?.list, who = d?.titles?.owner;
          if (!alive || !Array.isArray(list) || typeof who !== "string") return;
          const got = list.filter((t): t is GotTitle => t.got);
          const seen = readTitlesSeen(who);
          const fresh = seen ? got.filter((t) => !seen.includes(t.id)) : [];
          if (fresh.length) setNewTitles((q) => [...q, ...fresh.filter((t) => !q.some((x) => x.id === t.id))]);
          writeTitlesSeen(who, [...new Set([...(seen ?? []), ...got.map((t) => t.id)])]);
        })
        .catch(() => { /* 다음에 다시 */ });
    };
    const load = () => {
      if (busy) return;
      busy = true;
      fetch("/api/space/level", { method: "POST", headers: { "Content-Type": "application/json" }, body: "{}", cache: "no-store" })
        .then((r) => (r.ok ? r.json() : null))
        .then((d: { footprints: Footprints | null; claim: LevelClaim | null; spaces?: string[] | null } | null) => {
          if (!alive || !d?.footprints) return;
          setMine(d.footprints);
          footprintsShared.set(d.footprints);
          const level = levelOf(d.footprints.earned).level, got = [...waiting.current, ...(d.claim?.got ?? [])], bonus = waitingBonus.current + (d.claim?.bonus ?? 0);
          // 레벨이 바뀌어도 알린다 — 마을이 새 입장권을 내서 다른 사람에게도 새 레벨이 보인다(2026-12-14)
          if (d.claim?.got.length || (lastLevel.current > 0 && level !== lastLevel.current)) tellProfileChanged();
          lastLevel.current = level;
          if (IN_CLASS.test(pathname)) { waiting.current = got; waitingBonus.current = bonus; return; }
          waiting.current = []; waitingBonus.current = 0;
          const seen = readSeen();
          // 처음 보는 브라우저는 지금 레벨을 기억만 한다(예전 레벨업을 한꺼번에 띄우지 않게)
          const up = seen > 0 && level > seen;
          if (up || got.length || bonus) setShow({ level, up, got, bonus });
          if (level !== seen) writeSeen(level);
          if (Array.isArray(d.spaces)) {
            const known = readZones() ?? d.spaces.filter((z) => z === "office");
            const fresh = d.spaces.filter((z) => !known.includes(z) && ZONE_INFO[z]);
            if (fresh.length) setZones((q) => [...q, ...fresh.filter((z) => !q.includes(z))]);
            writeZones([...new Set([...known, ...d.spaces])]);
          }
          checkTitles();
        })
        .catch(() => { /* 다음에 다시 */ })
        .finally(() => { busy = false; });
    };
    const back = () => { if (document.visibilityState === "visible") load(); };
    load();
    window.addEventListener(FOOTPRINTS_CHANGED, load);
    document.addEventListener("visibilitychange", back);
    return () => { alive = false; window.removeEventListener(FOOTPRINTS_CHANGED, load); document.removeEventListener("visibilitychange", back); };
  }, [pathname]);
  if (!mine) return null;
  const { level, exp, need, progress } = levelOf(mine.earned);
  return (
    <>
    {/* 창은 body에 붙인다. 마을에서는 상단 바가 display:none이라, 그 안에서 showModal 하면 창은 안 보이는데 화면만 막혀
        마우스가 안 먹었다(2026-12-14 사용자 「의뢰 게시판에서 보상받기 누른담에 마우스가 안먹는다」 — 보상으로 레벨이 오를 때) */}
    {show && createPortal(<LevelUpDialog level={show.level} up={show.up} got={show.got} bonus={show.bonus} earned={mine.earned} onClose={() => setShow(null)} />, document.body)}
    {/* 캐릭터 획득 창을 닫은 뒤에 존이 열린 창을 하나씩 */}
    {!show && zones[0] && createPortal(<ZoneOpenDialog key={zones[0]} zone={zones[0]} onClose={() => setZones((q) => q.slice(1))} />, document.body)}
    {/* 그다음에 새 칭호 창(GAME-220) */}
    {!show && !zones[0] && newTitles.length > 0 && createPortal(<TitleGotDialog titles={newTitles} onClose={() => setNewTitles([])} />, document.body)}
    <Link href="/me/footprints" {...newTab} aria-label={`레벨 ${level}, 경험치 ${need ? `${exp} / ${need}` : "최고"}, 발자국 ${mine.balance.toLocaleString()}개 · 발자국 내역과 레벨 올리는 법 보기`} title="발자국 내역 · 레벨 올리는 법"
      className="flex shrink-0 items-center gap-1.5 rounded-full bg-white/10 py-1 pl-1 pr-2.5 text-[13px] font-semibold text-white/90 transition-colors hover:bg-white/15 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-mocha">
      {/* 레벨 칸을 경험치만큼 채운다(2026-12-02 사용자 요청): 진한 부분 = 이번 레벨에서 쌓은 만큼. 넓은 화면에서는 숫자도 */}
      <span className="relative overflow-hidden rounded-full bg-white/15 px-2 py-0.5 text-[11.5px] font-bold text-white">
        <span aria-hidden="true" className="absolute inset-y-0 left-0 bg-mocha" style={{ width: `${Math.round(progress * 100)}%` }} />
        <span className="relative">Lv.{level}<span className="ml-1 hidden font-semibold text-white/75 tabular-nums sm:inline">{need ? `${exp}/${need}` : "MAX"}</span></span>
      </span>
      <span aria-hidden="true" className="grid h-5 w-5 place-items-center rounded-full bg-white text-[11px]">🐾</span>
      <span className="tabular-nums">{mine.balance.toLocaleString()}</span>
    </Link>
    </>
  );
}
