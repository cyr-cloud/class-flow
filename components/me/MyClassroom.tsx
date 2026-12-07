"use client";

// 학생 「내 강의실」(CLS-43, 2026-12-07 사용자 「마이페이지 ㄱㄱ」 · CLS-43b 「CLS-43b 진행」).
// 이 브라우저에서 참여한 수업(classflow:joined, MYROOM-00)과 계정에 저장된 수업(class_joins)을 합쳐 보여 주고,
// 수업마다 내가 한 것만 서버에서 받아 온다. 브라우저에만 있는 수업은 「계정에 저장」으로 옮길 수 있다(LEGAL-23).
// 「목록에서 지우기」는 이 브라우저와 계정 양쪽에서 지운다. 수업 안의 답·결과물은 그대로 남는다.

import Link from "next/link";
import { lecturePassUrl } from "@/lib/lecture/passUrl";
import { useEffect, useMemo, useState } from "react";
import { forgetJoinedClass, mergeJoins, readJoinedClasses, type AccountJoin, type JoinedClass, type MergedJoin } from "@/lib/live/joined";
import type { ClassPlace, MineSummary } from "@/lib/live/mine";

const SHOW = 12;
type Loaded = { status: "loading" } | { status: "ok"; mine: MineSummary } | { status: "gone" } | { status: "error" };

const dateText = (iso: string) => {
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? "" : `${d.getFullYear()}.${d.getMonth() + 1}.${d.getDate()}`;
};

async function postJoins(body: object) {
  const res = await fetch("/api/me/class-joins", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(typeof data.message === "string" ? data.message : "잠시 뒤 다시 해 주세요.");
  return data;
}

/** account: 계정에 저장된 수업(서버가 읽어 줌). null이면 읽지 못함 — 브라우저 기록만 보여 준다 */
export default function MyClassroom({ account: initialAccount }: { account: AccountJoin[] | null }) {
  const [local, setLocal] = useState<JoinedClass[] | null>(null);
  const [account, setAccount] = useState<AccountJoin[]>(initialAccount ?? []);
  const [more, setMore] = useState(false);
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);

  // localStorage는 브라우저에서만 읽힌다 — 서버 렌더와 어긋나지 않게 그린 뒤에 읽는다
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => { setLocal(readJoinedClasses()); }, []);

  const list = useMemo<MergedJoin[] | null>(() => (local ? mergeJoins(local, account) : null), [local, account]);
  const browserOnly = list?.filter((c) => !c.inAccount) ?? [];
  const shown = useMemo(() => (list ? (more ? list : list.slice(0, SHOW)) : []), [list, more]);
  const [loadedMap, setLoadedMap] = useState<Record<string, Loaded>>({});
  const wanted = shown.map((c) => `${c.code}:${c.responderIds.join(",")}`).join("|");

  // 수업마다 내 기록 + 과정·차시(CLS-63)를 받아 온다. 이미 받은 수업은 다시 부르지 않는다
  useEffect(() => {
    let alive = true;
    for (const c of shown) {
      if (loadedMap[c.code]) continue;
      void loadMine(c).then((l) => { if (alive) setLoadedMap((prev) => ({ ...prev, [c.code]: l })); });
    }
    return () => { alive = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [wanted]);

  const ready = shown.every((c) => loadedMap[c.code]);
  const groups = useMemo(() => groupByCourse(shown, loadedMap), [shown, loadedMap]);

  async function importAll() {
    setBusy(true); setNotice("");
    try {
      const data = await postJoins({ action: "import", items: browserOnly });
      setAccount(Array.isArray(data.joins) ? data.joins : account);
      setNotice(`이 브라우저의 수업 ${data.imported ?? 0}개를 계정에 저장했어요. 이제 다른 기기에서 로그인해도 보여요.`);
    } catch (e) { setNotice(e instanceof Error ? e.message : "저장하지 못했어요."); }
    finally { setBusy(false); }
  }

  async function forget(c: MergedJoin) {
    setNotice("");
    if (c.inAccount) {
      try { await postJoins({ action: "delete", code: c.code }); }
      catch (e) { setNotice(e instanceof Error ? e.message : "지우지 못했어요."); return; }
      setAccount((prev) => prev.filter((a) => a.code !== c.code));
    }
    if (c.inBrowser) setLocal(forgetJoinedClass(c.code));
  }

  return (
    <section aria-labelledby="my-room-title" id="my-room" className="mt-6 overflow-hidden rounded-2xl border border-line-strong bg-paper">
      <div className="border-b border-line bg-gardenia px-5 py-3">
        <h2 id="my-room-title" className="text-sm font-bold text-ink">내 강의실</h2>
        <p className="mt-0.5 text-xs text-mute">
          {initialAccount === null
            ? "이 브라우저에서 참여한 수업이에요. (계정 기록을 불러오지 못했어요)"
            : "로그인하고 참여한 수업은 계정에 저장돼 다른 기기에서도 보여요. 강사에게는 이 목록이 보이지 않아요."}
        </p>
      </div>
      {initialAccount !== null && browserOnly.length > 0 && (
        <div className="flex flex-wrap items-center gap-x-3 gap-y-2 border-b border-line bg-mocha-tint/60 px-5 py-3">
          <p className="min-w-0 flex-1 text-xs text-ink-soft">이 브라우저에만 있는 수업 <b className="text-ink">{browserOnly.length}개</b> — 계정에 저장하면 다른 기기에서도 보여요. 강사에게는 보이지 않아요.</p>
          <button type="button" disabled={busy} onClick={() => void importAll()} className="rounded-full bg-mocha px-3.5 py-1.5 text-xs font-medium text-white hover:bg-mocha-deep disabled:opacity-60">
            {busy ? "저장 중…" : "이 브라우저 기록 가져오기"}
          </button>
        </div>
      )}
      {notice && <p role="status" className="border-b border-line px-5 py-2.5 text-xs text-mocha">{notice}</p>}
      {list === null ? (
        <p className="px-5 py-5 text-sm text-mute">불러오는 중…</p>
      ) : list.length === 0 ? (
        <p className="px-5 py-5 text-sm leading-relaxed text-ink-soft">아직 참여한 수업이 없어요. 강사님이 알려 준 참여 코드나 QR로 수업에 들어오면 여기에 남아서, 수업이 끝난 뒤에도 교안 · 내 답 · 내 결과물을 다시 볼 수 있어요.</p>
      ) : !ready ? (
        <p className="px-5 py-5 text-sm text-mute">내 기록 불러오는 중…</p>
      ) : (
        <ul className="divide-y divide-line">
          {groups.map((g) => (
            <li key={g.key}>
              <CourseHeader place={g.place} count={g.items.length} />
              <ul className="divide-y divide-line border-t border-line">
                {g.items.map((c) => (
                  <ClassRow key={c.code} joined={c} loaded={loadedMap[c.code]} onForget={() => void forget(c)} />
                ))}
              </ul>
            </li>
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

async function loadMine(joined: MergedJoin): Promise<Loaded> {
  try {
    const res = await fetch(`/api/live/${encodeURIComponent(joined.code)}/mine`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ids: joined.responderIds }),
      cache: "no-store",
    });
    if (res.status === 404) return { status: "gone" };
    if (!res.ok) return { status: "error" };
    return { status: "ok", mine: await res.json() as MineSummary };
  } catch { return { status: "error" }; }
}

type Group = { key: string; place: ClassPlace | null; items: MergedJoin[] };
const placeOf = (l: Loaded | undefined) => (l?.status === "ok" ? l.mine.place ?? null : null);

/** 과정 → 차시 → 수업. 과정은 최근에 참여한 순서, 과정 안은 차시 날짜가 늦은 순서. 과정에 안 붙은 수업은 맨 뒤 */
function groupByCourse(list: MergedJoin[], loaded: Record<string, Loaded>): Group[] {
  const groups = new Map<string, Group>();
  for (const c of list) {
    const place = placeOf(loaded[c.code]);
    const key = place ? `course:${place.courseSlug}` : "other";
    const g = groups.get(key) ?? { key, place, items: [] };
    g.items.push(c);
    groups.set(key, g);
  }
  const out = [...groups.values()];
  for (const g of out) if (g.place) g.items.sort((a, b) => (placeOf(loaded[b.code])?.day ?? "").localeCompare(placeOf(loaded[a.code])?.day ?? ""));
  return [...out.filter((g) => g.place), ...out.filter((g) => !g.place)];
}

const dayText = (day: string) => {
  const [y, m, d] = day.split("-").map(Number);
  const dt = new Date(y, m - 1, d);
  return Number.isNaN(dt.getTime()) ? day : `${m}.${d} (${"일월화수목금토"[dt.getDay()]})`;
};

function CourseHeader({ place, count }: { place: ClassPlace | null; count: number }) {
  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 bg-gardenia/50 px-5 py-3">
      <span aria-hidden className="text-lg">{place ? "📚" : "🗂️"}</span>
      <div className="min-w-0 flex-1">
        <p className="text-[11px] font-semibold tracking-wide text-mute">{place ? "과정" : "과정에 붙지 않은 수업"}</p>
        <p className="truncate text-[15px] font-bold text-ink">{place ? place.courseTitle : "따로 연 수업"} <span className="text-xs font-normal text-mute">· 수업 {count}개</span></p>
      </div>
      {place?.courseHref && (
        <Link href={place.courseHref} className="text-xs font-medium text-mocha hover:underline">과정 페이지 ›</Link>
      )}
    </div>
  );
}

function ClassRow({ joined, loaded = { status: "loading" }, onForget }: { joined: MergedJoin; loaded?: Loaded; onForget: () => void }) {
  const [pdfOk, setPdfOk] = useState(false);
  const [asking, setAsking] = useState(false);

  const mine = loaded.status === "ok" ? loaded.mine : null;
  const rawPdf = mine?.pdfUrl ?? null;
  // 움직이는 교안 PDF는 통과증을 받고 연다(CLS-59)
  const pdf = rawPdf?.startsWith("/lectures/") ? lecturePassUrl(rawPdf, { code: joined.code }) : rawPdf;
  // 같은 사이트 파일(움직이는 교안 lecture.pdf)은 실제로 있을 때만 단추를 보인다
  useEffect(() => {
    if (!pdf || !pdf.startsWith("/")) return;
    let alive = true;
    fetch(pdf, { method: "HEAD", cache: "no-store" }).then((r) => { if (alive) setPdfOk(r.ok); }).catch(() => {});
    return () => { alive = false; };
  }, [pdf]);

  const title = mine?.title || joined.title || "제목 없는 수업";
  const when = [dateText(joined.firstAt), joined.lastAt.slice(0, 10) !== joined.firstAt.slice(0, 10) ? `마지막 ${dateText(joined.lastAt)}` : ""].filter(Boolean).join(" · ");

  const place = mine?.place ?? null;

  return (
    <li className={place ? "py-4 pl-9 pr-5 sm:pl-12" : "px-5 py-4"}>
      <div className="flex flex-wrap items-start gap-x-3 gap-y-1">
        <div className={place ? "min-w-0 flex-1 border-l-2 border-mocha/40 pl-3" : "min-w-0 flex-1"}>
          {place && (
            <p className="text-xs text-mute">
              <span className="font-semibold text-mocha">차시 {dayText(place.day)}</span>
              {" · "}
              {place.dayHref ? <Link href={place.dayHref} className="hover:text-mocha hover:underline">{place.dayTitle} ›</Link> : place.dayTitle}
            </p>
          )}
          <p className="text-[15px] font-bold text-ink">{title}</p>
          <p className="mt-0.5 text-xs text-mute">{[when ? `참여 ${when}` : "", joined.name ? `이름 ${joined.name}` : "", `코드 ${joined.code}`, joined.inAccount ? "계정에 저장됨" : "이 브라우저에만"].filter(Boolean).join(" · ")}</p>
        </div>
        {loaded.status !== "gone" && (
          // 내 강의실은 복습 자리 — 강사를 따라가지 않고 지난번 보던 장부터 혼자 넘겨 본다(CLS-62)
          <Link href={`/student/${encodeURIComponent(joined.code)}?review=1`} className="rounded-full bg-ink px-3.5 py-1.5 text-xs font-medium text-white hover:bg-mocha-deep">
            복습하기
          </Link>
        )}
        {pdf && (pdfOk || !pdf.startsWith("/")) && (
          <a href={pdf} download={`${title}.pdf`} className="rounded-full border border-line-strong px-3.5 py-1.5 text-xs font-medium text-ink hover:border-mocha hover:text-mocha">
            교안 PDF
          </a>
        )}
      </div>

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
            {mine.labs?.total > 0 && (
              <span className="rounded-full bg-gardenia px-3 py-1 text-ink-soft">
                실습 <b className="text-ink">{mine.labs.posted}</b>/{mine.labs.total}개 결과물 올림
              </span>
            )}
            {mine.progress.map((p) => (
              <span key={p.slideNo} className="rounded-full bg-gardenia px-3 py-1 text-ink-soft">
                {p.question.replace(/\s*어디까지 했나요\?$/, "")} · <b className="text-ink">{p.state.replace(/^(✅|🙋)\s*/, "$1 ")}</b>
              </span>
            ))}
            {mine.quiz.total === 0 && !mine.labs?.total && mine.progress.length === 0 && mine.posts.length === 0 && (
              <span className="text-mute">이 수업에서 남긴 답·결과물은 없어요.</span>
            )}
          </div>
          {mine.posts.length > 0 && (
            <div>
              <p className="text-xs font-bold text-ink">내 결과물 {mine.posts.length}개</p>
              <ul className="mt-1.5 grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-5">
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
            {joined.inAccount ? "내 강의실(계정·이 브라우저)에서 지워요" : "이 브라우저 기록에서 지워요"}. 수업 속 내 답은 남아요.{" "}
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
