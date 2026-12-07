// 이 브라우저에서 학생으로 참여한 수업 목록 (2026-11-25, 「내 강의실」 v1.5 준비).
//
// 로그인하지 않고 참여한 학생도 나중에 같은 브라우저로 로그인하면
// "이 브라우저에서 참여한 수업"을 내 강의실로 가져올 수 있게, 참여할 때마다 여기에 남긴다.
// 서버로는 보내지 않는다 — 이 브라우저의 localStorage에만 있다.
// responderIds는 퀴즈 응답·제출물에 붙는 탭 식별자(sessionStorage)라, 나중에 내 기록을 이어 붙일 때 쓴다.

export const JOINED_KEY = "classflow:joined";
export const MAX_CLASSES = 200;
export const MAX_RESPONDERS = 20;

export interface JoinedClass {
  code: string;
  title: string;
  firstAt: string; // ISO
  lastAt: string; // ISO
  responderIds: string[];
  name?: string; // 채팅에 쓴 이름(있으면)
}

export interface JoinInput {
  code: string;
  title: string;
  responderId: string;
  name?: string;
  now: Date;
}

const clip = (s: string, n: number) => s.trim().slice(0, n);

// 저장된 값을 믿지 않고 모양이 맞는 항목만 남긴다.
export function parseJoined(raw: string | null): JoinedClass[] {
  if (!raw) return [];
  try {
    const data = JSON.parse(raw);
    const list: unknown[] = Array.isArray(data?.classes) ? data.classes : [];
    return list
      .filter((c): c is JoinedClass => {
        const v = c as JoinedClass;
        return !!v && typeof v.code === "string" && !!v.code && typeof v.title === "string"
          && typeof v.firstAt === "string" && typeof v.lastAt === "string" && Array.isArray(v.responderIds);
      })
      .map((c) => ({
        code: c.code,
        title: c.title,
        firstAt: c.firstAt,
        lastAt: c.lastAt,
        responderIds: c.responderIds.filter((r) => typeof r === "string" && !!r).slice(-MAX_RESPONDERS),
        ...(typeof c.name === "string" && c.name ? { name: c.name } : {}),
      }))
      .slice(0, MAX_CLASSES);
  } catch {
    return [];
  }
}

export function serializeJoined(list: JoinedClass[]): string {
  return JSON.stringify({ v: 1, classes: list });
}

// 참여 한 번을 목록에 얹는다. 같은 수업이면 갱신해서 맨 앞으로, 처음이면 새로 넣는다.
export function recordJoin(list: JoinedClass[], input: JoinInput): JoinedClass[] {
  const code = clip(input.code, 64);
  if (!code || !input.responderId) return list;
  const now = input.now.toISOString();
  const title = clip(input.title, 120);
  const name = input.name ? clip(input.name, 30) : "";
  const old = list.find((c) => c.code === code);
  const responderIds = old
    ? [...old.responderIds.filter((r) => r !== input.responderId), input.responderId].slice(-MAX_RESPONDERS)
    : [input.responderId];
  const next: JoinedClass = {
    code,
    title: title || old?.title || "",
    firstAt: old?.firstAt ?? now,
    lastAt: now,
    responderIds,
    ...(name || old?.name ? { name: name || old?.name } : {}),
  };
  return [next, ...list.filter((c) => c.code !== code)].slice(0, MAX_CLASSES);
}

// 브라우저에서 호출. 시크릿 모드·저장 공간 부족 등은 조용히 넘어간다(수업 참여를 막지 않는다).
export function rememberJoinedClass(input: Omit<JoinInput, "now">): void {
  try {
    const current = parseJoined(window.localStorage.getItem(JOINED_KEY));
    window.localStorage.setItem(JOINED_KEY, serializeJoined(recordJoin(current, { ...input, now: new Date() })));
  } catch {
    /* 무시 */
  }
}

export function readJoinedClasses(): JoinedClass[] {
  try {
    return parseJoined(window.localStorage.getItem(JOINED_KEY));
  } catch {
    return [];
  }
}

// 「내 강의실」에서 학생이 직접 지운다(LEGAL-23 — 내 참여 기록은 내가 지울 수 있게).
export function removeJoined(list: JoinedClass[], code: string): JoinedClass[] {
  return list.filter((c) => c.code !== code);
}

export function forgetJoinedClass(code: string): JoinedClass[] {
  try {
    const next = removeJoined(parseJoined(window.localStorage.getItem(JOINED_KEY)), code);
    window.localStorage.setItem(JOINED_KEY, serializeJoined(next));
    return next;
  } catch {
    return readJoinedClasses();
  }
}

// ── 계정에 저장된 참여 기록과 합치기 (CLS-43b, 2026-12-07) ─────────────────────
// 계정 기록(DB class_joins)과 이 브라우저 기록을 수업 코드로 합친다. 식별값은 둘 다 모으고, 시각은 넓게 잡는다.
export interface AccountJoin {
  code: string;
  title: string;
  name: string | null;
  responder_ids: string[];
  first_at: string;
  last_at: string;
}

export interface MergedJoin extends JoinedClass {
  inAccount: boolean;
  inBrowser: boolean;
}

export function mergeJoins(local: JoinedClass[], account: AccountJoin[]): MergedJoin[] {
  const out = new Map<string, MergedJoin>();
  for (const a of account) {
    out.set(a.code, {
      code: a.code, title: a.title, firstAt: a.first_at, lastAt: a.last_at,
      responderIds: a.responder_ids.slice(-MAX_RESPONDERS), ...(a.name ? { name: a.name } : {}),
      inAccount: true, inBrowser: false,
    });
  }
  for (const l of local) {
    const a = out.get(l.code);
    if (!a) { out.set(l.code, { ...l, inAccount: false, inBrowser: true }); continue; }
    out.set(l.code, {
      ...a,
      title: a.title || l.title,
      firstAt: l.firstAt < a.firstAt ? l.firstAt : a.firstAt,
      lastAt: l.lastAt > a.lastAt ? l.lastAt : a.lastAt,
      responderIds: [...new Set([...a.responderIds, ...l.responderIds])].slice(-MAX_RESPONDERS),
      ...(a.name || l.name ? { name: a.name || l.name } : {}),
      inBrowser: true,
    });
  }
  return [...out.values()].sort((x, y) => (x.lastAt < y.lastAt ? 1 : x.lastAt > y.lastAt ? -1 : 0));
}
