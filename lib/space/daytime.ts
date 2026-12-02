// 마을 시간대 (GAME-75, 2026-12-02 사용자 요청 「시간에 따라 어두워지게, 4버전」).
// 한국 시간으로 아침 6~10시 · 낮 10~17시 · 저녁 노을 17~20시 · 밤 20~6시. 그림은 그대로 두고 화면에 색만 덧칠한다.
export type Daytime = "morning" | "day" | "evening" | "night";
export const DAYTIMES: Daytime[] = ["morning", "day", "evening", "night"];

export function daytime(now: Date = new Date()): Daytime {
  const hour = Number(new Intl.DateTimeFormat("en-US", { timeZone: "Asia/Seoul", hour: "numeric", hourCycle: "h23" }).format(now));
  if (hour >= 6 && hour < 10) return "morning";
  if (hour >= 10 && hour < 17) return "day";
  if (hour >= 17 && hour < 20) return "evening";
  return "night";
}

/** 주소 끝의 ?time=night 처럼 시간대를 골라 볼 수 있다(확인용) */
export function pickDaytime(search: string, now?: Date): Daytime {
  const want = new URLSearchParams(search).get("time");
  return DAYTIMES.includes(want as Daytime) ? (want as Daytime) : daytime(now);
}
