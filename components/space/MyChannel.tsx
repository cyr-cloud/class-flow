"use client";

// 크리에이터 스튜디오 「내 채널」(GAME-236 · 238, 2026-12-19). 로비 전광판 앞에서 E로 연다.
// 사용자 결정(질문지): 구독자는 「스튜디오에서 한 것으로 자동 계산」 · 「내 채널 창 + 칭호로」 · 「누적은 그대로 + 이번 달 순위 따로」
//   · 채널 사진은 「사진 직접 올리기」 · 남이 누른 구독은 「한 명 구독 = +1,000」 · 「인기 채널 목록 + 마을 프로필 카드」에서 구독.
// 구독자는 DB my_channel()이 이미 있는 기록으로 센다. 창을 열 때만 부른다.

import { ImagePicker } from "./ImagePicker";
import ChannelPosts, { openChannel } from "./ChannelPosts";
import { useEffect, useState } from "react";
import { compressImage, MAX_UPLOAD_BYTES } from "@/lib/board/image";
import { CHANNEL_NAME_MAX, channelTitle, subsText, type ChannelState, type ChannelView } from "@/lib/space/channel";
import { PHOTO_REASONS, type PhotoReason } from "@/lib/space/photos";

const BUTTONS = [
  { at: 1000, name: "실버 버튼", icon: "🥈" },
  { at: 10000, name: "골드 버튼", icon: "🥇" },
  { at: 100000, name: "다이아 버튼", icon: "💎" },
];

async function call(body: object | FormData): Promise<{ channel?: ChannelState; note?: string; message?: string }> {
  const r = await fetch("/api/space/channel", body instanceof FormData ? { method: "POST", body } : { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
  const d = await r.json().catch(() => ({}));
  return r.ok ? d : { message: d.message ?? "채널을 불러오지 못했어요." };
}

/** 채널 사진(없으면 첫 글자) */
export function ChannelFace({ c, size = 40 }: { c: Pick<ChannelView, "photo" | "name" | "nickname">; size?: number }) {
  return c.photo
    // eslint-disable-next-line @next/next/no-img-element
    ? <img src={c.photo} alt="" width={size} height={size} className="shrink-0 rounded-full object-cover" style={{ width: size, height: size }} />
    : <span className="grid shrink-0 place-items-center rounded-full bg-mocha-tint font-bold text-mocha-deep" style={{ width: size, height: size, fontSize: size * 0.42 }}>{channelTitle(c).slice(0, 1)}</span>;
}

export default function MyChannel() {
  const [ch, setCh] = useState<ChannelState | null>(null);
  const [err, setErr] = useState("");
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [edit, setEdit] = useState(false);
  const [reportOf, setReportOf] = useState<string | null>(null);
  // 2026-12-22 사용자 「너무 이것저것 내용이 많으니 탭 나눠줘」 → 위 카드는 늘 보이고, 아래를 순위 · 구독한 사람 · 어디서 왔나 탭으로 나눈다
  const [tab, setTab] = useState<"posts" | "rank" | "fans" | "where">("rank");

  useEffect(() => {
    let live = true;
    call({ do: "state" }).then((d) => { if (!live) return; if (d.channel) setCh(d.channel); else setErr(d.message ?? ""); });
    return () => { live = false; };
  }, []);

  const run = async (body: object | FormData) => {
    setBusy(true); setNote("");
    const d = await call(body);
    setBusy(false);
    if (d.channel) setCh(d.channel);
    setNote(d.note ?? d.message ?? "");
    return !!d.channel;
  };

  if (err) return <p className="px-6 py-6 text-sm text-ink-soft">{err}</p>;
  if (!ch) return <p className="px-6 py-6 text-sm text-mute">채널을 불러오는 중…</p>;

  const next = BUTTONS.find((b) => ch.subs < b.at);
  const got = BUTTONS.filter((b) => ch.subs >= b.at);
  const prevAt = got.at(-1)?.at ?? 0;
  const pct = next ? Math.max(2, Math.round(((ch.subs - prevAt) / (next.at - prevAt)) * 100)) : 100;
  const p = ch.parts;
  const rows = [
    { label: "👥 구독한 사람", value: p.fans, note: `${p.followers}명 × 1,000` },
    { label: "🎬 오늘 촬영", value: p.mission, note: "맞히면 50, 틀려도 10" },
    { label: "✂️ 편집실", value: p.edit, note: "맞히면 50, 틀려도 10" },
    { label: "🎙️ 녹음 부스", value: p.booth ?? 0, note: "맞히면 50, 틀려도 10" },
    { label: "🎤 인터뷰 부스", value: p.interview ?? 0, note: "맞힌 질문 20, 틀려도 5" },
    { label: "📇 매니저 데스크", value: p.manager ?? 0, note: "맞힘 50, 틀려도 10" },
    { label: "🖼️ AI 갤러리", value: p.gallery, note: `출품 ${p.entries}번 × 300, 받은 표 ${p.votes}개 × 100` },
    { label: "📝 게시글 좋아요와 댓글", value: p.posts ?? 0, note: `좋아요 ${p.likes ?? 0}개 × 20, 댓글 ${p.comments ?? 0}개 × 30` },
    { label: "🏆 주제전 순위", value: p.rank, note: `1등 3,000, 2등 1,500, 3등 800${p.wins ? `, 1등 ${p.wins}번` : ""}` },
  ];
  const [, mm] = ch.month.split("-");

  return (
    <div className="space-y-5 px-6 py-5">
      <section className="rounded-2xl bg-ink px-5 py-4 text-paper">
        <div className="flex items-center gap-3">
          <ChannelFace c={{ ...ch.me, photo: ch.me.realPhoto, name: ch.me.realName }} size={56} />
          <div className="min-w-0 flex-1">
            <p className="truncate text-lg font-bold">{channelTitle({ name: ch.me.realName, nickname: ch.me.nickname })}</p>
            <p className="text-xs text-paper/70">구독한 사람 {ch.me.followers}명{ch.me.hiddenByReports ? ", 신고가 쌓여 남에게는 이름과 사진이 숨겨져 보여요" : ""}</p>
          </div>
          <button type="button" onClick={() => setEdit((v) => !v)} className="shrink-0 rounded-full bg-paper/15 px-3 py-1.5 text-xs font-bold hover:bg-paper/25">{edit ? "닫기" : "채널 꾸미기"}</button>
        </div>
        <p className="mt-3 text-xs font-bold text-paper/70">구독자</p>
        <p className="text-4xl font-bold tabular-nums">{ch.subs.toLocaleString("ko-KR")}<span className="ml-1 text-lg font-bold text-paper/70">명</span></p>
        <p className="mt-1 text-sm text-paper/80">
          {got.length ? got.map((b) => `${b.icon} ${b.name}`).join(", ") : "아직 받은 버튼이 없어요"}
          {`, 이번 달 +${ch.monthSubs.toLocaleString("ko-KR")}`}{ch.rank ? `, ${Number(mm)}월 ${ch.rank}위 / ${ch.total}채널` : ""}
        </p>
        {next ? (
          <div className="mt-3">
            <div className="h-2 overflow-hidden rounded-full bg-paper/20"><div className="h-full rounded-full bg-mocha" style={{ width: `${pct}%` }} /></div>
            <p className="mt-1 text-xs text-paper/70">{next.icon} {next.name}까지 {(next.at - ch.subs).toLocaleString("ko-KR")}명</p>
          </div>
        ) : <p className="mt-3 text-xs text-paper/70">💎 모든 버튼을 받았어요!</p>}
      </section>

      {note && <p className="rounded-xl bg-mocha-tint px-4 py-2 text-sm font-bold text-mocha-deep" role="status">{note}</p>}
      {edit && <ChannelEditor ch={ch} busy={busy} onSave={async (b) => { if (await run(b)) setEdit(false); }} />}

      <div role="tablist" aria-label="내 채널 보기" className="flex gap-1 rounded-full bg-cream p-1">
        {([["posts", "📝 내 게시글"], ["rank", `📺 ${Number(mm)}월 순위`], ["fans", `👥 나를 구독한 사람 ${ch.fans.length}`], ["where", "📊 구독자 어디서"]] as const).map(([k, label]) => (
          <button key={k} type="button" role="tab" aria-selected={tab === k} onClick={() => setTab(k)}
            className={`flex-1 rounded-full px-3 py-1.5 text-xs font-bold ${tab === k ? "bg-paper text-mocha-deep shadow-sm" : "text-ink-soft hover:text-ink"}`}>{label}</button>
        ))}
      </div>
      {tab === "posts" && <ChannelPosts channelKey={ch.me.key} showHead={false} />}
      {tab === "rank" && (
        <section>
          <h3 className="text-sm font-bold">📺 {Number(mm)}월 인기 채널 <span className="text-xs font-normal text-mute">이번 달 늘어난 구독자, 매달 1일 새로 시작</span></h3>
          <p className="mt-1 text-xs text-mocha-deep">🎁 다음 달 1일에 1위 500, 2위 300, 3위 200 발자국을 선물해요. 같은 수치면 같은 등수예요.</p>
          {ch.top.length ? (
            <ol className="mt-2 space-y-1">
              {ch.top.map((t) => (
                <li key={t.key} className={`rounded-xl px-3 py-2 text-sm ${t.mine ? "bg-mocha-tint" : "bg-cream"}`}>
                  <div className="flex items-center gap-2">
                    <span className="w-6 shrink-0 tabular-nums text-mute">{t.rank}</span>
                    <ChannelFace c={t} size={32} />
                    <button type="button" onClick={() => openChannel(t.key)} className="min-w-0 flex-1 text-left hover:underline" title="채널 보기"><b className="block truncate">{channelTitle(t)}{t.mine ? " (나)" : ""}</b><span className="text-xs text-mute">{t.nickname}, 구독한 사람 {t.followers}명</span></button>
                    <span className="shrink-0 tabular-nums">+{subsText(t.subs)}</span>
                    {!t.mine && (
                      <button type="button" disabled={busy} onClick={() => void run({ do: "subscribe", key: t.key })}
                        className={`shrink-0 rounded-full px-3 py-1 text-xs font-bold ${t.subscribed ? "bg-line text-ink-soft" : "bg-ink text-paper"}`}>{t.subscribed ? "구독 중" : "구독"}</button>
                    )}
                    {!t.mine && <button type="button" aria-label="신고" title="신고" onClick={() => setReportOf(reportOf === t.key ? null : t.key)} className="shrink-0 text-xs text-mute">⋯</button>}
                  </div>
                  {reportOf === t.key && (
                    <div className="mt-2 flex flex-wrap gap-1 pl-8">
                      <span className="text-xs text-mute">신고 이유:</span>
                      {(Object.keys(PHOTO_REASONS) as PhotoReason[]).map((k) => (
                        <button key={k} type="button" disabled={busy} onClick={async () => { await run({ do: "report", key: t.key, reason: k }); setReportOf(null); }}
                          className="rounded-full border border-line px-2 py-0.5 text-xs">{PHOTO_REASONS[k]}</button>
                      ))}
                    </div>
                  )}
                </li>
              ))}
            </ol>
          ) : <p className="mt-2 text-sm text-mute">이번 달은 아직 채널이 없어요. 오늘 촬영부터 시작해 보세요.</p>}
        </section>
      )}
      {tab === "fans" && (
        <section>
          <h3 className="text-sm font-bold">👥 나를 구독한 사람</h3>
          {ch.fans.length
            ? <p className="mt-2 text-sm text-ink-soft">{ch.fans.map((f) => f.nickname).join(", ")}</p>
            : <p className="mt-2 text-sm text-mute">아직 없어요. 마을에서 캐릭터를 누르면 나오는 카드에서도 서로 구독할 수 있어요.</p>}
        </section>
      )}
      {tab === "where" && (
        <section>
          <h3 className="text-sm font-bold">구독자는 어디서 왔나 <span className="text-xs font-normal text-mute">처음부터 모은 누적</span></h3>
          <ul className="mt-2 divide-y divide-line rounded-2xl border border-line">
            {rows.map((r) => (
              <li key={r.label} className="flex items-center justify-between gap-3 px-4 py-2.5 text-sm">
                <span><span className="font-bold">{r.label}</span><span className="ml-2 text-xs text-mute">{r.note}</span></span>
                <span className="shrink-0 font-bold tabular-nums">+{r.value.toLocaleString("ko-KR")}</span>
              </li>
            ))}
          </ul>
          <p className="mt-2 text-xs text-mute">구독자는 사거나 바꿀 수 없어요. 연습 문제는 세지 않아요. 구독은 한 채널에 한 번, 내 채널은 구독할 수 없어요.</p>
        </section>
      )}
    </div>
  );
}

/** 채널 이름 · 사진 바꾸기. 사진을 올릴 때만 「내가 찍었거나 써도 되는 사진」 확인이 필요하다 */
function ChannelEditor({ ch, busy, onSave }: { ch: ChannelState; busy: boolean; onSave: (b: object | FormData) => void }) {
  const [name, setName] = useState(ch.me.realName ?? "");
  const [file, setFile] = useState<File | null>(null);
  const [agree, setAgree] = useState(false);
  const [msg, setMsg] = useState("");
  const save = async () => {
    setMsg("");
    if (!file) return onSave({ do: "name", name });
    if (!agree) return setMsg("사진을 올리려면 아래 확인에 체크해 주세요.");
    try {
      const small = await compressImage(file);
      if (small.size > MAX_UPLOAD_BYTES) return setMsg("사진이 너무 커요.");
      const fd = new FormData(); fd.append("file", small, "photo.webp"); fd.append("name", name); fd.append("agree", "yes");
      onSave(fd);
    } catch { setMsg("사진을 읽지 못했어요. 다른 사진으로 해 주세요."); }
  };
  return (
    <section className="space-y-3 rounded-2xl border border-line px-4 py-4">
      <label className="block text-sm font-bold">채널 이름
        <input value={name} maxLength={CHANNEL_NAME_MAX} onChange={(e) => setName(e.target.value)} placeholder={`${ch.me.nickname}의 채널`}
          className="mt-1 block w-full rounded-xl border border-line-strong px-3 py-2 text-sm font-normal" />
      </label>
      <div className="text-sm font-bold">채널 사진
        <div className="mt-1"><ImagePicker file={file} onChange={setFile} /></div>
      </div>
      {file && (
        <label className="flex items-start gap-2 text-xs text-ink-soft">
          <input type="checkbox" checked={agree} onChange={(e) => setAgree(e.target.checked)} className="mt-0.5" />
          <span>내가 찍었거나 써도 되는 사진이에요. 다른 사람 얼굴, 남의 캐릭터, 상표는 올리지 않아요. 스튜디오에 오는 사람 모두에게 보이고, 신고가 3번 쌓이면 숨겨져요.</span>
        </label>
      )}
      {msg && <p className="text-xs font-bold text-mocha-deep">{msg}</p>}
      <div className="flex gap-2">
        <button type="button" disabled={busy} onClick={() => void save()} className="rounded-full bg-ink px-4 py-2 text-sm font-bold text-paper disabled:opacity-50">{busy ? "저장 중…" : "저장"}</button>
        {ch.me.realPhoto && !file && <button type="button" disabled={busy} onClick={() => onSave({ do: "name", name, clearPhoto: true })} className="rounded-full border border-line px-4 py-2 text-sm">사진 빼기</button>}
      </div>
    </section>
  );
}
