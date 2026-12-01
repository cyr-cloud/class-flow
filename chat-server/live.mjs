// 수업 알림 종 (OPS-04). 수업 내용은 담지 않는다. "몇 번째로 바뀌었다"만 알려 학생 화면이 그때 새로 받게 한다.
import { createHmac, timingSafeEqual } from 'node:crypto';

export const MAX_ROOM = 600, MAX_TOTAL = 3000, MAX_IP = 500;
const GAP = 300;
const ROOM = /^[a-zA-Z0-9_-]{1,64}$/;

export const signRing = (body, secret) => createHmac('sha256', secret).update(`live:${body}`).digest('base64url');

export function readRing(body, signature, secret, now = Date.now()) {
  const expected = signRing(body, secret);
  if (typeof signature !== 'string' || signature.length !== expected.length || !timingSafeEqual(Buffer.from(signature), Buffer.from(expected))) throw Error('서명이 올바르지 않아요.');
  const ring = JSON.parse(body);
  if (!ROOM.test(ring.room) || !Number.isSafeInteger(ring.r) || ring.r < 0 || !['t', 's'].includes(ring.k) || !Number.isFinite(ring.at) || Math.abs(now - ring.at) > 60000) throw Error('알림을 확인할 수 없어요.');
  return ring;
}

export function attachLive(io, { secret }) {
  const live = io.of('/live');
  const ips = new Map(), waiting = new Map();
  // 앞에 선 Caddy가 붙인 맨 끝 주소만 믿는다
  const ipOf = (socket) => String(socket.handshake.headers['x-forwarded-for'] || socket.handshake.address).split(',').pop().trim();
  live.use((socket, next) => {
    const room = socket.handshake.auth?.room;
    if (typeof room !== 'string' || !ROOM.test(room)) return next(Error('수업 코드를 확인해 주세요.'));
    if (live.sockets.size >= MAX_TOTAL || (live.adapter.rooms.get(room)?.size ?? 0) >= MAX_ROOM || (ips.get(ipOf(socket)) ?? 0) >= MAX_IP) return next(Error('연결이 가득 찼어요.'));
    next();
  });
  live.on('connection', (socket) => {
    const ip = ipOf(socket);
    ips.set(ip, (ips.get(ip) ?? 0) + 1);
    socket.join(socket.handshake.auth.room);
    socket.on('disconnect', () => { const n = (ips.get(ip) ?? 1) - 1; if (n > 0) ips.set(ip, n); else ips.delete(ip); });
  });

  // 같은 수업의 알림은 0.3초에 한 번으로 모은다. 강사가 바꾼 것이 섞이면 급한 알림으로
  function ring({ room, r, k }) {
    const w = waiting.get(room);
    if (w) { w.next = { r: Math.max(r, w.next?.r ?? 0), k: k === 't' || w.next?.k === 't' ? 't' : 's' }; return; }
    live.to(room).emit('ring', { r, k });
    const entry = { next: null };
    entry.timer = setTimeout(() => { waiting.delete(room); if (entry.next) ring({ room, ...entry.next }); }, GAP);
    entry.timer.unref();
    waiting.set(room, entry);
  }
  function handle(req, res) {
    let body = '';
    const end = (code) => { res.writeHead(code, { 'Content-Type': 'application/json' }); res.end(JSON.stringify({ ok: code === 200 })); };
    req.setEncoding('utf8');
    req.on('data', (part) => { body += part; if (body.length > 512) { end(413); req.destroy(); } });
    req.on('end', () => { if (res.writableEnded) return; try { ring(readRing(body, req.headers['x-ring-signature'], secret)); end(200); } catch { end(403); } });
    req.on('error', () => {});
  }
  return { handle, ring, close: () => { for (const w of waiting.values()) clearTimeout(w.timer); waiting.clear(); } };
}
