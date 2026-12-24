"use client";

import { useRef, useState } from "react";
import { compressImage } from "@/lib/board/image";
import { cleanSurvey, type SurveyDisplay } from "@/lib/lecture/survey";
import { cleanForm, parseFormText, PRESET_ITEMS } from "@/lib/lecture/reviewForm";
import { liveClient } from "@/lib/live/client";

export default function InsertSlide({ sessionId, page, side, disabled, open, onToggle, onClose }: {
  sessionId: string; page: number; side: "before" | "after"; disabled?: boolean;
  open: boolean; onToggle: () => void; onClose: () => void;
}) {
  const [type, setType] = useState<"wordcloud" | "image" | "form">("wordcloud");
  // CLS-109 복습폼: 기본 문항을 골라 넣고, 퀴즈 · 다른 질문은 글로 적는다
  const [presets, setPresets] = useState<string[]>(PRESET_ITEMS.map(p => p.key));
  const [formText, setFormText] = useState("");
  const [display, setDisplay] = useState<"wordcloud" | SurveyDisplay>("wordcloud");
  const [options, setOptions] = useState("");
  const [multiple, setMultiple] = useState(false);
  const [title, setTitle] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const lock = useRef(false);
  const position = side === "before" ? "앞" : "뒤";
  return <div className="shrink-0">
    {/* 2026-12-05 사용자 「양쪽 플러스 버튼을 이전/다음 버튼인 줄 안다」: 슬라이드 양옆 동그란 ＋ 대신, 슬라이드 아래에 글자가 있는 단추로 */}
    <button type="button" disabled={disabled || busy} title={`${page}쪽 ${position}에 새 페이지(참여 질문·이미지) 끼워 넣기`} aria-expanded={open} onClick={() => { onToggle(); setError(""); }} className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-sm font-medium shadow-sm transition-colors ${open ? "border-mocha bg-mocha text-white" : "border-line bg-paper text-mocha-deep hover:border-mocha hover:bg-gardenia"} disabled:opacity-40`}>
      {side === "before" ? <><span aria-hidden>＋</span>이 페이지 앞에 추가</> : <>이 페이지 뒤에 추가<span aria-hidden>＋</span></>}
    </button>
    {open && <form aria-label={`페이지 ${position}에 추가`} onSubmit={async e => {
      e.preventDefault(); if (lock.current) return;
      lock.current = true; setBusy(true); setError("");
      try {
        const expectedDeckUpdatedAt = liveClient(sessionId).snapshot().deck?.updatedAt ?? 0;
        let content;
        if (type === "image") {
          if (!file) throw new Error("이미지를 선택하거나 Ctrl+V로 붙여넣어 주세요.");
          const blob = await compressImage(file);
          const res = await fetch(`/api/image?sessionId=${encodeURIComponent(sessionId)}`, { method: "POST", headers: { "Content-Type": blob.type }, body: blob });
          const data = await res.json();
          if (!res.ok || !data.url) throw new Error(data.error ?? "이미지를 저장하지 못했어요.");
          content = { id: crypto.randomUUID(), type: "image" as const, imageUrl: data.url };
        } else if (type === "form") {
          const own = formText.trim() ? parseFormText(formText) : [];
          content = cleanForm({ id: crypto.randomUUID(), type: "form", prompt: title.trim(), items: [...own, ...PRESET_ITEMS.filter(p => presets.includes(p.key)).map(p => p.item)] });
        } else if (display === "wordcloud") content = { id: crypto.randomUUID(), type: "wordcloud" as const, prompt: title.trim() };
        else content = cleanSurvey({ id: crypto.randomUUID(), type: "survey", prompt: title.trim(), display, options: options.split(/\r?\n/).filter(o => o.trim()), multiple });
        await liveClient(sessionId).send({ action: "insertSlide", anchor: page, side, content, title: title.trim() || file?.name || "이미지", expectedDeckUpdatedAt });
        onClose(); setTitle(""); setFile(null);
      } catch (err) { setError(err instanceof Error ? err.message : "페이지를 추가하지 못했어요."); }
      finally { setBusy(false); lock.current = false; }
    }} onPaste={e => {
      if (type !== "image" || busy) return;
      const pasted = Array.from(e.clipboardData.files).find(f => ["image/png", "image/jpeg", "image/webp"].includes(f.type));
      if (pasted) { e.preventDefault(); setFile(pasted); }
    }} className="absolute inset-x-0 top-full z-30 mt-3 rounded-2xl border border-line bg-paper p-5 shadow-xl">
      <p className="mb-3 font-semibold">{page}쪽 {position}에 새 페이지</p>
      <fieldset disabled={busy} className="space-y-3">
        <label className="block text-sm">페이지 종류<select value={type} onChange={e => { setType(e.target.value as typeof type); setError(""); }} className="ml-3 rounded-lg border border-line p-2"><option value="wordcloud">실시간 참여 질문</option><option value="form">복습폼 · 혼자 풀고 제출</option><option value="image">이미지</option></select></label>
        <label className="block text-sm">{type === "wordcloud" ? "학생에게 물어볼 질문" : type === "form" ? "복습폼 제목" : "이미지 제목 (선택)"}<input autoFocus value={title} onChange={e => setTitle(e.target.value)} required={type !== "image"} maxLength={160} placeholder={type === "form" ? "지난 수업 돌아보기" : type === "wordcloud" ? display === "wordcloud" ? "오늘 배운 내용을 한 단어로 표현하면?" : display === "cards" ? "최신 기술과 자료는 어디서, 어떻게 구하시나요?" : "수업 준비에 AI를 얼마나 써보셨나요?" : "이미지 제목"} className="mt-2 w-full rounded-lg border border-line px-3 py-2" /></label>
        {type === "wordcloud" && <>
          <label className="block text-sm">결과 표시 방식<select value={display} onChange={e => setDisplay(e.target.value as typeof display)} className="ml-3 rounded-lg border border-line p-2"><option value="wordcloud">워드클라우드 · 짧은 단어</option><option value="cards">서술형 카드 · 긴 답변</option><option value="bar">막대그래프 · 선택형</option><option value="pie">파이그래프 · 선택형</option><option value="donut">도넛그래프 · 선택형</option></select></label>
          {display !== "wordcloud" && display !== "cards" && <><label className="block text-sm">선택지 (한 줄에 하나, 2~10개)<textarea value={options} onChange={e=>setOptions(e.target.value)} rows={4} required maxLength={1100} placeholder={'아직 사용해 보지 않았어요\n가끔 사용해요\n자주 사용해요'} className="mt-2 w-full rounded-lg border border-line p-3" /></label><label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={multiple} onChange={e=>setMultiple(e.target.checked)} />복수 선택 허용</label></>}
          <p className="text-xs text-mute">{display === "cards" ? "최대 500자의 답변을 각각 카드로 표시합니다." : display === "wordcloud" ? "20자 이내의 표현을 빈도에 따라 크게 표시합니다." : "선택지별 응답 수와 비율을 실시간으로 표시합니다."}</p>
        </>}
        {type === "form" && <>
          <fieldset className="rounded-xl bg-cream p-3 text-sm"><legend className="px-1 font-medium">기본 문항 (맨 뒤에 붙어요)</legend>
            {PRESET_ITEMS.map(p => <label key={p.key} className="mt-1 flex items-center gap-2"><input type="checkbox" checked={presets.includes(p.key)} onChange={e => setPresets(v => e.target.checked ? [...v, p.key] : v.filter(k => k !== p.key))} />{p.label}</label>)}
          </fieldset>
          <label className="block text-sm">퀴즈 · 다른 질문 (선택, 빈 줄로 문항 구분)<textarea value={formText} onChange={e => setFormText(e.target.value)} rows={7} maxLength={6000} placeholder={'Q. 모델을 다시 학습시키지 않고 예시를 보고 따라 하게 하는 방법은?\n- Few-shot 학습\n- *In-Context Learning\n- 파인튜닝\n- 정렬\n\nQ. 오늘 가장 기억에 남는 것은?\n\n(강사만) 따로 하고 싶은 말이 있나요?'} className="mt-2 w-full rounded-lg border border-line p-3 font-mono text-xs" /></label>
          <p className="text-xs text-mute">보기는 「-」로 시작, 정답 보기 앞에 「*」. 보기가 없으면 서술형, 앞에 「(강사만)」을 붙이면 강사만 봐요. 학생은 이 장에서 각자 풀어 한 번에 제출하고, 강사 화면에는 문항별 집계가 나와요.</p>
        </>}
        {type === "image" && <label className="block rounded-lg bg-cream p-3 text-sm">PNG·JPG·WebP 선택 또는 Ctrl+V 붙여넣기<input type="file" accept="image/png,image/jpeg,image/webp" onChange={e => setFile(e.target.files?.[0] ?? null)} className="mt-2 block w-full" />{file && <span className="mt-2 block">선택한 파일: {file.name}</span>}</label>}
        <p className="text-xs text-mute">추가한 페이지로 이동하며 학생 화면에도 표시됩니다. 원본 PDF는 변경하지 않아요.</p>
        <div className="flex gap-2"><button className="rounded-full bg-ink px-5 py-2 text-sm text-white">{busy ? "추가 중…" : "페이지 추가"}</button><button type="button" onClick={onClose} className="rounded-full border border-line px-4 py-2 text-sm">취소</button></div>
      </fieldset>
      {error && <p role="alert" className="mt-3 text-sm text-rosetan">{error}</p>}
    </form>}
  </div>;
}

