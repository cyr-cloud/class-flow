// 수업이 바뀌면 실시간 서버에 알린다 (OPS-04). 내용은 보내지 않고 몇 번째로 바뀌었는지만 보낸다.
// 알리지 못해도 저장은 이미 끝났고, 학생 화면은 스스로 다시 물어본다.
import { createHmac } from "node:crypto";

/** 알림을 받을 주소. 준비되지 않았으면 null → 화면은 예전처럼 계속 물어본다 */
export function bellUrl(): string | null {
  const url = process.env.CHAT_SERVER_URL, secret = process.env.CHAT_TOKEN_SECRET;
  if (!url || !secret || secret.length < 32 || process.env.LIVE_BELL === "off") return null;
  // 로컬 검증 중에는 운영 서버에 알리지 않는다
  if (process.env.CLASSFLOW_LOCAL_ONLY === "1" && !/^https?:\/\/(127\.0\.0\.1|localhost)[:/]/.test(`${url}/`)) return null;
  return url.replace(/\/$/, "");
}

export async function ringBell(room: string, revision: number, teacher: boolean): Promise<void> {
  const url = bellUrl();
  if (!url) return;
  const body = JSON.stringify({ room, r: revision, k: teacher ? "t" : "s", at: Date.now() });
  const signature = createHmac("sha256", process.env.CHAT_TOKEN_SECRET!).update(`live:${body}`).digest("base64url");
  const send = () => fetch(`${url}/ring`, { method: "POST", headers: { "Content-Type": "application/json", "x-ring-signature": signature }, body, cache: "no-store", signal: AbortSignal.timeout(2500) }).then(() => {}, () => {});
  try {
    // 응답을 먼저 돌려주고 알린다. 요청 밖(시험 등)에서는 바로 보낸다
    const { after } = await import("next/server");
    after(send);
  } catch {
    void send();
  }
}
