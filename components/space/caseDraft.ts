"use client";

// 사건 파일에서 적다 만 답을 이 브라우저에 남겨 둔다(2026-12-24 사용자 「하나 적고 뒤로 가서 다시 계산해야되자나 그럼 전에 적었던게 저장되어야지」).
// 장면을 나갔다 와도, 새로고침해도 이어서 적는다. 맞혀서 다음으로 가거나 사건을 다시 풀면 지운다. 정답은 담지 않는다.
import { createContext, useContext, useEffect, useState, type Dispatch, type SetStateAction } from "react";

/** "casefile:계정:사건:장면". 비어 있으면 남기지 않는다 */
export const CaseDraft = createContext("");
export const draftKey = (me: string, caseId: string, scene = "") => `casefile:${me}:${caseId}:${scene}`;

/** sign 이 다르면(문제가 바뀌었으면) 예전 것을 쓰지 않는다 */
export function useDraft<T>(name: string, init: T, sign: unknown = init): [T, Dispatch<SetStateAction<T>>] {
  const at = useContext(CaseDraft), key = at && `${at}:${name}`, mark = JSON.stringify(sign), blank = JSON.stringify(init);
  const [v, setV] = useState<T>(() => {
    if (!key || typeof window === "undefined") return init;
    try { const x = JSON.parse(localStorage.getItem(key) ?? "null") as { mark: string; v: T } | null; return x?.mark === mark ? x.v : init; } catch { return init; }
  });
  const now = JSON.stringify(v);
  useEffect(() => {
    if (!key) return;
    try { if (now === blank) localStorage.removeItem(key); else localStorage.setItem(key, `{"mark":${JSON.stringify(mark)},"v":${now}}`); } catch { /* 저장 공간이 없으면 남기지 않고 계속한다 */ }
  }, [key, mark, blank, now]);
  return [v, setV];
}
/** 이 앞머리로 남긴 것을 모두 지운다 */
export function clearDrafts(prefix: string) {
  try { for (const k of Object.keys(localStorage)) if (k.startsWith(prefix)) localStorage.removeItem(k); } catch { /* 지울 것이 없다 */ }
}
