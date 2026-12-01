// 소개 영상 소리 (GAME-43). 카드를 열 때마다 한 번 나온다. 끄면 이 탭을 닫을 때까지만 기억한다(다음 방문에는 다시 나온다).

const KEY = "classflow:character-voice";

export function voiceOn(): boolean {
  try { localStorage.removeItem(KEY); /* 예전에 계속 기억하던 값은 지운다 */ } catch { /* 없어도 된다 */ }
  try { return sessionStorage.getItem(KEY) !== "off"; } catch { return true; }
}

export function saveVoice(on: boolean): void {
  try { if (on) sessionStorage.removeItem(KEY); else sessionStorage.setItem(KEY, "off"); } catch { /* 기억하지 못해도 된다 */ }
}
