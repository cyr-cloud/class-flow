// 레벨 올리는 법 (2026-12-02 학생 요청). 경험치는 공부로 얻은 발자국만 쌓인다 — DB footprints_me의 earned와 같은 기준.
// 값은 DB 함수에 있다: 퀴즈 2(202612010013), 출석 2 · 도장 7개 5 · 개근 20(202612010014)

const WAYS: [string, string, string][] = [
  ["📅", "마을 출석", "하루 한 번 +2"],
  ["🐶", "강아지 퀴즈 맞히기", "한 문제 +2 (직업 의상 입으면 +4)"],
  ["🎁", "출석 도장 7개", "+5"],
  ["🏅", "한 달 개근", "+20"],
];

export default function LevelHowTo({ className = "" }: { className?: string }) {
  return (
    <section aria-label="레벨 올리는 법" className={`rounded-2xl border border-line-strong bg-paper px-5 py-4 text-sm text-ink ${className}`}>
      <h2 className="font-bold">⬆️ 레벨 올리는 법</h2>
      <p className="mt-1 text-xs text-ink-soft">공부로 얻은 발자국이 경험치로 쌓여요. 발자국을 써도 경험치는 줄지 않아요.</p>
      <ul className="mt-3 grid gap-1.5">
        {WAYS.map(([icon, name, value]) => (
          <li key={name} className="flex items-center gap-2"><span aria-hidden="true">{icon}</span><span className="flex-1">{name}</span><b className="tabular-nums text-mocha-deep">경험치 {value}</b></li>
        ))}
      </ul>
      <p className="mt-3 text-xs text-mute">퀴즈 대결 · 꼬마 AI 잡기 · 선물 · 선물상자 · MVP 선물 발자국은 쓸 수 있지만 경험치에는 들어가지 않아요. 레벨이 오르면 새 캐릭터를 받아요.</p>
    </section>
  );
}
