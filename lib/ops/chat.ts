import 'server-only';
import { createHmac } from 'node:crypto';

// CLS-72 운영진 화면: 채팅 서버(/transcript)에서 그 수업의 최근 채팅 100개를 읽는다.
// 서명은 수업 알림(live:)과 다른 머리말(transcript:)을 써서 서로 바꿔 쓸 수 없다. 못 읽으면 null.
export interface OpsChatMessage { name: string; role: string; text: string; createdAt: string }
export interface OpsChat { messages: OpsChatMessage[]; hasMore: boolean }

export async function readTranscript(room: string): Promise<OpsChat | null> {
  const url = process.env.CHAT_SERVER_URL, secret = process.env.CHAT_TOKEN_SECRET;
  if (!url || !secret || secret.length < 32) return null;
  const body = JSON.stringify({ room, at: Date.now() });
  const signature = createHmac('sha256', secret).update(`transcript:${body}`).digest('base64url');
  try {
    const res = await fetch(`${url.replace(/\/$/, '')}/transcript`, {
      method: 'POST', headers: { 'Content-Type': 'application/json', 'x-transcript-signature': signature },
      body, cache: 'no-store', signal: AbortSignal.timeout(4000),
    });
    if (!res.ok) return null;
    const data = (await res.json()) as { ok?: boolean; messages?: OpsChatMessage[]; hasMore?: boolean };
    return data.ok && Array.isArray(data.messages) ? { messages: data.messages, hasMore: !!data.hasMore } : null;
  } catch {
    return null;
  }
}
