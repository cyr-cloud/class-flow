"use client";

// 학생 「내 강의실」(CLS-43, 2026-12-07 사용자 「마이페이지 ㄱㄱ」).
// 이 브라우저에서 참여한 수업(classflow:joined, MYROOM-00)을 보여 주고, 수업마다 내가 한 것만 서버에서 받아 온다.
// 기록은 이 브라우저에만 있다 — 계정에 저장하지 않는다(LEGAL-23). 학생이 수업별로 지울 수 있다.

import Link from "next/link";
import { useEffect, useState } from "react";
import { forgetJoinedClass, readJoinedClasses, type JoinedClass } from "@/lib/live/joined";
import type { MineSummary } from "@/lib/live/mine";

const SHOW = 12;
type Loaded = { status: "loading" } | { status: "ok"; mine: MineSummary } | { status: "gone" } | { status: "error" };

const dateText = (iso: string) => {
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? "" : `${d.getFullYear()}.${d.getMonth() + 1}.${d.getDate()}`;
};

export default function MyClassroom() {
  const [list, setList] = useState<JoinedClass[] | null>(null);
  const [more, setMore] = useState(false);

  // localStorage는 브라우저에서만 읽힌다 — 서버 렌더와 어긋나지 않게 그린 뒤에 읽는다
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => { setList(readJoinedClasses()); }, []);

  const shown = list ? (more ? list : list.slice(0, SHOW)) : [];
  return (
    <section aria-labelledby="my-room-title" id="my-room" className="mt-6 overflow-hidden rounded-2xl border border-line-strong bg-paper">
      <div className="border-b border-line bg-gardenia px-5 py-3">
        <h2 id="my-room-title" className="text-sm font-bold text-ink">내 강의실</h2>
        <p className="mt-0.5 text-xs text-mute">이 브라우저에서 참여한 수업이에요. 다른 기기·브라우저에서 들은 수업은 그 기기에서 보여요.</p>
      </div>
      {list === null ? (
        <p className="px-5 py-5 text-sm text-mute">불러오는 중…</p>
      ) : list.length === 0 ? (
        <p className="px-5 py-5 text-sm leading-relaxed text-ink-soft">아직 참여한 수업이 없어요. 강사님이 알려 준 참여 코드나 QR로 수업에 들어오면 여기에 남아서, 수업이 끝난 뒤에도 교안 · 내 답 · 내 결과물을 다시 볼 수 있어요.</p>
      ) : (
        <ul className="divide-y divide-line">
          {shown.map((c) => (
            <ClassRow key={c.code} joined={c} onForget={() => setList(forgetJoinedClass(c.code))} />
          ))}
        </ul>
      )}
      {list && list.length > SHOW && !more && (
        <button type="button" onClick={() => setMore(true)} className="w-full border-t border-line px-5 py-3 text-sm text-ink-soft hover:bg-gardenia">
          지난 수업 {list.length - SHOW}개 더 보기
        </button>
      )}
    </section>
  );
}

function ClassRow({ joined, onForget }: { joined: JoinedClass; onForget: () => void }) {
  const [loaded, setLoaded] = useState<Loaded>({ status: "loading" });
  const [pdfOk, setPdfOk] = useState(false);
  const [asking, setAsking] = useState(false);

  useEffect(() => {
    let alive = true;
    fetch(`/api/live/${encodeURIComponent(joined.code)}/mine`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ids: joined.responderIds }),
      cache: "no-store",
    })
      .then(async (res) => {
        if (!alive) return;
        if (res.status === 404) return setLoaded({ status: "gone" });
        if (!res.ok) return setLoaded({ status: "error" });
        setLoaded({ status: "ok", mine: await res.json() as MineSummary });
      })
      .catch(() => { if (alive) setLoaded({ status: "error" }); });
    return () => { alive = false; };
  }, [joined.code, joined.responderIds]);

  const mine = loaded.status === "ok" ? loaded.mine : null;
  const pdf = mine?.pdfUrl ?? null;
  // 같은 사이트 파일(움직이는 교안 lecture.pdf)은 실제로 있을 때만 단추를 보인다
  useEffect(() => {
    if (!pdf || !pdf.startsWith("/")) return;
    let alive = true;
    fetch(pdf, { method: "HEAD", cache: "no-store" }).then((r) => { if (alive) setPdfOk(r.ok); }).catch(() => {});
    return () => { alive = false; };
  }, [pdf]);

  const title = mine?.title || joined.title || "제목 없는 수업";
  const when = [dateText(joined.firstAt), joined.lastAt.slice(0, 10) !== joined.firstAt.slice(0, 10) ? `마지막 ${dateText(joined.lastAt)}` : ""].filter(Boolean).join(" · ");

  return (
    <li className="px-5 py-4">
      <div className="flex flex-wrap items-start gap-x-3 gap-y-1">
        <div className="min-w-0 flex-1">
          <p className="text-[15px] font-bold text-ink">{title}</p>
          <p className="mt-0.5 text-xs text-mute">{[when ? `참여 ${when}` : "", joined.name ? `이름 ${joined.name}` : "", `코드 ${joined.code}`].filter(Boolean).join(" · ")}</p>
        </div>
        {loaded.status !== "gone" && (
          <Link href={`/student/${encodeURIComponent(joined.code)}`} className="rounded-full bg-ink px-3.5 py-1.5 text-xs font-medium text-white hover:bg-mocha-deep">
            교안 다시 보기
          </Link>
        )}
        {pdf && (pdfOk || !pdf.startsWith("/")) && (
          <a href={pdf} download={`${title}.pdf`} className="rounded-full border border-line-strong px-3.5 py-1.5 text-xs font-medium text-ink hover:border-mocha hover:text-mocha">
            교안 PDF
          </a>
        )}
      </div>

      {loaded.status === "loading" && <p className="mt-2 text-xs text-mute">내 기록 불러오는 중…</p>}
      {loaded.status === "gone" && <p className="mt-2 text-xs text-ink-soft">이 수업은 더 이상 볼 수 없어요. 보관 기간(1년)이 지났거나 강사님이 지웠어요.</p>}
      {loaded.status === "error" && <p className="mt-2 text-xs text-ink-soft">내 기록을 불러오지 못했어요. 잠시 뒤 다시 열어 주세요.</p>}

      {mine && (
        <div className="mt-3 grid gap-2">
          <div className="flex flex-wrap gap-2 text-xs">
            {mine.quiz.total > 0 && (
              <span className="rounded-full bg-gardenia px-3 py-1 text-ink-soft">
                퀴즈 <b className="text-ink">{mine.quiz.answered}</b>/{mine.quiz.total}문항 답함 · 정답 <b className="text-ink">{mine.quiz.correct}</b>
              </span>
            )}
            {mine.progress.map((p) => (
              <span key={p.slideNo} className="rounded-full bg-gardenia px-3 py-1 text-ink-soft">
                {p.question.replace(/\s*어디까지 했나요\?$/, "")} · <b className="text-ink">{p.state.replace(/^(✅|🙋)\s*/, "$1 ")}</b>
              </span>
            ))}
            {mine.quiz.total === 0 && mine.progress.length === 0 && mine.posts.length === 0 && (
              <span className="text-mute">이 수업에서 남긴 답·결과물은 없어요.</span>
            )}
          </div>
          {mine.posts.length > 0 && (
            <div>
              <p className="text-xs font-bold text-ink">내 결과물 {mine.posts.length}개</p>
              <ul className="mt-1.5 grid grid-cols-2 gap-2 sm:grid-cols-3">
                {mine.posts.map((p) => (
                  <li key={p.id} className="overflow-hidden rounded-xl border border-line bg-gardenia">
                    {p.imageUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={p.imageUrl} alt={p.description || "내 결과물"} className="aspect-[4/3] w-full object-cover" loading="lazy" />
                    ) : null}
                    <p className="line-clamp-2 px-2.5 py-2 text-xs text-ink-soft">
                      {p.slideTitle && <b className="block text-ink">{p.slideTitle}</b>}
                      {p.description || (p.imageUrl ? "" : "글 없음")}
                    </p>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}

      <div className="mt-2 text-right">
        {asking ? (
          <span className="text-xs text-ink-soft">
            이 브라우저의 기록만 지워요(수업 속 내 답은 남아요).{" "}
            <button type="button" onClick={onForget} className="font-bold text-mocha hover:underline">지우기</button>{" "}
            <button type="button" onClick={() => setAsking(false)} className="text-mute hover:underline">취소</button>
          </span>
        ) : (
          <button type="button" onClick={() => setAsking(true)} className="text-xs text-mute hover:text-mocha hover:underline">목록에서 지우기</button>
        )}
      </div>
    </li>
  );
}
