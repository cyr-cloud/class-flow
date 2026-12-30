"use client";
// 섹션 줄(CLS-137) — PPT를 섹션마다 미리 올려 두고 눌러서 바꾼다. 답과 결과물은 섹션마다 따로 남는다.
import { useState } from "react";
import { liveClient } from "@/lib/live/client";
import { MAX_PERIODS, ownPeriod, parentOf, type PeriodRow } from "@/lib/live/periods";

const chip = "rounded-full border border-line-strong px-3 py-1.5 text-sm text-ink-soft transition-colors hover:border-mocha hover:text-mocha disabled:opacity-40";

export default function PeriodBar({ sessionId, periods, disabled, accept, onFiles, onNotice }: {
  sessionId: string;
  periods: PeriodRow[] | undefined;
  disabled: boolean;
  accept: string;
  /** 고른 파일마다 섹션을 하나씩 만들어 올린다 */
  onFiles: (files: File[]) => void;
  onNotice: (text: string) => void;
}) {
  const [picked, setPicked] = useState<string | null>(null);
  const [working, setWorking] = useState(false);
  const off = disabled || working;
  const list = periods ?? [];
  const row = list.find((p) => p.id === picked) ?? null;

  async function run(work: () => Promise<unknown>, done: string) {
    setWorking(true);
    try { await work(); onNotice(done); setPicked(null); }
    catch (error) { onNotice(error instanceof Error ? error.message : "바꾸지 못했어요. 다시 눌러 주세요."); }
    finally { setWorking(false); }
  }
  const send = liveClient(sessionId).send;

  return (
    <section aria-label="섹션" className="w-full border-b border-line bg-paper">
      <div className="page-x page-rail py-3">
        <div className="flex flex-wrap items-center gap-2">
          <p className="eyebrow mr-2">섹션</p>
          {list.map((p) => (
            <button key={p.id} type="button" aria-pressed={picked === p.id} aria-current={p.current || undefined} title={p.name ?? "아직 자료가 없어요"}
              onClick={() => setPicked(picked === p.id ? null : p.id)}
              className={`max-w-64 truncate rounded-full border px-3 py-1.5 text-sm transition-colors ${p.current ? "border-ink bg-ink text-white" : picked === p.id ? "border-mocha text-mocha-deep" : "border-line-strong text-ink-soft hover:border-mocha hover:text-mocha"}`}>
              {p.label}{p.current ? ", 진행 중" : p.slides ? `, ${p.slides}장` : ", 자료 없음"}
            </button>
          ))}
          {(list.length || 1) < MAX_PERIODS && (
            <label title="PPT나 PDF를 여러 개 골라도 돼요. 파일마다 섹션이 하나씩 생겨요." className={`${chip} ${off ? "pointer-events-none opacity-40" : "cursor-pointer"}`}>
              ＋ 섹션 추가
              <input type="file" multiple accept={accept} disabled={off} className="sr-only" onChange={(e) => {
                const files = [...(e.target.files ?? [])];
                e.target.value = "";
                if (files.length) onFiles(files);
              }} />
            </label>
          )}
          {!list.length && <span className="text-xs text-mute">다음 섹션 PPT를 미리 올려 두고 바꿔 쓸 수 있어요. 여러 개를 한 번에 골라도 돼요.</span>}
        </div>

        {row && (
          <div className="mt-3 flex flex-wrap items-center gap-2 rounded-xl bg-cream px-3 py-2.5">
            <span className="min-w-0 max-w-full truncate text-sm text-ink-soft"><b className="text-ink">{row.label}</b> {row.name ?? "아직 자료가 없어요"}</span>
            <span className="flex flex-wrap items-center gap-2 sm:ml-auto">
              {!row.current && <button type="button" disabled={off || !row.slides} className="rounded-full bg-ink px-4 py-1.5 text-sm font-medium text-white transition-colors hover:bg-mocha-deep disabled:opacity-40"
                onClick={() => { if (confirm(`「${row.label}」 자료로 바꿀까요?\n\n학생 화면도 함께 바뀌어요. 지금까지 받은 답과 결과물은 그대로 남아요.`)) void run(() => send({ action: "openPeriod", periodId: row.id }), `「${row.label}」 자료로 바꿨어요. 학생 화면도 함께 바뀌었어요.`); }}>
                이 섹션으로 바꾸기
              </button>}
              {!row.current && <a href={`/teacher/${encodeURIComponent(row.id)}`} target="_blank" rel="noopener" className={chip} title="새 탭에서 열어요. 학생 화면은 바뀌지 않아요.">{row.opened ? "이 섹션 결과 보기" : "미리 준비하기"}</a>}
              <button type="button" disabled={off} className={chip} onClick={() => {
                const label = prompt("섹션 이름을 적어 주세요. (20자까지)", row.label)?.trim();
                if (label && label !== row.label) void run(() => send({ action: "renamePeriod", periodId: row.id, label }), "섹션 이름을 바꿨어요.");
              }}>이름 바꾸기</button>
              {!row.current && row.id !== ownPeriod(parentOf(sessionId)) && <button type="button" disabled={off} className="rounded-full border border-[#e0392b]/40 px-3 py-1.5 text-sm text-[#c0392b] hover:bg-[#fdecea] disabled:opacity-40"
                onClick={() => { if (confirm(`「${row.label}」 섹션을 지울까요? 올린 자료와 만든 퀴즈가 사라져요.`)) void run(() => send({ action: "removePeriod", periodId: row.id }), `「${row.label}」 섹션을 지웠어요.`); }}>지우기</button>}
            </span>
          </div>
        )}
      </div>
    </section>
  );
}
