"use client";

// 크리에이터 스튜디오 촬영 세트장(GAME-232, 2026-12-18 사용자 「이대로 만들어」).
// 테마별 세트 배경 하나와 이미 있는 동작 그림 하나를 골라 화보 한 장을 만든다.
// 새 그림·새 저장 공간 없이: 배경은 public/media/photoset, 캐릭터는 마을에서 쓰는 모습 그림(Look)을 그대로 캔버스에 겹친다.
// 다 찍으면 마을 사진 찍기와 같은 창(CameraDialog)으로 넘겨 「마을 사진관」에 올리거나 기기에 저장한다.

import { useEffect, useRef, useState } from "react";

export interface PhotoLook { stand: string; walk?: string; sit?: string; dance?: string }
export interface PhotoExtras { pet?: string; title?: string }

/** 세트는 테마별로 나눈다(GAME-283, 2026-12-24 사용자 「테마별로 카테고리를 나눠줘」). 세트마다 배경 <id>.webp와 캐릭터 앞 소품 <id>-front.webp */
const THEMES = [
  { id: "basic", name: "🎬 기본", sets: [["cafe", "☕ 카페"], ["news", "📺 뉴스 스튜디오"], ["stage", "🌙 밤하늘 무대"]] },
  { id: "christmas", name: "🎄 크리스마스", sets: [["fireplace", "🔥 벽난로 거실"], ["market", "🎠 크리스마스 마켓"], ["workshop", "🎁 산타의 선물 공방"], ["sleigh", "🦌 루돌프 썰매 밤하늘"]] },
  { id: "winter", name: "❄️ 겨울", sets: [["forest", "⛄ 눈 내린 숲"], ["rink", "⛸️ 얼음 스케이트장"], ["palace", "🧊 오로라 얼음 궁전"], ["hanok", "🏯 눈 오는 한옥 마당"]] },
] as const;
const srcOf = (id: string) => `/media/photoset/${id}.webp`;

const POSES = [
  { id: "stand", name: "서기" },
  { id: "sit", name: "앉기" },
  { id: "walk", name: "걷기" },
  { id: "dance", name: "춤" },
] as const;
type Pose = (typeof POSES)[number]["id"];

/** 화보 크기(배경 3:2) */
const W = 1200, H = 800;
/** 캐릭터 키(화면 높이 대비) · 발 위치 */
const BODY_H = 0.56, FOOT_Y = 0.94;

async function bitmap(src: string): Promise<ImageBitmap> {
  // 캐릭터 그림은 Supabase 서명 주소(다른 출처)라 img로 그리면 캔버스가 막힌다. 바이트로 받아 그린다.
  // 걷기 · 춤은 움직이는 그림이라 첫 장면만 그려진다.
  const r = await fetch(src);
  if (!r.ok) throw Error("그림을 받지 못했어요.");
  return createImageBitmap(await r.blob());
}

/** 움직이는 그림이 가로 띠(장면 여러 장을 옆으로 붙인 것)면 첫 칸만 쓴다 */
function firstCell(b: ImageBitmap): { sx: number; sw: number } {
  const cells = b.width >= b.height * 1.8 ? Math.round(b.width / b.height) : 1;
  return { sx: 0, sw: cells > 1 ? b.width / cells : b.width };
}

export async function composePhoto(set: string, src: string, extras: PhotoExtras): Promise<Blob> {
  const c = document.createElement("canvas");
  c.width = W; c.height = H;
  const g = c.getContext("2d");
  if (!g) throw Error("이 브라우저에서는 화보를 만들 수 없어요.");
  // 앞 소품(2026-12-18 사용자 「앞에 뭐가있어야지」「주변 소품도 다 채워야지」): 배경과 같은 구도의 투명 그림을 캐릭터 위에 겹친다
  const front = set.replace(/\.webp$/, "-front.webp");
  const [bg, body, pet, fg] = await Promise.all([bitmap(set), bitmap(src), extras.pet ? bitmap(extras.pet).catch(() => null) : Promise.resolve(null), bitmap(front).catch(() => null)]);
  g.drawImage(bg, 0, 0, W, H);
  const { sx, sw } = firstCell(body);
  const h = H * BODY_H, w = (sw / body.height) * h, x = W / 2 - w / 2, y = H * FOOT_Y - h;
  // 발밑 그림자
  g.fillStyle = "#0000002e"; g.beginPath(); g.ellipse(W / 2, H * FOOT_Y - 4, w * 0.32, h * 0.04, 0, 0, Math.PI * 2); g.fill();
  g.drawImage(body, sx, 0, sw, body.height, x, y, w, h);
  if (fg) g.drawImage(fg, 0, 0, W, H);
  // 펫은 앞 소품보다 앞에(GAME-283: 화로 · 선반이 펫 얼굴을 가렸다)
  if (pet) {
    const p = firstCell(pet), ph = h * 0.45, pw = (p.sw / pet.height) * ph;
    g.drawImage(pet, p.sx, 0, p.sw, pet.height, x + w * 0.86, H * FOOT_Y - ph, pw, ph);
  }
  if (extras.title) {
    g.font = "bold 30px 'Noto Sans KR', sans-serif";
    const tw = g.measureText(extras.title).width + 36, tx = W / 2 - tw / 2, ty = y - 54;
    g.fillStyle = "#fffaf3ee"; g.strokeStyle = "#a47864"; g.lineWidth = 3;
    g.beginPath(); g.roundRect(tx, ty, tw, 46, 23); g.fill(); g.stroke();
    g.fillStyle = "#5a3d2e"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(extras.title, W / 2, ty + 24);
  }
  return new Promise((ok, no) => c.toBlob((b) => (b ? ok(b) : no(Error("화보를 만들지 못했어요."))), "image/webp", 0.88));
}

export default function PhotoSet({ look, extras, onShot }: { look: PhotoLook | null; extras: PhotoExtras; onShot: (photo: Blob) => void }) {
  const [set, setSet] = useState<string>(srcOf("cafe"));
  const [theme, setTheme] = useState<string>(THEMES[0].id);
  const [pose, setPose] = useState<Pose>("stand");
  const [withPet, setWithPet] = useState(true);
  const [withTitle, setWithTitle] = useState(true);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const poseSrc = look ? (pose === "stand" ? look.stand : look[pose]) : undefined;
  const can = (p: Pose) => !!look && (p === "stand" || !!look[p]);
  const prev = useRef<string | null>(null);
  const [preview, setPreview] = useState<string | null>(null);

  useEffect(() => {
    let live = true;
    if (!poseSrc) return;
    composePhoto(set, poseSrc, { pet: withPet ? extras.pet : undefined, title: withTitle ? extras.title : undefined })
      .then((b) => { if (!live) return; const u = URL.createObjectURL(b); if (prev.current) URL.revokeObjectURL(prev.current); prev.current = u; setPreview(u); })
      .catch(() => { if (live) setMessage("미리보기를 만들지 못했어요. 잠시 뒤 다시 해 주세요."); });
    return () => { live = false; };
  }, [set, poseSrc, withPet, withTitle, extras.pet, extras.title]);
  useEffect(() => () => { if (prev.current) URL.revokeObjectURL(prev.current); }, []);

  async function shoot() {
    if (!poseSrc || busy) return;
    setBusy(true); setMessage("");
    try { onShot(await composePhoto(set, poseSrc, { pet: withPet ? extras.pet : undefined, title: withTitle ? extras.title : undefined })); }
    catch (e) { setMessage(e instanceof Error ? e.message : "화보를 만들지 못했어요."); }
    setBusy(false);
  }

  if (!look) return <p className="px-6 py-5 text-sm text-ink-soft">내 캐릭터 그림을 불러오는 중이에요. 잠시 뒤 다시 열어 주세요.</p>;
  const chip = (on: boolean) => `rounded-full border px-3 py-1.5 text-sm font-semibold ${on ? "border-mocha bg-mocha text-paper" : "border-line-strong bg-paper text-ink-soft hover:bg-cream"}`;
  return (
    <div className="space-y-4 px-6 py-5">
      <div className="overflow-hidden rounded-2xl border border-line bg-cream" style={{ aspectRatio: "3 / 2" }}>
        {preview && <img src={preview} alt="화보 미리보기" className="h-full w-full object-cover" />}
      </div>
      <div>
        <p className="mb-1.5 text-xs font-bold text-mocha-deep">세트</p>
        <div className="mb-3 flex gap-4 border-b border-line">{THEMES.map((t) => <button key={t.id} type="button" className={`-mb-px whitespace-nowrap border-b-2 pb-2 text-sm font-bold ${theme === t.id ? "border-mocha text-ink" : "border-transparent text-mute hover:text-ink-soft"}`} aria-pressed={theme === t.id} onClick={() => setTheme(t.id)}>{t.name}</button>)}</div>
        <div className="flex flex-wrap gap-2">{THEMES.find((t) => t.id === theme)?.sets.map(([id, name]) => <button key={id} type="button" className={chip(set === srcOf(id))} aria-pressed={set === srcOf(id)} onClick={() => setSet(srcOf(id))}>{name}</button>)}</div>
      </div>
      <div>
        <p className="mb-1.5 text-xs font-bold text-mocha-deep">자세</p>
        <div className="flex flex-wrap gap-2">{POSES.map((p) => <button key={p.id} type="button" disabled={!can(p.id)} className={`${chip(pose === p.id)} disabled:opacity-40`} aria-pressed={pose === p.id} onClick={() => setPose(p.id)}>{p.name}</button>)}</div>
      </div>
      {(extras.pet || extras.title) && (
        <div className="flex flex-wrap gap-4 text-sm">
          {extras.pet && <label className="flex items-center gap-1.5"><input type="checkbox" checked={withPet} onChange={(e) => setWithPet(e.target.checked)} /> 펫도 같이</label>}
          {extras.title && <label className="flex items-center gap-1.5"><input type="checkbox" checked={withTitle} onChange={(e) => setWithTitle(e.target.checked)} /> 칭호 달기</label>}
        </div>
      )}
      {message && <p role="alert" className="text-sm text-rosetan">{message}</p>}
      <button type="button" onClick={shoot} disabled={busy || !preview} className="w-full rounded-full bg-ink py-3 font-bold text-paper disabled:opacity-40">{busy ? "찍는 중…" : "📸 찰칵! 화보 찍기"}</button>
      <p className="text-center text-xs text-mute">찍은 화보는 마을 사진관에 올리거나 내 기기에 저장할 수 있어요.</p>
    </div>
  );
}
