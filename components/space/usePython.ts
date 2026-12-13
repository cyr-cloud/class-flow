"use client";

// 브라우저 파이썬(Pyodide, public/py-worker.js). 중세 훈련장(GAME-88)에서 쓰던 것을 문제 풀이 탭(PRAC-01)과 함께 쓰려고 꺼냈다.
// 처음 2·3단계를 열 때 받아 둔다(조금 걸린다). 끝나지 않는 코드(무한 반복)는 8초 뒤 일꾼을 멈추고 새로 만든다.

import { useCallback, useEffect, useRef, useState } from "react";

export type PythonRun = { ok: boolean; out: string; error?: string };
const RUN_LIMIT = 8000;

export function usePython() {
  const worker = useRef<Worker | null>(null);
  const [state, setState] = useState<"idle" | "loading" | "ready" | "error">("idle");
  const stateRef = useRef(state);
  useEffect(() => { stateRef.current = state; }, [state]);
  const waits = useRef(new Map<string, (r: PythonRun) => void>());
  const make = useCallback(() => {
    const w = new Worker("/py-worker.js");
    w.onmessage = (e: MessageEvent<{ id: string; ok: boolean; out?: string; error?: string }>) => {
      const { id, ok, out = "", error } = e.data;
      if (id === "boot") { setState(ok ? "ready" : "error"); return; }
      waits.current.get(id)?.({ ok, out, error }); waits.current.delete(id);
    };
    w.onerror = () => setState("error");
    worker.current = w;
    return w;
  }, []);
  const boot = useCallback(() => {
    if (worker.current) return;
    setState("loading");
    make().postMessage({ id: "boot" });
  }, [make]);
  const run = useCallback((code: string) => new Promise<PythonRun>((resolve) => {
    if (!worker.current) boot();
    const id = crypto.randomUUID();
    let timer = 0;
    waits.current.set(id, (r) => { window.clearTimeout(timer); resolve(r); });
    worker.current!.postMessage({ id, code });
    // 파이썬을 받는 중에는 기다리고, 다 받은 뒤 실행이 8초를 넘으면 일꾼을 멈추고 새로 만든다
    const watch = () => {
      if (!waits.current.has(id)) return;
      if (worker.current && stateRef.current !== "ready") { timer = window.setTimeout(watch, 500); return; }
      timer = window.setTimeout(() => {
        if (!waits.current.has(id)) return;
        waits.current.delete(id);
        worker.current?.terminate(); worker.current = null; setState("idle");
        resolve({ ok: false, out: "", error: "8초 안에 끝나지 않아 멈췄어요. 끝나지 않는 반복문이 있는지 확인해 보세요." });
      }, RUN_LIMIT);
    };
    watch();
  }), [boot]);
  useEffect(() => () => worker.current?.terminate(), []);
  return { state, boot, run };
}
