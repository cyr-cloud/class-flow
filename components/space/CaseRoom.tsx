"use client";

// 사건 현장(방탈출 GAME-270, 2026-12-24 사용자 「실제 저 사건에 연관된 가게 내부에 들어가서 조사하고」 「공간 소품 최대한 활용해줘」).
// 방 안을 걸어 다니다가 자리 앞에서 E → 그 자리가 크게 열리고 → 도구를 골라 소품을 하나씩 짚는다.
// 이 파일은 화면만 안다. 무엇이 단서인지는 onUse 가 돌려주는 대답으로만 알 수 있다(정답을 화면 코드에 두지 않는다).
import { useEffect, useRef, useState, type ReactNode } from "react";
import { casePath, caseStep, nearExit, tapGoal, nearStation, type CaseRoomMap, type CaseStation, type CaseThing, type Pt } from "@/lib/space/caseRoom";
import { caseSound } from "./caseSound";
import person from "./SpaceRoom.module.css";
import css from "./CaseRoom.module.css";

export type CaseTool = "look" | "loupe" | "brush" | "light" | "compare";
export const CASE_TOOLS: Record<CaseTool, string> = { look: "👁️ 눈으로", loupe: "🔍 돋보기", brush: "🖌️ 가루 붓", light: "🔦 손전등", compare: "📷 어제 사진" };
/** 도구를 고르면 무엇에 쓰는지 알려 준다(2026-12-24 사용자 「눈으로랑 돋보기의 차이는 뭐야?」) */
const TOOL_HINT: Record<CaseTool, string> = { look: "눈으로: 물건이 무엇인지 전체를 살펴봐요. 궁금한 물건을 눌러 보세요.", loupe: "돋보기: 작은 글씨나 긁힌 자국처럼 눈으로 안 보이는 것을 찾아요. 수상한 물건을 눌러 보세요.", brush: "가루 붓: 가루를 뿌려 지문과 발자국을 드러내요. 만졌을 만한 곳을 눌러 보세요.", light: "손전등: 어두운 틈을 비춰요. 잘 안 보이는 곳을 눌러 보세요.", compare: "어제 사진과 달라진 곳을 오늘 모습에서 짚어 보세요." };
export interface CaseReply { text: string; who?: string; good?: boolean; /** 단서를 찾은 순간의 그림 */ img?: string; /** 돋보기 안에 읽히는 작은 글씨 */ note?: string; /** 그 글씨가 적힌 자리(방 그림의 픽셀) */ noteAt?: [number, number]; more?: ReactNode }
const KEY: Record<string, string> = { ArrowLeft: "l", KeyA: "l", ArrowRight: "r", KeyD: "r", ArrowUp: "u", KeyW: "u", ArrowDown: "d", KeyS: "d", ShiftLeft: "run", ShiftRight: "run" };
const WALK = 250, DASH = 430;
/** 돋보기 배율 */
const ZOOM = 2;

function Shot({ room, img, fine, st, w, h, old, children, ...rest }: { room: CaseRoomMap; img: string; fine?: string; st: CaseStation; w: number; h: number; old?: boolean; children?: ReactNode } & React.HTMLAttributes<HTMLDivElement>) {
  const [x, y, cw, ch] = st.crop, k = Math.min(w / cw, h / ch, 3.4);
  return <div {...rest} className={css.shot} data-old={old} style={{ boxSizing: "content-box", width: cw * k, height: ch * k, ...(fine ? { backgroundImage: `url("${fine}")`, backgroundSize: "100% 100%" } : { backgroundImage: `url("${img}")`, backgroundSize: `${room.width * k}px ${room.height * k}px`, backgroundPosition: `${-x * k}px ${-y * k}px` }) }}>{children}</div>;
}

export default function CaseRoom({ room, before, fine, look, tools, seen, from, busy = false, onUse, onExit }: {
  room: CaseRoomMap; before?: string; /** 자리별로 자세히 그린 그림(자리의 crop 과 같은 틀) */ fine?: Record<string, string>; look: { stand: string; walk: string; front: string; back: string };
  tools: CaseTool[]; seen: ReadonlySet<string>; from?: Pt; busy?: boolean;
  onUse: (thing: CaseThing, tool: CaseTool, close: () => void) => CaseReply | Promise<CaseReply>; onExit: (id: string) => void;
}) {
  const stage = useRef<HTMLDivElement>(null), world = useRef<HTMLDivElement>(null), body = useRef<HTMLDivElement>(null), dark = useRef<HTMLDivElement>(null), beam = useRef<HTMLDivElement>(null), lens = useRef<HTMLDivElement>(null);
  const pos = useRef({ ...(from ?? room.start), face: "back" }), keys = useRef(new Set<string>()), goal = useRef<Pt | null>(null), path = useRef<Pt[]>([]), stop = useRef(false), act = useRef(() => {}), cam = useRef({ x: 0, y: 0, s: 1 });
  const [near, setNear] = useState<{ st?: CaseStation; exit?: { id: string; name: string } }>({});
  const [open, setOpen] = useState<CaseStation | null>(null), [tool, setTool] = useState<CaseTool>("look"), [on, setOn] = useState<string | null>(null), [reply, setReply] = useState<CaseReply | null>(null), [show, setShow] = useState(false), [big, setBig] = useState(false), [box, setBox] = useState({ w: 800, h: 600 });
  const popped = useRef(false); useEffect(() => { popped.current = big; }, [big]);
  const close = () => { setBig(false); setOpen(null); setReply(null); setOn(null); setShow(false); };

  useEffect(() => { stop.current = !!open || busy; if (stop.current) { keys.current.clear(); goal.current = null; } }, [open, busy]);
  useEffect(() => { act.current = () => { if (near.st) { setTool(room.dark && tools.includes("light") ? "light" : "look"); setReply(null); setOn(null); setOpen(near.st); } else if (near.exit) onExit(near.exit.id); }; });
  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement)?.closest?.("input,textarea,dialog")) return;
      if (stop.current) { if (e.code === "Escape") { if (popped.current) setBig(false); else close(); } return; }
      const k = KEY[e.code];
      if (k) { keys.current.add(k); if (k !== "run") { goal.current = null; e.preventDefault(); } } else if (e.code === "KeyE" && !e.repeat) { e.preventDefault(); act.current(); }
    };
    const up = (e: KeyboardEvent) => { const k = KEY[e.code]; if (k) keys.current.delete(k); };
    const blur = () => keys.current.clear();
    window.addEventListener("keydown", down); window.addEventListener("keyup", up); window.addEventListener("blur", blur);
    const size = new ResizeObserver(([e]) => { const { width: w, height: h } = e.contentRect; setBox(w <= 760 ? { w: w - 40, h: h * 0.46 - 44 } : { w: w - Math.min(380, w * 0.36) - 70, h: h - 90 }); });
    size.observe(stage.current!);
    let id = 0, last = performance.now(), said = "";
    const loop = (t: number) => {
      id = requestAnimationFrame(loop);
      const dt = Math.min(0.05, (t - last) / 1000), q = pos.current, k = keys.current, el = body.current, box = stage.current; last = t;
      if (!el || !box) return;
      let dx = (k.has("r") ? 1 : 0) - (k.has("l") ? 1 : 0), dy = (k.has("d") ? 1 : 0) - (k.has("u") ? 1 : 0);
      if (!dx && !dy && goal.current) { dx = goal.current.x - q.x; dy = goal.current.y - q.y; if (Math.hypot(dx, dy) < 6) { goal.current = path.current.shift() ?? null; dx = dy = 0; } }
      const d = Math.hypot(dx, dy); let go = d > 0;
      if (go) {
        const v = (k.has("run") ? DASH : WALK) * dt, n = caseStep(room, q, (dx / d) * v, (dy / d) * v);
        if (Math.hypot(n.x - q.x, n.y - q.y) < 0.15) { goal.current = null; go = false; }
        q.x = n.x; q.y = n.y; q.face = Math.abs(dx) >= Math.abs(dy) * 0.9 ? "side" : dy < 0 ? "back" : "front";
        if (Math.abs(dx) > 0.1 * d) el.dataset.left = String(dx < 0);
      }
      el.style.transform = `translate(${q.x}px, ${q.y}px)`; el.style.zIndex = String(Math.round(q.y)); el.dataset.go = String(go); el.dataset.face = q.face;
      dark.current?.style.setProperty("--lx", `${q.x}px`); dark.current?.style.setProperty("--ly", `${q.y - 60}px`);
      const W = box.clientWidth, H = box.clientHeight, s = Math.max(W / room.width, H / room.height, W <= 760 ? 0.8 : 1);
      const cx = Math.max(0, Math.min(room.width - W / s, q.x - W / s / 2)), cy = Math.max(0, Math.min(room.height - H / s, q.y - 90 - H / s / 2));
      cam.current = { x: cx, y: cy, s }; world.current!.style.transform = `translate(${-cx * s}px, ${-cy * s}px) scale(${s})`;
      const st = nearStation(room, q) ?? undefined, exit = st ? undefined : nearExit(room, q) ?? undefined, key = st?.id ?? exit?.id ?? "";
      if (key !== said) { said = key; setNear({ st, exit }); }
    };
    id = requestAnimationFrame(loop);
    return () => { cancelAnimationFrame(id); size.disconnect(); window.removeEventListener("keydown", down); window.removeEventListener("keyup", up); window.removeEventListener("blur", blur); };
  }, [room]);

  const two = tool === "compare" && before, k = open ? Math.min((two && box.w > box.h ? box.w / 2 - 20 : two ? box.w / 2 - 12 : box.w) / open.crop[2], (two ? box.h - 40 : box.h) / open.crop[3], 3.4) : 1;
  // 돋보기: 가리킨 곳을 렌즈 안에 크게 보인다(2026-12-24 사용자 「돋보기를 눌렀을때 확대되어야하는거아닌가?」). 작은 글씨를 찾으면 그 자리에 멈춘다
  const aimLens = (x: number, y: number) => { const l = lens.current; if (!l || !open) return; const r = l.offsetWidth / 2; l.style.left = `${x}px`; l.style.top = `${y}px`; l.style.backgroundPosition = `${r - (open.crop[0] * k + x) * ZOOM}px ${r - (open.crop[1] * k + y) * ZOOM}px`; };
  const middle = (t: CaseThing): [number, number] => [(t.box[0] + t.box[2] / 2 - open!.crop[0]) * k, (t.box[1] + t.box[3] / 2 - open!.crop[1]) * k];
  useEffect(() => { if (open && tool === "loupe" && !on) aimLens((open.crop[2] * k) / 2, (open.crop[3] * k) / 2); }); // 처음에는 그림 가운데
  const use = async (t: CaseThing) => { setOn(t.id); if (tool === "loupe") aimLens(...middle(t)); const a = await onUse(t, tool, close); setReply(a); setBig(!!a.img || !!a.note); if (a.note) caseSound.page(); if (a.noteAt) aimLens((a.noteAt[0] - open!.crop[0]) * k, (a.noteAt[1] - open!.crop[1]) * k); };
  const shine = (x: number, y: number) => { beam.current?.style.setProperty("--bx", `${x}px`); beam.current?.style.setProperty("--by", `${y}px`); if (!reply?.note) aimLens(x, y); };
  const left = (s: CaseStation) => s.things.filter((t) => !seen.has(t.id)).length;
  return (
    <div ref={stage} className={css.stage} onPointerDown={(e) => { if (open || busy || (e.target as HTMLElement).closest("button")) return; const r = stage.current!.getBoundingClientRect(), c = cam.current; path.current = casePath(room, pos.current, tapGoal(room, { x: c.x + (e.clientX - r.left) / c.s, y: c.y + (e.clientY - r.top) / c.s })); goal.current = path.current.shift() ?? null; }}>
      <div ref={world} className={css.world} style={{ width: room.width, height: room.height, backgroundImage: `url("${room.img}")` }} aria-label={room.name}>
        {room.fronts.map((f, i) => {
          const xs = f.shape.map((p) => p[0]), ys = f.shape.map((p) => p[1]), x = Math.min(...xs), y = Math.min(...ys);
          return <span key={i} className={css.cover} style={{ left: x, top: y, width: Math.max(...xs) - x, height: Math.max(...ys) - y, backgroundImage: `url("${room.img}")`, backgroundSize: `${room.width}px ${room.height}px`, backgroundPosition: `${-x}px ${-y}px`, zIndex: f.base, clipPath: `polygon(${f.shape.map(([px, py]) => `${px - x}px ${py - y}px`).join(",")})` }} />;
        })}
        {room.stations.map((s) => <span key={s.id} className={css.spot} data-near={near.st?.id === s.id} data-done={left(s) === 0} style={{ left: s.at.x, top: s.at.y }} />)}
        {room.exits.map((x) => <span key={x.id} className={css.exit} style={{ left: x.at.x, top: x.at.y }}>🚪 나가는 곳</span>)}
        <div ref={body} className={person.person} data-me><span className={`${person.body} ${css.walker}`}><span className={person.shadow} />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {([["stand", look.stand], ["walk", look.walk], ["front", look.front], ["backward", look.back]] as const).map(([c, src]) => <img key={c} className={person[c]} src={src} alt="" draggable={false} />)}
        </span></div>
        {room.dark && <div ref={dark} className={css.dark} />}
      </div>
      {!open && !busy && (near.st || near.exit) && <button type="button" className={css.ask} onClick={() => act.current()}>E · {near.st ? `${near.st.name} 살펴보기` : near.exit!.name}</button>}
      {open && (
        <div className={css.view} role="dialog" aria-label={`${open.name} 조사`}>
          <div className={css.shots}>
            {two && <Shot room={room} img={before} st={open} w={open.crop[2] * k} h={open.crop[3] * k} old><em>어제</em></Shot>}
            <Shot room={room} img={room.img} fine={two ? undefined : fine?.[open.id]} st={open} w={open.crop[2] * k} h={open.crop[3] * k} data-show={show}
              data-tool={tool} onPointerMove={(e) => { const r = e.currentTarget.getBoundingClientRect(); shine(e.clientX - r.left, e.clientY - r.top); }}
              onClick={(e) => { if (e.target === e.currentTarget) { setOn(null); setReply({ text: "특별한 것은 없어 보여요." }); } }}>
              {room.dark && <span ref={beam} className={css.beam} data-off={tool !== "light"} />}
              {two && <em>오늘</em>}
              {open.things.map((t, i) => <button key={t.id} type="button" className={css.thing} data-on={on === t.id} aria-label={seen.has(t.id) ? t.name : `살펴볼 곳 ${i + 1}`}
                style={{ left: (t.box[0] - open.crop[0]) * k, top: (t.box[1] - open.crop[1]) * k, width: t.box[2] * k, height: t.box[3] * k }}
                onFocus={() => shine(...middle(t))} onClick={() => use(t)}>{seen.has(t.id) && <i>✓</i>}</button>)}
              {tool === "loupe" && <span ref={lens} aria-hidden="true" className={css.lens} style={{ backgroundImage: `url("${room.img}")`, backgroundSize: `${room.width * k * ZOOM}px ${room.height * k * ZOOM}px` }} />}
            </Shot>
          </div>
          <div className={css.panel}>
            <h2>{open.name}<small>살펴본 것 {open.things.length - left(open)} / {open.things.length}</small></h2>
            <div className={css.tools} role="group" aria-label="도구">{tools.filter((t) => t !== "compare" || before).map((t) => <button key={t} type="button" aria-pressed={tool === t} onClick={() => { setTool(t); setReply(null); setOn(null); setBig(false); }}>{CASE_TOOLS[t]}</button>)}</div>
            <div aria-live="polite">{reply ? <div className={css.say} data-good={reply.good}>{reply.who && <b>{reply.who}</b>}{reply.text}{reply.more}{(reply.img || reply.note) && !big && <button type="button" onClick={() => setBig(true)} className="mt-2 block font-bold underline">🖼️ 찾은 단서 다시 보기</button>}</div>
              : <div className={css.say}>{TOOL_HINT[tool]}</div>}</div>
            <div className={css.foot}><button type="button" aria-pressed={show} onClick={() => setShow(!show)}>💡 살펴볼 곳 {show ? "숨기기" : "보기"}</button><button type="button" onClick={close}>돌아가기</button></div>
          </div>
          {big && reply && (reply.img || reply.note) && <div className={css.found} role="dialog" aria-modal="true" aria-label="찾은 단서" onClick={() => setBig(false)}><section onClick={(e) => e.stopPropagation()}>
            <h3>🔎 단서를 찾았어요!</h3>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            {reply.img && <img src={reply.img} alt="" />}{reply.note && <blockquote>{reply.note}</blockquote>}<p>{reply.text}</p>
            <button type="button" autoFocus onClick={() => setBig(false)}>알겠어요</button></section></div>}
        </div>
      )}
    </div>
  );
}
