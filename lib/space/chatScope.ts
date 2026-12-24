// 채팅 보낼 범위(CLS-105, 2026-12-24 사용자 「팀구역마다 채팅할수있게 하면 너무 불편한거같아서 채팅창에서 전체/팀/귓속말채팅을 고를수 있게 해줘, 드롭다운으로」).
// 입력창 옆 드롭다운: 전체(지금 있는 곳) · 팀(내 팀원만, 어느 장소에 있든) · 귓속말(고른 한 사람).
// 누가 받는지는 마을 서버(chat-server/space.mjs의 say · say:team · whisper)가 정한다. 여기는 화면에 보일 글자만 만든다.

export type ChatScope = "all" | "team" | "whisper";

export interface ScopeOption { value: ChatScope; label: string; disabled: boolean; /** 고를 수 없을 때 이유(드롭다운 title · 안내) */ reason?: string }

/** 팀이 없으면 「팀」을 고를 수 없다. 이유를 같이 준다 */
export const NO_TEAM = "아직 팀이 없어요. 팀에 들어가면 팀 채팅을 쓸 수 있어요.";

export function scopeOptions(p: { hasTeam: boolean }): ScopeOption[] {
  return [
    { value: "all", label: "전체", disabled: false },
    { value: "team", label: p.hasTeam ? "팀" : "팀 (팀 없음)", disabled: !p.hasTeam, ...(p.hasTeam ? {} : { reason: NO_TEAM }) },
    { value: "whisper", label: "귓속말", disabled: false },
  ];
}

/** 귓속말 받을 사람 고르기: 지금 이 마을(방)에 접속한 사람 중 나와 차단한 사람을 뺀다. 이름 순 */
export function whisperCandidates<T extends { pid: string; name: string }>(people: readonly T[], me: string | null, muted: ReadonlySet<string>): T[] {
  return people.filter((p) => p.pid !== me && !muted.has(p.name)).sort((a, b) => a.name.localeCompare(b.name, "ko"));
}

export interface TaggedLine { zone?: string; team?: boolean; teamName?: string; whisper?: { name: string; out?: boolean } }

/** 대화 기록 앞 머리표: [팀] · [귓속말 → 이름](내가 보낸 것) · [이름 → 나](받은 것) · [회의실](칸막이 구역) */
export function lineTag(l: TaggedLine): { text: string; kind: "team" | "whisper" | "zone"; title: string } | null {
  if (l.whisper) return l.whisper.out
    ? { text: `[귓속말 → ${l.whisper.name}]`, kind: "whisper", title: "두 사람에게만 간 귓속말" }
    : { text: `[${l.whisper.name} → 나]`, kind: "whisper", title: "두 사람에게만 간 귓속말" };
  // 강사 화면에는 어느 팀 말인지 [2팀]처럼(CLS-105b)
  if (l.team) return l.teamName ? { text: `[${l.teamName}]`, kind: "team", title: `${l.teamName} 팀 채팅` } : { text: "[팀]", kind: "team", title: "우리 팀원과 강사님 · 운영진에게만 간 말" };
  if (l.zone) return { text: `[${l.zone}]`, kind: "zone", title: `${l.zone} 사람에게만 간 말` };
  return null;
}

/** 입력창 안내 글자: 고른 범위에 따라 누가 보는지 말해 준다. 전체는 장소마다 다르니 그대로 받는다 */
export function scopePlaceholder(scope: ChatScope, p: { whisperName?: string | null; allText: string }): string {
  if (scope === "whisper") return p.whisperName ? `${p.whisperName}님에게만 보여요` : "귓속말 받을 사람을 먼저 골라 주세요";
  if (scope === "team") return "우리 팀원에게만 보여요 · 강사님과 운영진도 볼 수 있어요";
  return p.allText;
}
