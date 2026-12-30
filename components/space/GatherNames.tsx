// 모집 중인 게임에 누가 참가했는지(2026-12-30 사용자 「누가 참가했는지도 볼수있게 해주면 좋겠어」). 그림으로 말해요와 숨바꼭질이 같이 쓴다
export default function GatherNames({ players, me, card = false }: { /** 가운데 카드 안: 위아래를 띄운다 */ card?: boolean; players: readonly { pid: string; name: string }[]; me: string }) {
  if (!players.length) return null;
  return (
    <ul aria-label="참가한 사람" className={`m-0 flex max-h-[88px] list-none flex-wrap justify-center gap-1 overflow-y-auto p-0${card ? " !my-3" : ""}`}>
      {players.map((p) => <li key={p.pid} className={`max-w-[130px] truncate rounded-full px-2.5 py-0.5 text-xs font-bold ${p.pid === me ? "bg-mocha text-paper" : "bg-gardenia text-ink"}`}>{p.name}</li>)}
    </ul>
  );
}
