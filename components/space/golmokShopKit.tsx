"use client";

// 골목 가게 창(GolmokShop · GolmokTidy)이 같이 쓰는 것: 자료 모양 · 서버 부르기 · 버튼 모양 · 표
import type { GolmokShopId } from "@/lib/space/golmok";
import type { ChartSpec } from "./DataChart";

export type Cell = string | number;
export interface Filter { label: string; col: number; op: "=" | ">=" | "<"; val: Cell; group: string }
export interface Data { cols: string[]; rows: Cell[][]; step?: number; max?: number; unit?: string; come?: number; filters?: Filter[]; sorts?: { label: string; col: number; dir: 1 | -1 }[]; money?: number; charts?: ChartSpec[];
  /** 서점 · 정비소: 고르는 규칙과 버튼 말 */ rule?: string; word?: string;
  /** 탐정 · 퍼즐: 표를 만드는 SQL · [표, 칸, 우리말] */ db?: string; tables?: [string, string, string][];
  /** 탐정: 사건 이름 · 이야기 · 시작 쿼리 · 힌트 둘 */ title?: string; intro?: string; start?: number | string; hints?: string[];
  /** 뽑기(SQL 빈칸): 빈칸(____)이 있는 쿼리와 보기 넷 */ sql?: string; options?: string[];
  /** 퍼즐: 조각 · 손님이 원하는 표 · 칸 이름 · 안 쓰는 조각 수 */ tray?: string[]; want?: Cell[][]; heads?: string[]; extra?: number;
  /** 식당: [메뉴 번호, 그릇] · [번호, 메뉴, 한 그릇에 드는 양] */ orders?: [number, number][]; recipe?: [number, string, number][]; ing?: string; /** 식당: 재료의 양이 아닌 것을 물을 때의 칸 이름(봉지 · 메뉴 번호 · 그릇) */ goal?: string }
export interface Item { slot: number; id: string; topic: string; ask: string; data: Data; pick?: number; correct?: boolean; gained?: number; lo?: number; hi?: number; mark?: number[]; note?: string; why?: string; tip?: string; won?: number;
  /** 서점 · 정비소: 처음 틀렸을 때 고른 줄(비트 합)과 힌트 */ first?: number; hint?: "more" | "less" | "both"; again?: boolean; notes?: string[] | null }
export interface Shop { day: string; reward: number; items: Item[]; practice: Item | null; who?: { name: string; image: string } }

export async function call(shop: GolmokShopId | "blank", body: Record<string, unknown>) {
  const r = await fetch("/api/space/golmokshop", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ shop, ...body }) });
  const j = await r.json().catch(() => null);
  if (!r.ok) throw new Error(j?.message ?? "잠시 뒤 다시 해 주세요.");
  return j;
}

export const pill = (on: boolean) => `rounded-full border px-3 py-1.5 text-sm ${on ? "border-ink bg-ink font-bold text-paper" : "border-line-strong bg-paper text-ink-soft"} disabled:cursor-default`;
export const label = "mt-4 text-xs font-bold text-mocha-deep";
export const go = "mt-4 w-full rounded-full bg-ink px-4 py-2.5 font-bold text-paper disabled:opacity-40";

export function Table({ data, rows, mark = [], pick, onPick }: { data: Data; rows: { cells: Cell[]; no: number }[]; mark?: number[]; pick?: number | null; onPick?: (no: number) => void }) {
  return (
    <div className="mt-2 overflow-x-auto">
      <table className="w-full border-collapse text-sm">
        <thead><tr>{data.cols.map((c, i) => <th key={i} scope="col" className={`whitespace-nowrap border-b border-line px-2 py-1 text-xs text-mute ${i ? "text-right" : "text-left"}`}>{c}</th>)}</tr></thead>
        <tbody>{rows.map((r) => (
          <tr key={r.no} className={`${mark.includes(r.no) ? "bg-tendril/20 font-bold" : pick === r.no ? "bg-mocha-tint font-bold" : ""} ${onPick ? "cursor-pointer hover:bg-cream" : ""}`}
            tabIndex={onPick ? 0 : undefined} aria-selected={onPick ? pick === r.no : undefined} onClick={onPick && (() => onPick(r.no))} onKeyDown={onPick && ((e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); onPick(r.no); } })}>
            {r.cells.map((c, i) => <td key={i} className={`whitespace-nowrap border-b border-line px-2 py-1.5 ${i ? "text-right" : "text-left"}`}>{typeof c === "number" ? `${c.toLocaleString()}${data.money === i ? "원" : ""}` : c}</td>)}
          </tr>))}</tbody>
      </table>
    </div>
  );
}
