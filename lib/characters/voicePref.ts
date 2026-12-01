// 소개 영상 소리 (GAME-43). 카드를 열 때마다 한 번 나온다. 끄면 이 브라우저에 기억해서 다음 카드부터 저절로 나오지 않는다.

const KEY = "classflow:character-voice";

export function voiceOn(): boolean {
  try { return localStorage.getItem(KEY) !== "off"; } catch { return true; }
}

export function saveVoice(on: boolean): void {
  try { if (on) localStorage.removeItem(KEY); else localStorage.setItem(KEY, "off"); } catch { /* 기억하지 못해도 된다 */ }
}
