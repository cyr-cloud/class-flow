// 숨바꼭질(GAME-189, 2026-12-15 사용자 「학생이 숨바꼭질 만들어달라했눈데」「숨바꼭질부터」)
// 마을에서 여는 숨바꼭질. 모집 → 숨기 → 찾기 → 끝.
// 사용자 결정(2026-12-15 「어차피 에셋 뒤에 숨을 공간은 많으니 이름표만 안보이게 가려주면 될듯? 6으로 치고 다니면서 찾을수있게」):
// 소품으로 변신하지 않는다. 숨는 사람은 건물·나무 뒤에 숨고 이름표만 가린다. 술래가 6번(치기)으로 치면 들킨다.
// 힌트는 없다(2026-12-15 사용자 「힌트 빼도 될거같은데」).
// 모집한 사람이 있는 존에서 한다(2026-12-30 사용자 「숨바꼭질도 아무데서나 할수있게 해줘, 대신 숨바꼭질 모집한 사람이 있는 존에서 시작하게」). 끝날 때까지 다른 존으로 못 간다.
// 방(마을) 하나에 한 판. 판정은 모두 서버가 한다. 보상은 아직 없다.
export const HIDE = {
  GATHER: 20000, // 모집
  HIDING: 30000, // 숨는 시간(술래는 눈 감고 제자리)
  SEEK: 180000, // 찾는 시간(2026-12-15 사용자 「3분으로 늘려」)
  MIN: 3, // 술래 1 + 숨는 사람 2
  MAX: 12,
  COOL: 30000, // 한 판이 끝나고 다음 판을 열 수 있을 때까지
};

/**
 * people(zone): 지금 그 존에 있는 사람들 [{ pid, name }]. open(p)의 p.zone이 이번 판을 하는 존이다
 * send(event, payload): 방 모두에게 알림
 * prepare(pids, seeker): 숨기가 시작될 때 참가자의 집중·앉기 등을 푼다
 * away(pid): 접속이 잠깐 끊겨 돌아오기를 기다리는 사람인가(GAME-197). 숨기가 시작될 때 빼지 않는다
 */
export function createHide({ now = Date.now, random = Math.random, people, send, prepare = () => {}, away = () => false }) {
  let g = null, coolUntil = 0;
  const view = () => g && { zone: g.zone, phase: g.phase, left: Math.max(0, g.endsAt - now()), host: g.host, seeker: g.seeker, players: [...g.players.keys()], hiders: [...g.hiders], found: [...g.found] };
  const tell = () => send('hide', view());
  function end(win, why) {
    if (!g) return;
    const names = (pids) => pids.map((pid) => g.players.get(pid)).filter(Boolean);
    const result = { win, why, seeker: g.seeker ? g.players.get(g.seeker) ?? null : null, survivors: names([...g.hiders]), found: names([...g.found]) };
    g = null;
    coolUntil = now() + HIDE.COOL;
    send('hide:end', result);
    send('hide', null);
  }
  function startHiding() {
    const here = new Set(people(g.zone).map((p) => p.pid));
    for (const pid of [...g.players.keys()]) if (!here.has(pid) && !away(pid)) g.players.delete(pid);
    if (g.players.size < HIDE.MIN) return end(null, 'few');
    const pids = [...g.players.keys()];
    g.seeker = pids[Math.floor(random() * pids.length)];
    g.hiders = new Set(pids.filter((pid) => pid !== g.seeker));
    g.phase = 'hiding';
    g.endsAt = now() + HIDE.HIDING;
    prepare(pids, g.seeker);
    tell();
  }
  return {
    view,
    /** 이번 판을 하는 존(판이 없으면 null) */
    zone: () => g?.zone ?? null,
    /** 이 사람이 지금 판에 들어 있나(모집 중 포함) */
    has: (pid) => !!g?.players.has(pid),
    /** 숨기·찾기가 도는 중의 참가자인가 */
    playing: (pid) => !!g && g.phase !== 'gather' && g.players.has(pid),
    /** 지금 움직이면 안 되는 사람인가(숨는 시간의 술래) */
    frozen: (pid) => !!g && g.phase === 'hiding' && pid === g.seeker,
    /** 아직 안 들킨 숨은 사람인가 */
    hidden: (pid) => !!g?.hiders.has(pid),
    /** 지금 찾는 중인 술래인가 */
    seeking: (pid) => !!g && g.phase === 'seek' && pid === g.seeker,
    open(p) {
      const t = now();
      if (g) return { ok: false, error: '이미 숨바꼭질이 열려 있어요.' };
      if (t < coolUntil) return { ok: false, error: `조금 뒤에 다시 열 수 있어요. (${Math.ceil((coolUntil - t) / 1000)}초)` };
      const zone = p.zone ?? 'village';
      if (!people(zone).some((x) => x.pid === p.pid)) return { ok: false, error: '여기서는 열 수 없어요.' };
      g = { zone, phase: 'gather', endsAt: t + HIDE.GATHER, host: p.pid, players: new Map([[p.pid, p.name]]), seeker: null, hiders: new Set(), found: new Set() };
      tell();
      return { ok: true };
    },
    join(p) {
      if (!g || g.phase !== 'gather') return { ok: false, error: '지금은 참가할 수 없어요. 다음 판을 기다려 주세요.' };
      if (g.players.has(p.pid)) return { ok: true };
      if (g.players.size >= HIDE.MAX) return { ok: false, error: `한 판에 ${HIDE.MAX}명까지 할 수 있어요.` };
      if (!people(g.zone).some((x) => x.pid === p.pid)) return { ok: false, error: '숨바꼭질을 하는 존에 있어야 참가할 수 있어요.' };
      g.players.set(p.pid, p.name);
      tell();
      return { ok: true };
    },
    /** 모집 중에 참가를 취소한다(2026-12-16 사용자 「숨바꼭질 참가 취소 … 가능하게 해줘」). 숨기가 시작된 뒤에는 못 한다 */
    leave(pid) {
      if (!g || g.phase !== 'gather') return { ok: false, error: '숨기가 시작된 뒤에는 취소할 수 없어요.' };
      if (!g.players.has(pid)) return { ok: true };
      this.drop(pid);
      return { ok: true };
    },
    /** 판에서 빠진다(마을을 떠나거나 나감). 술래가 빠지면 판이 끝난다 */
    drop(pid) {
      if (!g || !g.players.has(pid)) return;
      if (g.phase === 'gather') {
        g.players.delete(pid);
        if (!g.players.size) { g = null; send('hide', null); return; }
        if (g.host === pid) g.host = g.players.keys().next().value;
        return tell();
      }
      if (pid === g.seeker) return end(null, 'seeker-left');
      g.hiders.delete(pid);
      g.found.delete(pid);
      g.players.delete(pid);
      if (!g.hiders.size) return end(g.phase === 'seek' && g.found.size ? 'seeker' : null, 'hiders-left');
      tell();
    },
    /** 술래의 치기가 숨은 사람에게 닿았다(거리 판정은 부르는 쪽이 한다). 들켰으면 true */
    found(pid) {
      if (!g || g.phase !== 'seek' || !g.hiders.has(pid)) return false;
      g.hiders.delete(pid);
      g.found.add(pid);
      send('hide:found', { pid, name: g.players.get(pid) });
      if (!g.hiders.size) end('seeker', 'all-found'); else tell();
      return true;
    },
    /** 1초에 몇 번 불러도 된다. 시간이 되면 다음 단계로 넘긴다 */
    tick(t = now()) {
      if (!g) return;
      if (t < g.endsAt) return;
      if (g.phase === 'gather') return startHiding();
      if (g.phase === 'hiding') { g.phase = 'seek'; g.endsAt = t + HIDE.SEEK; return tell(); }
      end('hiders', 'time');
    },
  };
}
