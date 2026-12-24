// CLS-72 운영진 화면(/ops)용 채팅 기록 읽기. 앱 서버가 비밀값으로 서명한 요청에만 그 수업의 최근 채팅을 준다.
// 탭 식별자(actor)와 반응한 사람은 내보내지 않는다. 이름·역할·글·시각만.
// CLS-106(2026-12-24 수업 채팅 기록): before(메시지 번호)를 주면 그보다 앞 100개를 준다. 앱이 이것을 이어 읽어 차시 전체 기록을 만든다.
// 귓속말은 수업 채팅에 없다(보내는 명령이 message · reaction · pin뿐, auth.mjs validateCommand).
import { createHmac, timingSafeEqual } from 'node:crypto';

const ROOM = /^[a-zA-Z0-9_-]{1,64}$/;

export const signTranscript = (body, secret) => createHmac('sha256', secret).update(`transcript:${body}`).digest('base64url');

export function readTranscriptAsk(body, signature, secret, now = Date.now()) {
  const expected = signTranscript(body, secret);
  if (typeof signature !== 'string' || signature.length !== expected.length || !timingSafeEqual(Buffer.from(signature), Buffer.from(expected))) throw Error('서명이 올바르지 않아요.');
  const ask = JSON.parse(body);
  if (!ROOM.test(ask.room) || !Number.isFinite(ask.at) || Math.abs(now - ask.at) > 60000) throw Error('요청을 확인할 수 없어요.');
  if (ask.before !== undefined && ask.before !== null && !/^\d{1,18}$/.test(String(ask.before))) throw Error('요청을 확인할 수 없어요.');
  return ask;
}

export function transcriptOf(snapshot) {
  return { messages: snapshot.messages.map(m => ({ id: m.id, name: m.name, role: m.role, text: m.text, createdAt: m.createdAt })), hasMore: snapshot.hasMore };
}

export function transcriptHandler(store, secret) {
  return (req, res) => {
    const end = (code, data) => { res.writeHead(code, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' }); res.end(JSON.stringify(data)); };
    let body = '';
    req.on('data', chunk => { body += chunk; if (body.length > 1024) { end(413, { ok: false }); req.destroy(); } });
    req.on('end', async () => {
      if (res.writableEnded) return;
      let ask;
      try { ask = readTranscriptAsk(body, req.headers['x-transcript-signature'], secret); } catch { return end(403, { ok: false }); }
      try { end(200, { ok: true, ...transcriptOf(await store.snapshot(ask.room, false, ask.before == null ? null : String(ask.before))) }); } catch { end(500, { ok: false }); }
    });
  };
}
