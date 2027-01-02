// 문제 종류 스티커(PRAC-45, 2026-12-24 사용자 「각 문제 옆에 어떤 문제인지 종류도 표기해주면 좋을듯, 스티커같은걸로」). 목차와 문제 제목 옆에 같은 것을 붙인다.
import { kindName, type BankKind, type FixMode, type MatchMode } from "@/lib/practice/tree";

const TONE: Record<string, string> = {
  객관식: "bg-cornflower-tint text-cornflower-deep", 단답형: "bg-mocha text-white", 순서형: "bg-gardenia text-ink", 연결형: "bg-viola-tint text-viola-deep",
  분류형: "bg-rosetan-tint text-rosetan-deep", OX형: "bg-tendril/25 text-ink", 오류형: "bg-[#fdecea] text-[#b3261e]", 코드형: "bg-ink text-paper",
  // 코드 고치기(PRAC-48): 읽고 고치기, 깨진 것 고치기, 하나 덧붙이기
  수정형: "bg-cornflower-deep text-white", 버그형: "bg-rosetan-deep text-white", 추가형: "bg-tendril-deep text-white",
};

export default function KindSticker({ kind, mode, big = false }: { kind: BankKind; mode?: MatchMode | FixMode; big?: boolean }) {
  const name = kindName(kind, mode);
  if (!name) return null;
  return <span className={`inline-block shrink-0 whitespace-nowrap rounded-md text-center font-bold ${big ? "px-2.5 py-1 text-xs" : "w-[2.9rem] py-0.5 text-[10px] leading-tight"} ${TONE[name]}`}>{name}</span>;
}
