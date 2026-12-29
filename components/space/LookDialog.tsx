"use client";
import { track } from "@/lib/analytics";

// 마을 안에서 내 모습 바꾸기 (GAME-40). 아래에서 올라오는 창에서 닉네임·캐릭터·의상을 고른다.
// 위쪽 「캐릭터 · 🐉 펫」 탭으로 나눠 데리고 다닐 아기 드래곤도 고른다(GAME-82, 2026-12-03 사용자 「여기는 펫 없네」
// 「탭을 따로 두는 게 좋을 것 같은데, 펫도 종류가 추가될 예정이고 캐릭터랑 구분해 주는 게 맞지」).

import { joinPayload, readTestPet, writeTestPet } from "@/lib/space/petTest";
import { useEffect, useRef, useState } from "react";
import { COLLECTIONS, cardMeta } from "@/lib/characters/model";
import { Detail as CharacterCard } from "@/components/characters/CharacterRoom";
import { tellProfileChanged } from "@/lib/characters/mine";
import { accountStatus } from "@/lib/auth/statusStore";
import { MIN_SIGNUP_AGE } from "@/lib/legal/documents";
import { checkNickname, NICKNAME_MAX } from "@/lib/profile/nickname";
import type { ClosetItem } from "@/lib/space/store";
import type { Nest } from "@/lib/space/nest";
import { ADULT_STAGE, FLY_STAGE, PET_STAGES, flyFile, PETS, parsePetTag, petImage, petName, petTag, rideFile } from "@/lib/space/pets";
import { GUARDIANS, isGuardian } from "@/lib/space/guardians";
import styles from "./SpaceRoom.module.css";
import AdminSpiritPicker from "./AdminSpiritPicker";
import TitleShelf from "./TitleShelf";
import DecoEditor from "./DecoEditor";
import { isVehicle, VEHICLES, vehicleImage, type VehicleId } from "@/lib/space/vehicles";
import { DecoOnImage } from "./DecoLayer";
import { announceNewTitles } from "@/components/TitleGotDialog";
import DecorPanel from "./DecorPanel";
import { WINGS, wingImage, type WingId } from "@/lib/space/wingList";
import type { SpiritOffer } from "@/lib/space/spiritBlessing";

/** 약관 동의를 아직 하지 않은 계정. 이 창에서 바로 받는다 */
class NeedConsent extends Error {}

export interface Mine { name: string; char: number; costume: string }

async function post(path: string, body: unknown): Promise<Record<string, unknown>> {
  const r = await fetch(path, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) }).catch(() => null);
  const data = await r?.json().catch(() => null);
  if (data?.needConsent) throw new NeedConsent();
  if (!r?.ok) throw Error(typeof data?.message === "string" ? data.message : "연결하지 못했어요. 잠시 뒤 다시 해 주세요.");
  return data ?? {};
}


type TravelKind = "wing" | "guardian" | "ride" | "dragon";
const TRAVEL_HINT: Record<TravelKind, string> = {
  wing: "날개는 신수와 함께 쓸 수 있어요. 고르면 바로 바뀌어요.",
  guardian: "신수는 날개와 함께 데리고 다닐 수 있어요.",
  ride: "탈것을 고르면 날개는 벗고, 드래곤과 신수는 쉬어요.",
  dragon: "드래곤을 고르면 날개는 벗고, 탈것과 신수는 쉬어요.",
};

export default function LookDialog({ mine, pets: petImages = {}, onSaved, onClose, onSpiritChanged, wings, stand, deco }: { mine: Mine; pets?: Record<string, string>; /** 지금 입은 모습의 서 있는 그림(얼굴 꾸미기 칸) */ stand?: string; /** 붙인 얼굴 꾸미기(큰 미리보기에도 보인다) */ deco?: string; onSaved: (ticket: string) => Promise<void>; onClose: () => void; onSpiritChanged: (offer: SpiritOffer) => void; wings?: { selected: WingId | null; owned: readonly WingId[]; equip: (id: WingId | null) => Promise<void> } }) {
  const ref = useRef<HTMLDialogElement>(null);
  const now = useRef<HTMLButtonElement>(null);
  const charImg = useRef<HTMLImageElement>(null);
  const [items, setItems] = useState<ClosetItem[] | null>(null);
  const [name, setName] = useState(mine.name);
  const [char, setChar] = useState(mine.char);
  const [on, setOn] = useState<Record<number, string>>({});
  const [col, setCol] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [needConsent, setNeedConsent] = useState(false);
  // 소개 카드를 여는 캐릭터(2026-12-03 사용자 요청: 캐릭터 고르기 화면에서 바로 소개 카드)
  const [cardId, setCardId] = useState<number | null>(null);
  const [consents, setConsents] = useState({ age14: false, terms: false, privacy: false });
  // 내 드래곤과 지금 데리고 다니는 드래곤. petPick이 undefined면 그대로
  const [nest, setNest] = useState<Nest | null>(null);
  // 모신 오방신수(2026-12-29 사용자 「날개랑 드래곤 끼면 신수를 다시 장착하기 어렵다고 하네」): 신수 집까지 가지 않고 이동 탭에서 바로 데리고 다닌다
  const [myGuardians, setMyGuardians] = useState<{ id: string; following: boolean; awake: number }[]>([]);
  /** 야시장 탈것(GAME-307): 가진 것과 지금 타는 것. 드래곤 자리(petPick)를 같이 쓴다 */
  const [rides, setRides] = useState<{ owned: VehicleId[]; riding: VehicleId | null } | null>(null);
  // 고른 펫은 'mars'·'mars3' 꼴(빈 값은 둥지에 두기). undefined면 그대로
  const [petPick, setPetPick] = useState<string | undefined>(undefined);
  // 관리자는 여섯 드래곤의 네 단계를 모두 골라 본다(2026-12-08 사용자 「왜 모든 단계가 다 안보여? 관리자인데」).
  // 용 둥지의 관리자 드래곤 테스트와 같은 값(이 탭 sessionStorage)을 쓰고, DB의 내 드래곤 단계는 바꾸지 않는다
  const [admin] = useState(() => !!accountStatus.read()?.admin);
  const [testNow] = useState(() => (admin ? readTestPet() : ""));
  const [kind, setKind] = useState<"char" | "travel" | "title" | "furniture" | "deco">("char");
  // 꾸미기 탭에서는 작업대에서 옮기는 대로 왼쪽 그림도 바뀐다(2026-12-29 사용자 「왜 왼쪽 화면에서는 귀가 떼져있어?」)
  const [decoNow, setDecoNow] = useState<string | null>(null);
  // 이동 탭은 종류마다 나눠 본다(2026-12-29 사용자 「여기도 페이지 나눠서 더 보기좋게」). 고르기 전에는 지금 쓰는 종류를 연다
  const [travelPick, setTravelPick] = useState<TravelKind | null>(null);
  const [dragonPick, setDragonPick] = useState<string | null>(null);

  useEffect(() => { if (!ref.current?.open) ref.current?.showModal(); }, []);
  useEffect(() => {
    let alive = true;
    post("/api/space/closet", {})
      .then((d) => {
        if (!alive) return;
        const list = d.items as ClosetItem[];
        setItems(list);
        setCol(list.find((c) => c.id === mine.char)?.col ?? list[0]?.col ?? "");
      })
      .catch((e: Error) => { if (alive) setMessage(e.message); });
    post("/api/space/nest", {}).then((d) => { if (alive) setNest(d.nest as Nest); }).catch(() => {});
    post("/api/space/guardian", {}).then((d) => { if (alive) setMyGuardians((d.guardians as { owned: { id: string; following: boolean; awake: number }[] }).owned); }).catch(() => {});
    post("/api/space/rides", {}).then((d) => { if (alive) setRides(d.rides as { owned: VehicleId[]; riding: VehicleId | null }); }).catch(() => {});
    return () => { alive = false; };
  }, [mine.char]);
  useEffect(() => { now.current?.scrollIntoView({ block: "nearest" }); }, [items, col]);

  const cols = COLLECTIONS.map((c) => c.name).filter((n) => items?.some((c) => c.col === n));
  const picked = items?.find((c) => c.id === char);
  const wears = (c: ClosetItem) => on[c.id] ?? c.wearing;
  const pictureOf = (c: ClosetItem) => c.outfits.find((o) => o.costume === wears(c))?.image ?? c.image;
  const costume = picked ? wears(picked) : "";
  const carded = items?.find((c) => c.id === cardId) ?? null;
  const stageOf = (id: string) => nest?.pets.find((x) => x.pet === id)?.stage ?? 0;
  const owns = (id: string) => !!nest?.pets.some((x) => x.pet === id);
  const myPets = PETS.filter((p) => owns(p.id) && petImage(petImages, "stand", p.id));
  const guardianNow = myGuardians.find((g) => g.following) ?? null;
  const petNow: string | null = nest?.pets.find((x) => x.following)?.pet ?? guardianNow?.id ?? null;
  // 모습 고르기(GAME-180): 자란 드래곤은 지난 단계 모습으로도 데리고 다닌다. 고르지 않았으면 지금 단계
  const lookOf = (id: string) => { const p = nest?.pets.find((x) => x.pet === id); return p ? Math.min(p.look ?? p.stage, p.stage) : 0; };
  const tagNow = rides?.riding ?? followTag();
  function followTag() { return testNow || (petNow ? (guardianNow && petNow === guardianNow.id ? `${petNow}${guardianNow.awake}` : petTag(petNow, lookOf(petNow))) : ""); }
  // 고를 수 있는 펫 칸: 관리자는 드래곤마다 다섯 단계(4 비행은 날개 편 그림), 아니면 내 드래곤이 자란 단계까지 모두
  const petTiles = admin
    ? PETS.filter((p) => petImage(petImages, "stand", p.id)).flatMap((p) => PET_STAGES.map((st, i) => ({ id: p.id, stage: i, tag: petTag(p.id, i), label: `${p.name} ${st}` })))
    : myPets.flatMap((p) => PET_STAGES.slice(0, stageOf(p.id) + 1).map((st, i) => ({ id: p.id, stage: i, tag: petTag(p.id, i), label: stageOf(p.id) > 0 ? `${p.name} ${st}` : p.name })));
  // 관리자는 오방신수 다섯을 각성 ★1~3으로도 골라 본다(2026-12-15 사용자 「관리자 계정 내 모습에도 추가해」). 입장권에만 싣는다
  const guardianTiles = admin ? GUARDIANS.filter((g) => petImage(petImages, "stand", g.id)).flatMap((g) => [1, 2, 3].map((a) => ({ id: g.id, stage: ADULT_STAGE, tag: `${g.id}${a}`, label: `${g.name} ${"★".repeat(a)}` })))
    : GUARDIANS.flatMap((g) => { const o = myGuardians.find((x) => x.id === g.id); return o && petImage(petImages, "stand", g.id) ? [{ id: g.id, stage: ADULT_STAGE, tag: `${g.id}${o.awake}`, label: `${g.name} ${"★".repeat(o.awake)}` }] : []; });
  const pickedTag = petPick === undefined ? tagNow : petPick;
  const chosen = parsePetTag(petPick === undefined ? tagNow : petPick);
  // 신수는 날개와 함께 쓴다(2026-12-15 사용자 「신수는 보이게」). 드래곤만 날개와 하나를 고른다. 신수를 쉬게 두는 것도 날개는 그대로
  const withGuardian = isGuardian(chosen?.id), restGuardian = petPick === "" && isGuardian(parsePetTag(tagNow)?.id);
  const shownWing = petPick === undefined || withGuardian || restGuardian ? wings?.selected : null;
  const pet = shownWing && !withGuardian ? null : chosen?.id ?? null, petStage = chosen?.stage ?? 0;
  const kindOf = (id?: string | null): TravelKind | null => (!id ? null : isGuardian(id) ? "guardian" : isVehicle(id) ? "ride" : "dragon");
  const nowKind = kindOf(parsePetTag(tagNow)?.id), chosenKind = kindOf(chosen?.id);
  // 날개를 달고 있으면 드래곤과 탈것은 쓰지 않는 상태다
  const using = (k: TravelKind) => (k === "wing" ? !!shownWing : chosenKind === k && (k === "guardian" || !shownWing));
  // 그 종류만 쉬게 둔다. 저장된 것이 다른 종류면 고른 것만 물러서 지금 쓰던 것은 그대로 남는다
  const rest = (k: TravelKind) => { if (using(k)) setPetPick(nowKind === k ? "" : undefined); };
  const travelTabs = ([["wing", "날개", !!wings], ["guardian", "신수", guardianTiles.length > 0], ["ride", "탈것", !!rides?.owned.length], ["dragon", "드래곤", petTiles.length > 0]] as const).filter((t) => t[2]);
  const travel = travelTabs.find((t) => t[0] === travelPick)?.[0] ?? travelTabs.find((t) => t[0] === (wings?.selected && nowKind !== "guardian" ? "wing" : nowKind))?.[0] ?? travelTabs[0]?.[0];
  // 드래곤 칸이 많으면 드래곤 이름으로 한 번 더 나눈다
  const dragonIds = petTiles.length > 10 ? [...new Set(petTiles.map((p) => p.id as string))] : [];
  const dragon = dragonIds.find((id) => id === dragonPick) ?? dragonIds.find((id) => id === chosen?.id) ?? dragonIds[0];
  const petChanged = petPick !== undefined && petPick !== tagNow;
  const travelChanged = !!wings?.selected && petPick !== undefined && !withGuardian && !restGuardian;
  const changed = travelChanged || name.trim() !== mine.name || char !== mine.char || (!!picked && costume !== mine.costume) || petChanged;

  async function save() {
    if (!picked || busy) return;
    const checked = name.trim() === mine.name ? null : checkNickname(name, accountStatus.read()?.admin);
    if (checked && !checked.ok) { setMessage(checked.message); return; }
    setBusy(true);
    setMessage("");
    try {
      // 이미 쓰던 값은 다시 저장하지 않는다. 닉네임을 저장하지 못해도 캐릭터와 옷은 바뀌게 닉네임은 나중에 한다
      if (char !== mine.char) { await post("/api/characters/avatar", { id: char }); track("character_pick", { from: "village" }); }
      if (costume !== picked.wearing) await post("/api/characters/wear", costume ? { id: char, on: true, costume } : { id: char, on: false, costume: picked.wearing });
      if (petChanged && isVehicle(chosen?.id)) {
        await post("/api/space/rides", { do: "use", ride: chosen.id });
        if (admin) writeTestPet("");
      } else if (petChanged) {
        if (rides?.riding) await post("/api/space/rides", { do: "use", ride: null });
        // 가진 드래곤이면 DB에서도 데리고 다닌다. 관리자가 지금 단계가 아닌 것을 고르면 테스트 값으로 입장권에만 싣는다
        if ((chosen ? chosen.id : null) !== petNow && (!chosen || owns(chosen.id) || myGuardians.some((g) => g.id === chosen.id))) await post("/api/space/nest", { do: "follow", pet: chosen?.id ?? null });
        // 가진 드래곤을 자란 단계 안에서 골랐으면 그 모습을 저장한다
        if (chosen && owns(chosen.id) && chosen.stage <= stageOf(chosen.id) && chosen.stage !== lookOf(chosen.id)) await post("/api/space/nest", { do: "look", pet: chosen.id, look: chosen.stage });
        if (admin) writeTestPet(chosen && isGuardian(chosen.id) ? petPick ?? "" : chosen && (!owns(chosen.id) || chosen.stage > stageOf(chosen.id)) ? petTag(chosen.id, chosen.stage) : "");
      }
      let consent = false;
      if (checked?.ok) {
        try { await post("/api/profile/nickname", { nickname: checked.value, ...(needConsent ? { consents } : {}) }); }
        catch (e) { if (!(e instanceof NeedConsent)) throw e; consent = true; }
      }
      // 날개를 단 채 드래곤을 고르면 날개를 벗는다(2026-12-14 학생 공개: 날개와 드래곤은 하나만)
      if (travelChanged) await post("/api/space/wings", { do: "wear", wing: null });
      const { ticket, newTitles } = await post("/api/space/join", joinPayload());
      announceNewTitles(newTitles);
      tellProfileChanged();
      await onSaved(ticket as string);
      if (consent) {
        setNeedConsent(true);
        setMessage("닉네임을 바꾸려면 아래 세 가지를 확인해 주세요. 한 번만 하면 돼요.");
        setBusy(false);
        return;
      }
      ref.current?.close();
    } catch (e) {
      setMessage(e instanceof Error ? e.message : "바꾸지 못했어요.");
      setBusy(false);
    }
  }

  async function selectWing(id: WingId | null) {
    if (!wings || busy) return;
    setBusy(true);
    setMessage("");
    try {
      await wings.equip(id);
      ref.current?.close();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "날개를 바꾸지 못했어요.");
      setBusy(false);
    }
  }

  return (
    <dialog ref={ref} className={styles.look} aria-label="내 모습 바꾸기" onClose={(e) => { if (e.target === ref.current) onClose(); }} onPointerDown={(e) => { e.stopPropagation(); if (e.target === ref.current) ref.current?.close(); }}>
      <form onSubmit={(e) => { e.preventDefault(); void save(); }}>
        <div className={styles.lookTop}>
          <h2>내 모습 바꾸기</h2>
          <button type="button" aria-label="닫기" onClick={() => ref.current?.close()}>✕</button>
        </div>
        <div className={styles.lookBody}>
          <div className={styles.lookMe}>
            <div className={styles.lookStage} data-wing={shownWing ? "" : undefined} data-adult={(pet && petStage >= ADULT_STAGE) || undefined}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              {picked && <img ref={charImg} className={styles.lookChar} src={pictureOf(picked)} alt={`${picked.name} 모습`} draggable={false} />}
              {/* 붙인 얼굴 꾸미기(2026-12-22 사용자 「이쪽에는 꾸미기한게 적용이 안되는듯」): 마을처럼 앞모습 그림 위에 같은 자리 · 크기 · 기울기로 */}
              {picked && <DecoOnImage imgRef={charImg} src={pictureOf(picked)} deco={kind === "deco" ? decoNow ?? deco : deco} />}
              {/* eslint-disable-next-line @next/next/no-img-element */}
              {shownWing && <img className={styles.lookWornWing} src={wingImage(shownWing, true)} alt="" />}
              {/* 데리고 다닐 드래곤: 마을처럼 캐릭터 옆에 작게. 다 자란 드래곤은 크게, 자리가 좁으니 캐릭터 뒤에 서 있게
                  (2026-12-04 사용자 「성인 펫인데 마이페이지에서 작게 나오네, 자리가 좁으면 차라리 캐릭터 뒤에 서있는걸로」).
                  모두 같은 방향: 안장 단 사선 서기 그림을 뒤집어 얼굴이 왼쪽(「다 같은 방향으로 해, 얼굴이 가려지지 않게 얼굴을 왼쪽으로」).
                  몸이 잘리지 않게 드래곤과 캐릭터를 나란히 가운데쯤에(「몸이 잘리잖아, 다 보이게 그냥 가운데 쯤에 놔줘」) */}
              {/* eslint-disable-next-line @next/next/no-img-element */}
              {pet && petImage(petImages, "stand", pet, petStage) && <img className={styles.lookPet} data-adult={petStage >= ADULT_STAGE || undefined} src={(petStage >= FLY_STAGE && petImages[flyFile(pet, true)]) || (petStage >= ADULT_STAGE && petImages[rideFile(pet, true)]) || petImage(petImages, "stand", pet, petStage)} alt={`데리고 다니는 ${petName(pet)}`} draggable={false} />}
            </div>
            <b>{picked?.name ?? " "}</b>
            {picked && <small className={styles.lookMeta}>{cardMeta(picked)}</small>}
            {!!picked?.outfits.length && (
              <div className={styles.lookWear} role="group" aria-label="입을 옷">
                <button type="button" aria-pressed={costume === ""} onClick={() => setOn((w) => ({ ...w, [picked.id]: "" }))}>기본 옷</button>
                {picked.outfits.map((o) => o.image
                  ? <button key={o.costume} type="button" aria-pressed={costume === o.costume} onClick={() => setOn((w) => ({ ...w, [picked.id]: o.costume }))}>{o.name}</button>
                  : <button key={o.costume} type="button" disabled>🔒 {o.name}<small>{o.how}</small></button>)}
              </div>
            )}
            {picked && <button type="button" className={styles.lookCardOpen} onClick={() => setCardId(picked.id)}>📇 소개 카드 보기</button>}
          </div>
          <div className={styles.lookPick}>
            <label>닉네임
              <input value={name} maxLength={NICKNAME_MAX} autoComplete="nickname" disabled={busy} onChange={(e) => setName(e.target.value)} />
              <small>갤러리와 댓글에도 이 이름으로 보여요.</small>
            </label>
            {(

              <div className={styles.lookKinds} role="group" aria-label="고를 것">
                <button type="button" aria-pressed={kind === "char"} onClick={() => setKind("char")}>캐릭터</button>
                {travelTabs.length > 0 && <button type="button" aria-pressed={kind === "travel"} onClick={() => setKind("travel")}>이동</button>}
                {/* 칭호(GAME-213): 모은 칭호를 보고 바로 갈아 끼운다 */}
                <button type="button" aria-pressed={kind === "title"} onClick={() => setKind("title")}>칭호</button>
                {/* 얼굴 꾸미기(GAME-244): 분장실에서 산 스티커 · 모자 · 귀를 언제든 붙이고 옮긴다(사용자 「내 모습칸에서 언제든 바꿀수잇게 만들어」) */}
                {stand && <button type="button" aria-pressed={kind === "deco"} onClick={() => setKind("deco")}>꾸미기</button>}
                {/* 보유 가구(GAME-212): 집이 비워져도 가구는 계정에 남는다. 여기서 보고 살 수 있다 */}
                <button type="button" aria-pressed={kind === "furniture"} onClick={() => setKind("furniture")}>가구</button>
              </div>
            )}
            {kind === "travel" && travelTabs.length > 1 && (
              <div className={styles.lookCols} data-travel="" role="group" aria-label="이동 종류">
                {travelTabs.map(([k, label]) => <button key={k} type="button" aria-pressed={k === travel} onClick={() => setTravelPick(k)}>{label}{using(k) && <i>쓰는 중</i>}</button>)}
              </div>
            )}
            {kind === "travel" && travel && <p className={styles.travelHint}>{TRAVEL_HINT[travel]}</p>}
            {kind === "travel" && travel === "wing" && wings && (
              <><div className={styles.lookWingPicks} data-travel="" role="group" aria-label="달 날개">
                {WINGS.filter((wing) => wings.owned.includes(wing.id)).map((wing) => (
                  <button key={wing.id} type="button" aria-pressed={shownWing === wing.id} disabled={busy} onClick={() => void selectWing(wing.id)}>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={wingImage(wing.id, true)} alt="" draggable={false} />
                    <span>{wing.name}</span>
                  </button>
                ))}
                {shownWing && <button type="button" disabled={busy} onClick={() => void selectWing(null)}>날개 벗기</button>}
              </div></>
            )}
            {kind === "char" && cols.length > 1 && (
              <div className={styles.lookCols} role="group" aria-label="컬렉션">
                {cols.map((n) => <button key={n} type="button" aria-pressed={n === col} onClick={() => setCol(n)}>{n}</button>)}
              </div>
            )}
            {kind === "travel" && travel === "guardian" && (
              <><div className={styles.lookGrid} data-fit="" data-travel="" role="group" aria-label="데리고 다닐 신수">
                <div className={styles.lookTile}>
                  <button type="button" aria-pressed={!using("guardian")} disabled={busy} onClick={() => rest("guardian")}>
                    <b className={styles.lookNone} aria-hidden="true">🌙</b>
                    <span>쉬게 두기</span>
                  </button>
                </div>
                {guardianTiles.map((p) => (
                  <div key={p.tag} className={styles.lookTile}>
                    <button type="button" aria-pressed={pickedTag === p.tag} disabled={busy} onClick={() => setPetPick(p.tag)}>
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={petImage(petImages, "stand", p.id)} alt="" loading="lazy" draggable={false} />
                      <span>{p.label}</span>
                      {p.tag === tagNow && <i>지금</i>}
                    </button>
                  </div>
                ))}
              </div></>
            )}
            {kind === "travel" && travel === "ride" && rides && (
              <><div className={styles.lookGrid} data-fit="" data-travel="" role="group" aria-label="탈것">
                <div className={styles.lookTile}>
                  <button type="button" aria-pressed={!using("ride")} disabled={busy} onClick={() => rest("ride")}>
                    <b className={styles.lookNone} aria-hidden="true">🚶</b>
                    <span>타지 않기</span>
                  </button>
                </div>
                {VEHICLES.filter((v) => rides.owned.includes(v.id)).map((v) => (
                  <div key={v.id} className={styles.lookTile}>
                    <button type="button" aria-pressed={!shownWing && pickedTag === v.id} disabled={busy} onClick={() => setPetPick(v.id)}>
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={vehicleImage(v.id)} alt="" loading="lazy" draggable={false} />
                      <span>{v.name}</span>
                      {!shownWing && v.id === tagNow && <i>지금</i>}
                    </button>
                  </div>
                ))}
              </div></>
            )}
            {kind === "travel" && travel === "dragon" && (
              <>{dragonIds.length > 1 && (
                <div className={styles.dragonNames} role="group" aria-label="드래곤 이름">
                  {dragonIds.map((id) => <button key={id} type="button" aria-pressed={id === dragon} onClick={() => setDragonPick(id)}>{petName(id)}</button>)}
                </div>
              )}<div className={styles.lookGrid} data-fit="" data-travel="" role="group" aria-label="데리고 다닐 드래곤">
                <div className={styles.lookTile}>
                  <button type="button" aria-pressed={!using("dragon")} disabled={busy} onClick={() => rest("dragon")}>
                    <b className={styles.lookNone} aria-hidden="true">🪺</b>
                    <span>둥지에 두기</span>
                  </button>
                </div>
                {petTiles.filter((p) => !dragon || p.id === dragon).map((p) => (
                  <div key={p.tag} className={styles.lookTile}>
                    <button type="button" aria-pressed={pet === p.id && petStage === p.stage} disabled={busy} onClick={() => setPetPick(p.tag)}>
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={(p.stage >= FLY_STAGE && petImages[flyFile(p.id, true)]) || petImage(petImages, "stand", p.id, p.stage)} alt="" loading="lazy" draggable={false} />
                      <span>{p.label}</span>
                      {!shownWing && p.tag === tagNow && <i>지금</i>}
                    </button>
                  </div>
                ))}
              </div></>
            )}
            {kind === "title" && <TitleShelf onSaved={onSaved} />}
            {/* 왼쪽에서 고른 캐릭터 · 옷으로 보여 준다(2026-12-29 사용자 「캐릭터를 고른후 꾸미기로 가면 그 캐릭터가 아닌 다른 캐릭터가 나옴」) */}
            {kind === "deco" && (picked || stand) && <DecoEditor stand={picked ? pictureOf(picked) : stand!} name={picked?.name ?? mine.name} onSaved={onSaved} onList={setDecoNow} />}
            {kind === "furniture" && <DecorPanel house={null} decor={null} art={petImages} picked={null} />}
            {kind === "char" && (

            <div className={styles.lookGrid} role="group" aria-label="내 캐릭터">
              {!items && !message && <p>내 캐릭터를 불러오는 중이에요…</p>}
              {items?.filter((c) => c.col === col).map((c) => (
                <div key={c.id} className={styles.lookTile}>
                  {/* 희귀는 은색, 전설은 금색 배경(GAME-94, 2026-12-06 사용자 「카드 색상도 희귀랑 전설 배경색 다르게」) */}
                  <button ref={c.id === char ? now : undefined} type="button" aria-pressed={c.id === char} disabled={busy} onClick={() => setChar(c.id)}
                    data-grade={c.card.g === "희귀" || c.card.g === "전설" ? c.card.g : undefined} title={["희귀", "전설", "유니크"].includes(c.card.g) ? `${c.card.g} 캐릭터` : undefined}>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={pictureOf(c)} alt="" loading="lazy" draggable={false} />
                    <span>{c.name}</span>
                    {c.card.g === "유니크" && <b className={styles.uniqueBadge}>유니크</b>}
                    {c.id === mine.char && <i>지금</i>}
                  </button>
                  <button type="button" className={styles.lookInfo} aria-label={`${c.name} 소개 카드`} title="소개 카드" onClick={() => setCardId(c.id)}>i</button>
                </div>
              ))}
            </div>
            )}
          </div>
        </div>
        {admin && <AdminSpiritPicker onChanged={onSpiritChanged} />}
        {needConsent && (
          <fieldset className={styles.lookConsent} disabled={busy}>
            <legend>가입 확인 (모두 필수)</legend>
            <label><input type="checkbox" checked={consents.age14} onChange={(e) => setConsents((c) => ({ ...c, age14: e.target.checked }))} /><span>만 {MIN_SIGNUP_AGE}세 이상이에요.</span></label>
            <label><input type="checkbox" checked={consents.terms} onChange={(e) => setConsents((c) => ({ ...c, terms: e.target.checked }))} /><span><a href="/terms" target="_blank" rel="noopener">이용약관</a>에 동의해요.</span></label>
            <label><input type="checkbox" checked={consents.privacy} onChange={(e) => setConsents((c) => ({ ...c, privacy: e.target.checked }))} /><span><a href="/privacy" target="_blank" rel="noopener">개인정보 수집·이용</a>에 동의해요. (이메일, 닉네임, 올린 결과물 등, 탈퇴할 때까지 보관)</span></label>
          </fieldset>
        )}
        <div className={styles.lookEnd}>
          <p role="status" aria-live="polite">{message}</p>
          <button type="submit" disabled={busy || !picked || !changed || (needConsent && !(consents.age14 && consents.terms && consents.privacy))}>{busy ? "바꾸는 중…" : "이 모습으로 바꾸기"}</button>
        </div>
      </form>
      {carded && <CharacterCard c={carded.card} got points={0} isRep={carded.id === char} image={pictureOf(carded)} video={carded.video} videoOnAsk={!!wears(carded)} bg={carded.bg} onRep={() => { setChar(carded.id); setCardId(null); }} onClose={() => setCardId(null)} />}
    </dialog>
  );
}
