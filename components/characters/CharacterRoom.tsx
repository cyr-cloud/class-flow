"use client";
import { track } from "@/lib/analytics";

// 「내 캐릭터」 화면 (GAME-25, 2026-11-30 확정 구성). 레벨·발자국·알·대표 저장은 아직 예시다.

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { COLLECTIONS, FIRST_COLLECTION, GRADES, cardMeta, forSale, LEVEL_GIVEN_LAST, levelText, type Character, type CostumeFile } from "@/lib/characters/model";
import { footprintsChanged } from "@/lib/footprints/changed";
import { tellProfileChanged } from "@/lib/characters/mine";
import { guideSteps, guideStore, withRo } from "@/lib/characters/guide";
import type { EggFiles } from "@/lib/characters/store";
import { NOTICES_CHANGED } from "@/components/notices/Letter";
import EggGift from "./EggGift";
import Wardrobe from "./Wardrobe";
import PetCollection from "./PetCollection";
import WingShopPreview from "@/components/space/WingShopPreview";
import type { Nest } from "@/lib/space/nest";
import { PETS } from "@/lib/space/pets";
import { saveVoice, voiceOn } from "@/lib/characters/voicePref";
import { LINES, lineAt } from "@/lib/characters/lines";
import styles from "./CharacterRoom.module.css";

const PREVIEW_POINTS = 640;
const PREVIEW_LEVEL = 12;
const FILTERS = ["전체", "모은 것", "못 모은 것"] as const;
// 마스터 진행률 예시 (실제 학습 기록 연결 전)
const GOALS: Record<string, [string, number, number][]> = {
  아르카: [["AI 인정 강의 완주", 1, 3], ["AI 차시 완료", 14, 30]],
  에테르: [["한 컬렉션 모으기", 8, 16], ["차시 완료", 31, 40]],
  크로노: [["학습한 날", 27, 200]],
};
const GRADE_CLASS: Record<string, string> = { 희귀: styles.rare, 전설: styles.legend, 마스터: styles.master, 유니크: styles.unique };
const cx = (...names: (string | false | undefined)[]) => names.filter(Boolean).join(" ");

interface Props {
  roster: Character[];
  images: Record<number, string>;
  held: Record<number, string>;
  walks: Record<number, string>;
  dances?: Record<number, string>;
  videos: Record<number, string>;
  backgrounds: Record<string, string>;
  owned: number[];
  costumes?: CostumeFile[];
  /** 저장해 둔 대표 캐릭터 */
  avatar?: number;
  /** 첫 안내를 해 주는 우드 그림 */
  guide?: string;
  /** 실제 기록으로 볼 때(가입 첫날 해 보기). 없으면 예시 미리보기 */
  real?: { signupOpened: boolean; egg: EggFiles | null; admin: boolean; level: number; footprints: number };
  /** 펫 컬렉션(GAME-82): 내 드래곤과 그림. 없으면 상위 탭을 보이지 않는다 */
  wingPreviewAllowed?: boolean;
  pets?: { nest: Nest | null; images: Record<string, string> };
  /** 다음에 열릴 컬렉션(학생 화면). 그 컬렉션 캐릭터를 한 명만 얻어도 열린다 */
  next?: { name: string; level: number | null; prev: string | null; have: number; total: number } | null;
}

const NO_COSTUMES: CostumeFile[] = [];

/** 얻는 방법 글을 짧게: 가입 알 6명은 「가입 첫 알(6명 중 1명) · 못 받으면 Lv.2~6에 차례로」 */
function gainText(how: string, id: number): string {
  if (how.startsWith("가입 알")) return "가입 첫 알(6명 중 1명) · 못 받은 캐릭터는 Lv.2~6에 차례로";
  // 레벨로 주는 캐릭터(GAME-142): 함께 채울 조건은 아직 없어서 레벨만 보여 준다
  const lv = id <= LEVEL_GIVEN_LAST ? levelText(how) : null;
  if (lv) return `${lv}에 받아요 · 발자국 상점에서 먼저 데려올 수도 있어요`;
  return how;
}

const NO_DANCES: Record<number, string> = {};

export default function CharacterRoom({ roster, images: baseImages, held: baseHeld, walks: baseWalks, dances = NO_DANCES, videos, backgrounds, owned, costumes = NO_COSTUMES, avatar, guide, real, pets, next, wingPreviewAllowed = false }: Props) {
  const [worn, setWorn] = useState<Record<string, boolean>>({});
  const [wardrobe, setWardrobe] = useState<{ focus: number | null } | null>(null);
  const closet = costumes.map((c) => ({ ...c, wearing: worn[`${c.id}-${c.costume}`] ?? c.wearing }));
  const dressed = new Map(closet.filter((c) => c.wearing).map((c) => [c.id, c]));
  const dress = (base: Record<number, string>, pick: (c: CostumeFile) => string | undefined) => {
    const out = { ...base };
    for (const [id, c] of dressed) { const src = pick(c); if (src) out[id] = src; else delete out[id]; }
    return out;
  };
  const images = dress(baseImages, (c) => c.image);
  const [wingPreview, setWingPreview] = useState(false);
  const canTryWings = wingPreviewAllowed || process.env.NODE_ENV === "development";
  const held = dress(baseHeld, (c) => c.held);
  const walks = dress(baseWalks, (c) => c.walk);
  const router = useRouter();
  const points = real ? real.footprints : PREVIEW_POINTS;
  const eggs = real ? (real.signupOpened ? 0 : 1) : 2;
  const collections = COLLECTIONS.filter(({ name }) => roster.some((c) => c.col === name));
  const [fresh, setFresh] = useState<string | null>(null);
  const has = new Set(owned);
  const [wanted, setCol] = useState(FIRST_COLLECTION);
  // 방금 열린 컬렉션은 화면을 새로 읽기 전까지 목록에 없다
  const col = collections.some(({ name }) => name === wanted) ? wanted : FIRST_COLLECTION;
  const [filter, setFilter] = useState<(typeof FILTERS)[number]>("전체");
  const [pick, setRep] = useState<number>();
  const rep = [pick, avatar, owned[0]].find((id) => id !== undefined && has.has(id));
  const [openId, setOpenId] = useState<number | null>(null);
  const tabs = useRef<HTMLDivElement>(null);
  const [kind, setKind] = useState<"char" | "pet">("char");

  const list = roster.filter((c) => c.col === col);
  const mine = list.filter((c) => has.has(c.id));
  const shown = list.filter((c) => filter === "전체" || (filter === "모은 것") === has.has(c.id));
  const repChar = roster.find((c) => c.id === rep);
  const opened = roster.find((c) => c.id === openId) ?? null;

  // 첫 안내: 지금 할 일 하나만 알려 주고, 직접 해 보면 다음으로 넘어간다
  const finished = useSyncExternalStore(guideStore.subscribe, guideStore.read, guideStore.server) === "done";
  const [at, setAt] = useState(0);
  const room = useRef<HTMLDivElement>(null);
  const steps = guideSteps({ egg: !!real && !real.signupOpened, people: mine.length > 0, locked: shown.some((c) => !has.has(c.id)), tabs: collections.length > 0, closet: !!real || closet.length > 0 });
  const step = finished ? undefined : steps[Math.min(at, steps.length - 1)];
  const nextStep = () => { if (at + 1 < steps.length) setAt(at + 1); else { guideStore.write("done"); setAt(0); } };
  function open(id: number) {
    setOpenId(id);
    if (step?.key === "scene") setAt(at + 1);
  }
  function close() {
    setOpenId(null);
    if (step?.key === "how") nextStep();
  }
  const stepKey = step?.key;
  useEffect(() => {
    if (!stepKey || stepKey === "how") return;
    const el = room.current?.querySelector("[data-coach=true]");
    if (!el) return;
    const r = el.getBoundingClientRect();
    // 이미 보이면 움직이지 않는다(아래 안내 상자에 가려지는 곳은 빼고)
    if (r.top < 60 || r.bottom > innerHeight - 190) el.scrollIntoView({ block: "center", behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  }, [stepKey]);

  // 누르는 즉시 바꾸고, 저장에 실패하면 되돌린다
  async function wear(c: CostumeFile, on: boolean) {
    const key = `${c.id}-${c.costume}`;
    // 옷은 한 번에 한 벌
    const others = on ? Object.fromEntries(costumes.filter((x) => x.id === c.id && x.costume !== c.costume).map((x) => [`${x.id}-${x.costume}`, false])) : {};
    setWorn((w) => ({ ...w, ...others, [key]: on }));
    if (c.preview) return;
    const r = await fetch("/api/characters/wear", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id: c.id, on, costume: c.costume }) }).catch(() => null);
    if (r?.ok) { if (c.id === rep) tellProfileChanged(); return; }
    setWorn((w) => ({ ...w, [key]: !on }));
    alert("갈아입지 못했어요. 잠시 뒤 다시 해 주세요.");
  }

  // 마을에도 이 캐릭터로 들어간다. 저장에 실패하면 되돌린다.
  async function choose(id: number) {
    const before = rep;
    setRep(id);
    setOpenId(null);
    const r = await fetch("/api/characters/avatar", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id }) }).catch(() => null);
    if (r?.ok) { tellProfileChanged(); track("character_pick", { from: "room" }); return; }
    setRep(before);
    alert("대표 캐릭터를 정하지 못했어요. 잠시 뒤 다시 해 주세요.");
  }

  // 발자국으로 데려오기(GAME-139). 값·잔액은 DB가 다시 확인한다
  const [buying, setBuying] = useState(false);
  async function buy(c: Character) {
    if (buying || !confirm(`발자국 ${c.price}개로 ${c.name}을(를) 데려올까요?`)) return;
    setBuying(true);
    const r = await fetch("/api/characters/buy", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id: c.id, expected: Number(c.price) }) }).catch(() => null);
    const msg = r ? ((await r.json().catch(() => null))?.message as string | undefined) : undefined;
    setBuying(false);
    if (!r?.ok) { alert(msg ?? "데려오지 못했어요. 잠시 뒤 다시 해 주세요."); router.refresh(); return; }
    footprintsChanged(); tellProfileChanged(); router.refresh();
  }

  async function reset() {
    if (!confirm("내 알과 캐릭터 기록을 지우고 가입 첫날로 되돌릴까요?")) return;
    const r = await fetch("/api/characters/reset", { method: "POST" }).catch(() => null);
    if (!r?.ok) { alert("되돌리지 못했어요. 잠시 뒤 다시 해 주세요."); return; }
    setCol(FIRST_COLLECTION);
    setFresh(null);
    setWorn({});
    setRep(undefined);
    window.dispatchEvent(new Event(NOTICES_CHANGED));
    router.refresh();
  }

  useEffect(() => {
    const box = tabs.current;
    const on = box?.querySelector<HTMLElement>("[aria-pressed=true]");
    if (box && on) box.scrollLeft = on.offsetLeft - box.offsetLeft - 16;
  }, [col, collections.length]);

  const percent = (n: number, all: number) => `${all ? (n / all) * 100 : 0}%`;

  return (
    <div className={styles.room} ref={room}>
      <div className={styles.head}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <div className={styles.me}>{repChar && <img src={images[repChar.id]} alt={`대표 캐릭터 ${repChar.name}`} />}</div>
        <div>
          <h1>내 캐릭터</h1>
          <p>{real ? (has.size ? `${has.size}명을 모았어요` : "아직 모은 캐릭터가 없어요") : `${roster.length}명 중 ${has.size}명을 모았어요`}</p>
        </div>
        <div className={styles.wallet}>
          <div>레벨<b>Lv.{real ? real.level : PREVIEW_LEVEL}</b></div>
          <div>🐾 발자국<b>{points}</b></div>
          <div>알<b>{eggs}개</b></div>
          {(real || closet.length > 0) && <button type="button" className={styles.closet} data-coach={stepKey === "closet"} onClick={() => setWardrobe({ focus: null })}><span aria-hidden="true">👗</span> 옷장<b>{closet.filter((c) => !c.locked).length}벌</b></button>}
        </div>
      </div>

      <Link href="/space" className={styles.village} data-coach={stepKey === "village"} onClick={() => { if (stepKey === "village") guideStore.write("done"); }}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {repChar && <img src={images[repChar.id]} alt="" />}
        <span><b>같이 공부하기</b>{repChar ? `${withRo(repChar.name)} 마을에 들어가 함께 공부하는 사람들을 만나요` : "마을에 들어가 함께 공부하는 사람들을 만나요"}</span>
        <i aria-hidden="true">마을로 들어가기 →</i>
      </Link>

      {real?.egg && (real.signupOpened ? real.admin && (
        <EggGift files={real.egg} kind="test" title="관리자 확인용 알" note="안 모은 캐릭터 중 1명 · 마스터 제외 · 컬렉션 열리는 모습 확인용, 학생에게는 없어요" onSeen={(r) => { setCol(r.character.col); setFilter("전체"); setFresh(r.opened); }} />
      ) : (
        <div className={styles.coached} data-coach={stepKey === "egg"}><EggGift files={real.egg} kind="signup" title="첫 캐릭터 알이 도착했어요" note="시작 캐릭터 6명 중 1명 · 확률은 모두 1/6" /></div>
      ))}

      {(pets || canTryWings) && (
        <div className={styles.kinds} role="group" aria-label="컬렉션 종류">
          <button type="button" aria-pressed={kind === "char"} onClick={() => setKind("char")}>캐릭터 컬렉션<i>{has.size}/{roster.length}</i></button>
          {pets && <button type="button" aria-pressed={kind === "pet"} onClick={() => setKind("pet")}>🐉 펫 컬렉션<i>{pets.nest?.pets.length ?? 0}/{PETS.length}</i></button>}
          {canTryWings && <button type="button" onClick={() => setWingPreview(true)}>날개 체험<i>5종</i></button>}
        </div>
      )}

      {canTryWings && wingPreview && <WingShopPreview tryOnly avatar={repChar ? images[repChar.id] : undefined} onClose={() => setWingPreview(false)} />}
      {kind === "pet" && pets ? <PetCollection nest={pets.nest} images={pets.images} bg={backgrounds["중세 왕국"]} /> : <>
      <div className={styles.tabs} ref={tabs} data-coach={stepKey === "tabs"}>
        {collections.map(({ name }) => {
          const all = roster.filter((c) => c.col === name);
          return (
            <button key={name} type="button" className={styles.tab} aria-pressed={name === col} onClick={() => { setCol(name); setFilter("전체"); if (name !== fresh) setFresh(null); }}>
              {name}<i>{all.filter((c) => has.has(c.id)).length}/{all.length}</i>{name === fresh && <b className={styles.fresh}>NEW</b>}
            </button>
          );
        })}
      </div>

      <Stage key={`${col}-${mine.map((c) => c.id)}`} people={mine} images={images} held={held} walks={walks} bg={backgrounds[col]} coach={stepKey === "scene"} onOpen={open} />

      <div className={styles.bar}>
        <b>{col} {mine.length}/{list.length}</b>
        <div className={styles.prog}><i style={{ width: percent(mine.length, list.length) }} /></div>
        <div className={styles.filters}>
          {FILTERS.map((f) => (
            <button key={f} type="button" aria-pressed={f === filter} onClick={() => setFilter(f)}>{f}</button>
          ))}
        </div>
      </div>

      {shown.length === 0 && <p className={styles.none}>이 조건에 맞는 캐릭터가 없어요.</p>}
      {GRADES.map((g) => {
        const group = shown.filter((c) => c.g === g);
        if (!group.length) return null;
        const all = list.filter((c) => c.g === g);
        const firstLocked = shown.find((c) => !has.has(c.id))?.id;
        return (
          <section key={g}>
            <h2 className={styles.grade}>{g}<i>{all.filter((c) => has.has(c.id)).length}/{all.length}</i></h2>
            <div className={styles.grid}>
              {group.map((c) => {
                const got = has.has(c.id);
                return (
                  <button key={c.id} type="button" onClick={() => open(c.id)} data-coach={stepKey === "locked" && c.id === firstLocked} className={cx(styles.card, got ? GRADE_CLASS[g] : styles.locked, c.id === rep && styles.rep)}>
                    {/* 대표는 위쪽 표시로, 아래 줄에는 늘 직업(2026-12-02 사용자 요청) */}
                    {got && c.id === rep && <em className={styles.repTag}>대표</em>}
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={images[c.id]} alt="" loading="lazy" />
                    <b>{c.name}</b>
                    <span>{got ? c.job : g === "유니크" ? "주인 전용" : g === "마스터" ? "목표 달성" : (c.how.startsWith("가입 알") ? "알 · Lv.2~6" : `${c.how.match(/Lv\.\d+/)?.[0] ?? `발자국 ${c.price}`}에 획득`)}</span>
                  </button>
                );
              })}
            </div>
          </section>
        );
      })}

      {next && (
        <p className={styles.nextCol}>
          🔓 다음 컬렉션 <b>「{next.name}」</b>은 {next.prev && next.total > 0 && <><b>「{next.prev}」 기본 캐릭터 {next.total}명을 모두 모으거나</b>(지금 {next.have}/{next.total}명) </>}그 컬렉션 캐릭터를 <b>한 명만 얻어도</b> 열려요.
          {next.level ? ` Lv.${next.level}에 첫 캐릭터를 받아요.` : ""}
          {next.name === "중세 왕국" && new Date().getMonth() === 11 ? " 12월에는 🎁 크리스마스 선물상자에서도 나와요." : ""}
        </p>
      )}

      <p className={styles.foot}>캐릭터를 누른 채 끌면 집어 들 수 있어요. {real ? "알과 모은 캐릭터는 실제 기록이에요. 발자국은 마을 출석과 강아지 퀴즈로 모아요. 사는 것은 준비 중이에요. " : "관리자 미리보기라 모은 캐릭터·레벨·발자국·알·목표 숫자는 예시예요. 대표 캐릭터와 의상은 실제로 저장돼요."}{real?.admin && <button type="button" className={styles.again} onClick={() => void reset()}>가입 첫날로 되돌리기 (관리자 확인용)</button>}</p>
      </>}

      {!finished || <button type="button" className={styles.guideAgain} onClick={() => { setAt(0); guideStore.write(""); }}>🐾 안내 다시 보기</button>}

      {step && step.key !== "how" && !opened && !wardrobe && (
        <div className={styles.coach} role="status">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {guide && <img src={guide} alt="안내하는 강아지 우드" />}
          <div>
            <b>{step.title}</b>
            <p>{step.text}</p>
          </div>
          <div className={styles.coachEnd}>
            {steps.length > 1 && <small>{Math.min(at, steps.length - 1) + 1} / {steps.length}</small>}
            {!step.act && <button type="button" className={styles.coachNext} onClick={nextStep}>{at + 1 < steps.length ? "다음" : "알겠어요"}</button>}
            <button type="button" className={styles.coachSkip} onClick={() => { guideStore.write("done"); setAt(0); }}>건너뛰기</button>
          </div>
        </div>
      )}

      {wardrobe && <Wardrobe costumes={closet} roster={roster} bases={baseImages} dances={dances} focus={wardrobe.focus} onWear={(c, on) => void wear(c, on)} onBought={() => router.refresh()} onClose={() => setWardrobe(null)} />}

      {opened && (
        <Detail
          key={opened.id}
          c={opened}
          got={has.has(opened.id)}
          points={points}
          isRep={opened.id === rep}
          image={images[opened.id]}
          video={has.has(opened.id) ? videos[opened.id] : undefined}
          onWardrobe={closet.some((c) => c.id === opened.id) ? () => { setOpenId(null); setWardrobe({ focus: opened.id }); } : undefined}
          bg={backgrounds[opened.col]}
          coach={step?.key === "how" ? { title: step.title, text: step.text } : undefined}
          onRep={() => void choose(opened.id)}
          onBuy={real && forSale(opened.id) ? () => void buy(opened) : undefined}
          buying={buying}
          onClose={close}
        />
      )}
    </div>
  );
}

/** 캐릭터 소개 카드. 마을 「내 모습 바꾸기」에서도 쓴다(2026-12-03 사용자 요청) */
export function Detail({ c, got, points, isRep, image, video: clipUrl, videoOnAsk, bg, coach, onWardrobe, onRep, onBuy, buying, onClose }: {
  /** videoOnAsk: 의상을 입고 있어 처음엔 그 옷 그림을 보여 주고, 「소개 영상 보기」를 눌러야 (기본 옷) 영상을 튼다(2026-12-03 사용자 요청) */
  c: Character; got: boolean; points: number; isRep: boolean; image: string; video?: string; videoOnAsk?: boolean; bg: string; coach?: { title: string; text: string }; onWardrobe?: () => void; onRep: () => void; onBuy?: () => void; buying?: boolean; onClose: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const clip = useRef<HTMLVideoElement>(null);
  const [broken, setBroken] = useState(false);
  const [asked, setAsked] = useState(!videoOnAsk);
  const video = asked ? clipUrl : undefined;
  const [ready, setReady] = useState(false);
  const [sound, setSound] = useState(false);
  const [line, setLine] = useState("");
  const heardTo = useRef(0);
  const lines = LINES[c.id] ?? [];
  useEffect(() => { if (!ref.current?.open) ref.current?.showModal(); }, []);
  // 카드를 열면 소리와 함께 한 번, 그다음부터는 소리 없이 되풀이한다. 소리를 꺼 두었으면 처음부터 소리 없이.
  // 움직임 줄이기 설정이면 저절로 재생하지 않고 재생 단추를 보여 준다
  useEffect(() => {
    const v = clip.current;
    if (!v) return;
    let alive = true;
    const quiet = () => { if (!alive) return; v.muted = true; setSound(false); v.play().catch(() => { if (alive) v.controls = true; }); };
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) v.controls = true;
    else if (!voiceOn()) quiet();
    else {
      v.muted = false;
      // 브라우저가 소리를 막으면 소리 없이 보여 준다
      v.play().then(() => { if (alive) setSound(true); }, quiet);
    }
    return () => { alive = false; v.pause(); };
  }, [video]);
  function toggleSound() {
    const v = clip.current;
    if (!v) return;
    if (sound) { saveVoice(false); v.muted = true; setSound(false); setLine(""); return; }
    saveVoice(true);
    v.currentTime = 0;
    heardTo.current = 0;
    v.muted = false;
    v.play().then(() => setSound(true), () => { v.muted = true; });
  }
  // 말은 한 번만 한다. 영상이 처음으로 돌아가면 소리를 끈다
  function follow() {
    const v = clip.current;
    if (!v || v.muted) return;
    if (v.currentTime + 1 < heardTo.current) { v.muted = true; heardTo.current = 0; setSound(false); setLine(""); return; }
    heardTo.current = v.currentTime;
    setLine(lineAt(lines, v.currentTime));
  }
  const master = c.g === "마스터" || c.g === "유니크";
  const lack = Number(c.price) - points;
  return (
    <dialog ref={ref} className={styles.dialog} aria-label={c.name} onClose={onClose} onClick={(e) => { if (e.target === ref.current) ref.current?.close(); }}>
      <div className={styles.detail}>
        <div className={cx(styles.pic, !got && styles.picLocked)} style={{ backgroundImage: `url("${bg}")` }}>
          {/* 영상이 있으면 준비될 때까지 불러오는 중을 보여 준다(다른 옷의 그림이 잠깐 비치지 않게). 영상이 없거나 못 열면 그림 */}
          {video && !broken ? !ready && <p className={styles.loading} role="status"><i aria-hidden="true" />불러오는 중</p> : (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={image} alt="" />
          )}
          {video && !broken && (
            <video ref={clip} data-ready={ready} src={video} muted loop playsInline preload="auto" aria-label={`${c.name}의 소개 영상`} onTimeUpdate={follow} onLoadedData={() => setReady(true)} onError={() => setBroken(true)} />
          )}
          {/* 의상을 입은 카드: 옷 그림 위에 영상 보기 단추. 영상을 보다가 입은 옷 그림으로 돌아갈 수도 있다 */}
          {clipUrl && videoOnAsk && !broken && (!video ? (
            <button type="button" className={styles.playClip} onClick={() => { setReady(false); setAsked(true); }}>▶ 소개 영상 보기<small>기본 옷으로 나와요</small></button>
          ) : ready && <button type="button" className={styles.backToOutfit} onClick={() => { setAsked(false); setSound(false); setLine(""); }}>👕 입은 옷 보기</button>)}
          {video && !broken && ready && (
            <>
              {/* AI로 만든 영상·목소리임을 눈에 보이게 알린다(LEGAL-17, 2026-12-02 사용자 요청) */}
              <p className={styles.aiMark}>AI로 만든 영상·목소리</p>
              {sound && line && <p className={styles.caption}>{line}</p>}
              <button type="button" className={styles.sound} aria-pressed={sound} onClick={toggleSound}>{sound ? "🔇 소리 끄기" : "🔊 목소리 듣기"}</button>
            </>
          )}
        </div>
        <div className={styles.text}>
          <button type="button" className={styles.close} aria-label="닫기" onClick={() => ref.current?.close()}>×</button>
          <div className={styles.meta}>{c.col === c.g ? c.g : `${c.col} · ${c.g}`}</div>
          <h2>{c.name}</h2>
          <div className={styles.meta}>{cardMeta(c)}</div>
          {got ? <><p className={styles.say}>“{c.say}”</p><p>{c.story}</p></> : <p className={styles.meta}>데려오면 이야기가 열려요.</p>}
          <div className={styles.how} data-coach={!!coach}>
            {coach && <p className={styles.coachHere}><b>👇 {coach.title}</b>{coach.text}</p>}
            {/* 얻는 길을 줄마다 나눠 보여 준다(2026-12-02 사용자 요청: 획득 · 구매) */}
            {master ? <><b>얻는 방법</b> · {c.how}</> : (
              <dl className={styles.ways}>
                <dt>획득</dt><dd>{gainText(c.how, c.id)}</dd>
                <dt>알</dt><dd>나올 확률 {c.odds}</dd>
                <dt>구매</dt><dd>발자국 {c.price}</dd>
              </dl>
            )}
          </div>
          {!got && GOALS[c.name] && (
            <div className={styles.goal}>
              {GOALS[c.name].map(([t, n, all]) => (
                <div key={t}><div><span>{t}</span><span>{n}/{all}</span></div><div className={styles.prog}><i style={{ width: `${(n / all) * 100}%` }} /></div></div>
              ))}
            </div>
          )}
          <div className={styles.actions}>
            {got && <button type="button" className={styles.cta} disabled={isRep} onClick={onRep}>{isRep ? "지금 대표 캐릭터예요" : "대표 캐릭터로 정하기"}</button>}
            {!got && !master && <button type="button" className={styles.cta} disabled={!onBuy || lack > 0 || buying} onClick={onBuy}>{!onBuy ? "아직 데려올 수 없어요" : lack > 0 ? `발자국 ${lack} 더 필요해요` : buying ? "데려오는 중…" : `🐾 발자국 ${c.price}로 데려오기`}</button>}
            {onWardrobe && <button type="button" className={cx(styles.cta, styles.ghost)} onClick={onWardrobe}>👗 옷장 열기</button>}
          </div>
        </div>
      </div>
    </dialog>
  );
}

// 여러 명이 동시에 움직이므로 React 상태 대신 DOM을 직접 옮긴다.
// 짧게 누르면 카드, 누른 채 끌면 집어 든다(GAME-26).
function Stage({ people, images, held, walks, bg, coach, onOpen }: {
  people: Character[]; images: Record<number, string>; held: Record<number, string>; walks: Record<number, string>; bg: string; coach?: boolean; onOpen: (id: number) => void;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const n = people.length;
  const perRow = n > 8 ? Math.ceil(n / 3) : n > 4 ? Math.ceil(n / 2) : n;
  const rows = perRow ? Math.ceil(n / perRow) : 0;
  const spots = people.map((c, i) => {
    const row = Math.floor(i / perRow);
    const count = Math.min(perRow, n - row * perRow);
    return { c, x: 10 + (80 * ((i % perRow) + 0.5)) / count + (row % 2 ? 3 : -3), y: rows === 1 ? 78 : 64 + (row * 32) / (rows - 1) };
  });

  useEffect(() => {
    const stage = ref.current;
    if (!stage) return;
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const drop = stage.querySelector<HTMLElement>("[data-drop]");
    const stops: (() => void)[] = [];
    for (const el of stage.querySelectorAll<HTMLElement>("[data-x]")) stops.push(bringToLife(el, stage, drop, still));
    return () => stops.forEach((stop) => stop());
  }, []);

  return (
    <div className={styles.stage} ref={ref} data-coach={coach} style={{ backgroundImage: `url("${bg}")` }}>
      {n === 0 && <div className={styles.empty}>아직 아무도 오지 않았어요</div>}
      <span className={styles.drop} data-drop aria-hidden="true" />
      {spots.map(({ c, x, y }, i) => (
        <button key={c.id} type="button" className={styles.walker} data-x={x} data-y={y} aria-label={c.name} onClick={(e) => { if (e.currentTarget.dataset.dragged !== "true") onOpen(c.id); }} style={{ left: `${x}%`, top: `${y}%`, zIndex: Math.round(y * 10) }}>
          <span className={styles.shadow} />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img className={styles.stand} src={images[c.id]} alt="" draggable={false} />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img className={cx(styles.walk, !walks[c.id] && styles.still)} src={walks[c.id] ?? images[c.id]} alt="" draggable={false} />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img className={styles.held} src={held[c.id] ?? images[c.id]} alt="" draggable={false} />
          <em>{c.name}</em>
          {coach && i === Math.floor(n / 2) && <i className={styles.tap} aria-hidden="true">눌러 보세요</i>}
        </button>
      ))}
    </div>
  );
}

const clampX = (v: number) => Math.max(8, Math.min(92, v));
const clampY = (v: number) => Math.max(62, Math.min(98, v));

/** 걷기와 집어 들기. 정리 함수를 돌려준다 */
function bringToLife(el: HTMLElement, stage: HTMLElement, drop: HTMLElement | null, still: boolean): () => void {
  let homeX = Number(el.dataset.x), homeY = Number(el.dataset.y);
  let x = homeX, y = homeY;
  let walk: ReturnType<typeof setTimeout> | undefined;
  let calm: ReturnType<typeof setTimeout> | undefined;
  let landed: ReturnType<typeof setTimeout> | undefined;
  let grab: { id: number; x: number; y: number; lastX: number; at: number; on: boolean } | null = null;

  const put = (px: number, py: number) => { el.style.left = `${px}%`; el.style.top = `${py}%`; };
  const rest = (ms: number) => { clearTimeout(walk); if (!still) walk = setTimeout(step, ms); };
  function step() {
    const nx = clampX(homeX + Math.random() * 16 - 8);
    const ny = clampY(homeY + Math.random() * 8 - 4);
    const sec = Math.max(0.8, Math.hypot(nx - x, ny - y) / 8);
    el.dataset.left = String(nx < x);
    el.dataset.go = "true";
    el.style.transitionDuration = `${sec}s`;
    put(nx, ny);
    el.style.zIndex = String(Math.round(ny * 10));
    x = nx; y = ny;
    walk = setTimeout(() => { el.dataset.go = "false"; rest(1200 + Math.random() * 3500); }, sec * 1000);
  }

  const down = (e: PointerEvent) => {
    if (e.button !== 0 || grab) return;
    el.dataset.dragged = "false";
    grab = { id: e.pointerId, x: e.clientX, y: e.clientY, lastX: e.clientX, at: e.timeStamp, on: false };
    el.setPointerCapture(e.pointerId);
  };
  const move = (e: PointerEvent) => {
    if (!grab || grab.id !== e.pointerId) return;
    if (!grab.on && Math.hypot(e.clientX - grab.x, e.clientY - grab.y) < 7) return;
    if (!grab.on) {
      grab.on = true;
      clearTimeout(walk);
      clearTimeout(landed);
      el.dataset.go = "false";
      el.dataset.land = "false";
      el.dataset.held = "true";
      el.dataset.dragged = "true";
    }
    const r = stage.getBoundingClientRect();
    const px = ((e.clientX - r.left) / r.width) * 100;
    const py = ((e.clientY - r.top) / r.height) * 100;
    const speed = (e.clientX - grab.lastX) / Math.max(16, e.timeStamp - grab.at);
    grab.lastX = e.clientX;
    grab.at = e.timeStamp;
    el.style.setProperty("--tilt", `${Math.max(-24, Math.min(24, speed * 16))}deg`);
    clearTimeout(calm);
    calm = setTimeout(() => el.style.setProperty("--tilt", "0deg"), 90);
    put(clampX(px), Math.max(1, Math.min(88, py)));
    x = clampX(px);
    y = clampY(py + (el.offsetWidth / r.height) * 100);
    if (drop) { drop.dataset.on = "true"; drop.style.left = `${x}%`; drop.style.top = `${y}%`; }
  };
  const up = (e: PointerEvent) => {
    if (!grab || grab.id !== e.pointerId) return;
    const carried = grab.on;
    grab = null;
    if (!carried) return;
    clearTimeout(calm);
    if (drop) drop.dataset.on = "false";
    el.style.setProperty("--tilt", "0deg");
    el.style.transitionDuration = "0s";
    el.dataset.held = "false";
    el.dataset.land = "true";
    el.style.zIndex = String(Math.round(y * 10));
    put(x, y);
    homeX = x;
    homeY = y;
    landed = setTimeout(() => { el.dataset.land = "false"; }, 360);
    rest(2500 + Math.random() * 2000);
  };
  // 키보드로 누른 것은 끌기와 상관없이 카드를 연다
  const key = () => { el.dataset.dragged = "false"; };

  el.addEventListener("pointerdown", down);
  el.addEventListener("pointermove", move);
  el.addEventListener("pointerup", up);
  el.addEventListener("pointercancel", up);
  el.addEventListener("keydown", key);
  rest(400 + Math.random() * 3500);
  return () => {
    [walk, calm, landed].forEach(clearTimeout);
    el.removeEventListener("pointerdown", down);
    el.removeEventListener("pointermove", move);
    el.removeEventListener("pointerup", up);
    el.removeEventListener("pointercancel", up);
    el.removeEventListener("keydown", key);
  };
}
