// 교시(CLS-137, 2026-12-30 강사 의견 「교안을 1~8교시까지 나눠서 진행했는데 매 교시마다 새로 업로드해야 하는 게 불편했어요」).
//
// 섹션마다 자료·응답·결과물·판서를 따로 저장한다. 섹션을 바꿀 때 기록을 옮기지 않고 「지금은 몇 섹션」만 바꾼다.
// - 섹션 1은 원래 수업 그대로(session:<코드>) — 섹션을 쓰지 않는 수업은 저장 방식이 하나도 바뀌지 않는다
// - 섹션 2부터는 session:<코드>--<번호><임의 글자>
// - 학생은 늘 /student/<코드>로 들어오고, 서버가 지금 섹션으로 이어 준다
// - <코드>--own은 「섹션 1을 콕 집어」 부르는 이름(지금 다른 섹션이어도 섹션 1을 연다)

export const SEP = "--";
const OWN = `${SEP}own`;
/** 실습 발자국 번호(lab:장)가 네 자리라 섹션 번호는 0~9 */
export const MAX_PERIODS = 10;
/** 바뀐 번호 앞자리 — 섹션이 바뀌면 자료가 달라져도 번호가 늘 커진다 */
const STEP = 10_000_000;

export interface PeriodMeta {
  id: string;
  label: string;
  name: string | null;
  slides: number;
  /** 학생에게 처음 연 때. null이면 아직 준비 중 — 학생에게 보이지 않는다 */
  openedAt: number | null;
  /** 다른 섹션으로 넘어갈 때 적어 둔 이름별 참여 점수 — 하루 랭킹을 이어 세려고 */
  scores?: Record<string, number>;
}
/** 화면에 내려가는 섹션 한 줄 */
export interface PeriodRow { id: string; label: string; name: string | null; slides: number; opened: boolean; current: boolean }

export const parentOf = (id: string) => id.split(SEP)[0];
export const isPeriod = (id: string) => id.includes(SEP);
export const ownPeriod = (parent: string) => `${parent}${OWN}`;
/** 파일·백업·변환 기록에 쓰는 진짜 저장 이름 */
export const storeIdOf = (id: string) => (id.endsWith(OWN) ? id.slice(0, -OWN.length) : id);
export const periodNumber = (id: string) => (id.endsWith(OWN) || !isPeriod(id) ? 0 : Number(id.split(SEP)[1]?.[0]) || 0);
export const viewRevision = (switchNo: number | undefined, revision: number) => (switchNo ?? 0) * STEP + revision;

export function cleanLabel(raw: unknown): string {
  const label = typeof raw === "string" ? raw.normalize("NFKC").replace(/\s+/g, " ").trim() : "";
  if (!label || label.length > 20 || /[\u0000-\u001f]/.test(label)) throw new Error("섹션 이름은 1~20자로 적어 주세요.");
  return label;
}

/** 비어 있는 가장 작은 번호(1~9) */
export function nextNumber(periods: PeriodMeta[]): number {
  const used = new Set(periods.map((p) => periodNumber(p.id)));
  for (let n = 1; n < MAX_PERIODS; n += 1) if (!used.has(n)) return n;
  throw new Error(`섹션은 ${MAX_PERIODS}개까지 만들 수 있어요.`);
}

/** 다른 섹션에서 모은 점수(지금 보는 섹션은 빼고) */
export function otherScores(periods: PeriodMeta[] | undefined, except: string): Record<string, number> {
  const sum: Record<string, number> = Object.create(null);
  for (const p of periods ?? []) if (p.id !== except) for (const [name, n] of Object.entries(p.scores ?? {})) sum[name] = (sum[name] ?? 0) + n;
  return sum;
}
