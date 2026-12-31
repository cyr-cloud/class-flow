import { CALL_KINDS, openCallGone, openCallSession, openCallTicket, signCallSession, trackName, type CallKind } from '@/lib/space/callToken';

// 팀 통화(GAME-357): 비밀 키를 화면에 주지 않고 Cloudflare 중계에 대신 말해 준다. 소리와 화면은 여기를 지나지 않는다.
const API = 'https://rtc.live.cloudflare.com/v1/apps';
const no = (message: string, status = 400) => Response.json({ message }, { status });
const isKind = (k: unknown): k is CallKind => CALL_KINDS.includes(k as CallKind);
const sdpOk = (s: unknown): s is string => typeof s === 'string' && s.length > 10 && s.length < 200_000;
const isN = (n: unknown): n is number => Number.isInteger(n) && (n as number) > 0 && (n as number) < 1e6;
const MID = /^[\w-]{1,16}$/, SES = /^[\w-]{16,80}$/;

export async function POST(request: Request) {
  const origin = request.headers.get('origin');
  if (origin && new URL(origin).host !== request.headers.get('host')) return no('이 화면에서는 쓸 수 없어요.', 403);
  const app = process.env.CF_REALTIME_APP_ID, key = process.env.CF_REALTIME_APP_SECRET, secret = process.env.CHAT_TOKEN_SECRET;
  if (!app || !key || !secret) return no('팀 통화를 준비하고 있어요.', 503);
  let b: Record<string, unknown>;
  try { b = await request.json(); } catch { return no('요청을 읽지 못했어요.'); }
  if (!b || typeof b !== 'object') return no('요청을 읽지 못했어요.');
  const cf = async (path: string, method: string, body?: unknown) => {
    const r = await fetch(`${API}/${app}/${path}`, { method, headers: { authorization: `Bearer ${key}`, 'content-type': 'application/json' }, body: body === undefined ? undefined : JSON.stringify(body), signal: AbortSignal.timeout(12_000), cache: 'no-store' });
    const j = await r.json().catch(() => ({})) as Record<string, unknown>;
    if (!r.ok || j.errorCode) throw Error(r.status === 410 ? '닫힌 연결' : `중계 ${r.status} ${String(j.errorCode ?? '')}`);
    return j;
  };
  type Track = { mid?: string; trackName?: string; errorCode?: string };
  try {
    if (b.do === 'gone') {
      const list = (Array.isArray(b.tokens) ? b.tokens.slice(0, 20) : []).map((t) => openCallGone(secret, t)).filter((s): s is string => !!s);
      await Promise.all(list.map(async (s) => {
        const j = await cf(`sessions/${s}`, 'GET'), mids = ((j.tracks ?? []) as (Track & { status?: string })[]).filter((t) => t.mid && t.status !== 'inactive').map((t) => ({ mid: t.mid }));
        if (mids.length) await cf(`sessions/${s}/tracks/close`, 'PUT', { tracks: mids, force: true });
      }).map((p) => p.catch(() => {})));
      return Response.json({ ok: true });
    }
    const t = openCallTicket(secret, b.token);
    if (!t) return no('팀 구역 안에서 다시 눌러 주세요.', 403);
    if (b.do === 'new') {
      const j = await cf('sessions/new', 'POST');
      return Response.json({ session: signCallSession(secret, t, String(j.sessionId)) });
    }
    const session = openCallSession(secret, b.session, t);
    if (!session) return no('통화에 다시 들어와 주세요.', 403);
    if (b.do === 'push') {
      const tracks = Array.isArray(b.tracks) ? b.tracks as { mid: unknown; kind: unknown; n: unknown }[] : [];
      if (!sdpOk(b.sdp) || !tracks.length || tracks.length > 3 || !tracks.every((x) => isKind(x?.kind) && isN(x.n) && typeof x.mid === 'string' && MID.test(x.mid))) return no('보내지 못했어요.');
      const j = await cf(`sessions/${session}/tracks/new`, 'POST', { sessionDescription: { type: 'offer', sdp: b.sdp }, tracks: tracks.map((x) => ({ location: 'local', mid: x.mid, trackName: trackName(t, t.pid, x.kind as CallKind, x.n as number) })) });
      if (((j.tracks ?? []) as Track[]).some((x) => x.errorCode)) throw Error('보내기');
      return Response.json({ sdp: (j.sessionDescription as { sdp: string }).sdp });
    }
    if (b.do === 'pull') {
      const want = Array.isArray(b.want) ? b.want as { session: unknown; pid: unknown; kind: unknown; n: unknown }[] : [];
      if (!want.length || want.length > 30 || !want.every((x) => isKind(x?.kind) && isN(x.n) && typeof x.pid === 'string' && /^[a-f0-9]{12}$/.test(x.pid) && typeof x.session === 'string' && SES.test(x.session))) return no('받지 못했어요.');
      const j = await cf(`sessions/${session}/tracks/new`, 'POST', { tracks: want.map((x) => ({ location: 'remote', sessionId: x.session, trackName: trackName(t, x.pid as string, x.kind as CallKind, x.n as number) })) });
      const got = (j.tracks ?? []) as Track[];
      // 아직 안 나온 것은 mid 없이 돌려주고, 화면이 조금 뒤에 다시 부탁한다
      return Response.json({ mids: want.map((x, i) => { const name = trackName(t, x.pid as string, x.kind as CallKind, x.n as number), g = got.find((k) => k.trackName === name) ?? got[i]; return g && !g.errorCode ? g.mid ?? null : null; }), sdp: (j.sessionDescription as { sdp?: string } | undefined)?.sdp ?? null });
    }
    if (b.do === 'answer') {
      if (!sdpOk(b.sdp)) return no('잇지 못했어요.');
      await cf(`sessions/${session}/renegotiate`, 'PUT', { sessionDescription: { type: 'answer', sdp: b.sdp } });
      return Response.json({ ok: true });
    }
    if (b.do === 'close') {
      const mids = Array.isArray(b.mids) ? b.mids.filter((m): m is string => typeof m === 'string' && MID.test(m)).slice(0, 40) : [];
      if (mids.length) await cf(`sessions/${session}/tracks/close`, 'PUT', { tracks: mids.map((mid) => ({ mid })), force: true });
      return Response.json({ ok: true });
    }
    return no('알 수 없는 요청이에요.');
  } catch (e) {
    // 한동안 아무것도 안 오가면 중계가 연결을 닫는다. 화면이 새로 만들어 잇는다
    if (e instanceof Error && e.message === '닫힌 연결') return no('연결을 새로 이어요.', 410);
    console.error('팀 통화', e instanceof Error ? e.message : '');
    return no('통화를 잇지 못했어요. 잠시 뒤에 다시 해 주세요.', 502);
  }
}
