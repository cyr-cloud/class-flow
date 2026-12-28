import { DOOR_X, houseLook, type House, type HouseState, type Piece } from "@/lib/space/houses";
import { seenRect } from "@/lib/space/zoom";
import styles from "./HouseView.module.css";

const box = (p: Piece) => ({ left: p.left, top: p.top, width: p.w, height: p.h, zIndex: p.z ? Math.round(p.z) : 1 });

/** 분양 집 한 채(GAME-211): 빈 집은 1등급 그림 + 「입주자 구함」 팻말, 입주하면 등급 그림 · 3등급부터 마당과 드래곤 · 신수 */
/** 그림에서 문을 눌렀는가: 문 가운데 ±12% · 아래 40%(2026-12-18 사용자 「문앞에서도 들어가져야지」) */
const onDoor = (e: React.MouseEvent<HTMLElement>, cx: number) => {
  const r = seenRect(e.currentTarget);
  const fx = (e.clientX - r.left) / r.width, fy = (e.clientY - r.top) / r.height;
  return Math.abs(fx - cx) < 0.12 && fy > 0.6;
};

export function HouseView({ house, state, onOpen }: { house: House; state: HouseState | null; onOpen?: (door: boolean) => void }) {
  const look = houseLook(house, state);
  return (
    <>
      {/* eslint-disable @next/next/no-img-element */}
      {look.yard && <img className={styles.piece} src={look.yard.src} alt="" draggable={false} style={box(look.yard)} />}
      <img className={styles.piece} data-house={house.id} data-grade={look.grade} data-vacant={look.vacant || undefined} src={look.house.src} alt="" draggable={false} style={box(look.house)}
        // 집을 누르면 「내 집」 창이 열린다(입주 · 월세 · 등급). 사는 사람이 있는 집의 문을 누르면 들어간다(GAME-212)
        {...(onOpen ? { "data-click": true, title: state ? `${state.owner}의 집 · 문을 누르면 들어가요` : "빈 집 · 입주자 구함", onPointerDown: (e: React.PointerEvent) => e.stopPropagation(), onClick: (e: React.MouseEvent<HTMLElement>) => onOpen(onDoor(e, DOOR_X[house.style][look.grade - 1] ?? 0.5)) } : {})} />
      {look.pets.map((p, i) => <img key={i} className={styles.pet} src={p.src} alt="" draggable={false} style={{ left: p.left, top: p.top, width: p.w, zIndex: Math.round(p.z) }} />)}
      {/* eslint-enable @next/next/no-img-element */}
      {look.sign && (
        <div className={styles.sign} data-zone={house.zone} style={{ ...box(look.sign), backgroundImage: `url("${look.sign.src}")` }}>
          <span>입주자<br />구함</span>
        </div>
      )}
      {state && <div className={styles.plate} data-gold={look.grade >= 4 || undefined} style={{ left: look.plate.x, top: look.plate.y }}>{state.owner}의 집<em>{look.grade}등급</em>{state.greet && <small>“{state.greet}”</small>}</div>}
    </>
  );
}
