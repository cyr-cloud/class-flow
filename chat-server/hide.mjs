// 숨바꼭질(GAME-189, 2026-12-15 사용자 「학생이 숨바꼭질 만들어달라했눈데」「숨바꼭질부터」)
// 마을 광장에서 여는 소품 변신 숨바꼭질. 모집 → 숨기 → 찾기 → 끝.
// 숨는 사람은 소품으로 보이고, 서버가 같은 모양의 가짜 소품을 함께 뿌린다. 술래가 가까이에서 소품을 찍으면 판정한다.
// 방(마을) 하나에 한 판. 판정은 모두 서버가 한다(자리·거리·시간). 보상은 아직 없다.
export const HIDE = {
  GATHER: 20000, // 모집
  HIDING: 30000, // 숨는 시간(술래는 눈 감고 제자리)
  SEEK: 120000, // 찾는 시간
  MIN: 3, // 술래 1 + 숨는 사람 2
  MAX: 12,
  NEAR: 170, // 술래가 소품을 찍을 수 있는 거리
  STUN: 8000, // 가짜를 찍으면 멈추는 시간
  COOL: 30000, // 한 판이 끝나고 다음 판을 열 수 있을 때까지
  HINT: 30000, // 숨은 사람이 움찔하는 간격
  DECOYS: 10,
};
/** 숨바꼭질 놀이터: 광장 가운데. 판이 도는 동안 참가자는 이 안에서만 움직인다 */
export const HIDE_AREA = { left: 900, right: 3400, top: 1100, bottom: 2550 };
/** 가짜 소품을 놓는 기준 자리(꼬마 AI가 나오는 걸을 수 있는 자리 중 놀이터 안) */
export const HIDE_SPOTS = [[1000, 2300], [3300, 2300], [1800, 2450], [2420, 2450], [2100, 1200], [1500, 1470], [2700, 1470]];
export const HIDE_PROPS = ['box', 'pot', 'barrel', 'basket', 'lamp', 'snowman'];

const inArea = (p) => p.x >= HIDE_AREA.left && p.x <= HIDE_AREA.right && p.y >= HIDE_AREA.top && p.y <= HIDE_AREA.bottom;

/**
 * people(): 지금 광장에 있는 사람들 [{ pid, name, x, y }]
 * send(event, payload): 방 모두에게 알림
 * prepare(pids, seeker): 숨기가 시작될 때 참가자를 놀이터로 모으고 탈것·앉기 등을 푼다
 */
export function createHide({ now = Date.now, random = Math.random, people, send, prepare = () => {} }) {
  let g = null, coolUntil = 0, seq = 0;
  const pick = (list) => list[Math.floor(random() * list.length)];
  const view = () => {
    if (!g) return null;
    const t = now();
    return {
      phase: g.phase, left: Math.max(0, g.endsAt - t), host: g.host, seeker: g.seeker, players: [...g.players.keys()],
      hiders: Object.fromEntries(g.hiders), found: [...g.found], decoys: g.decoys, stun: Math.max(0, g.stunUntil - t),
    };
  };
  const tell = () => send('hide', view());
  function end(win, why) {
    if (!g) return;
    const names = (pids) => pids.map((pid) => g.players.get(pid)).filter(Boolean);
    const result = { win, why, seeker: g.seeker ? g.players.get(g.seeker) ?? null : null, survivors: names([...g.hiders.keys()]), found: names([...g.found]) };
    g = null;
    coolUntil = now() + HIDE.COOL;
    send('hide:end', result);
    send('hide', null);
  }
  function startHiding() {
    const here = new Map(people().map((p) => [p.pid, p]));
    for (const pid of [...g.players.keys()]) if (!here.has(pid)) g.players.delete(pid);
    if (g.players.size < HIDE.MIN) return end(null, 'few');
    const pids = [...g.players.keys()];
    g.seeker = pick(pids);
    g.hiders = new Map(pids.filter((pid) => pid !== g.seeker).map((pid) => [pid, pick(HIDE_PROPS)]));
    g.decoys = Array.from({ length: HIDE.DECOYS }, () => {
      const [x, y] = pick(HIDE_SPOTS);
      return { id: `d${++seq}`, x: Math.round(x + (random() * 2 - 1) * 130), y: Math.round(y + (random() * 2 - 1) * 90), kind: pick(HIDE_PROPS) };
    });
    g.phase = 'hiding';
    g.endsAt = now() + HIDE.HIDING;
    prepare(pids, g.seeker);
    tell();
  }
  function startSeek() {
    g.phase = 'seek';
    g.endsAt = now() + HIDE.SEEK;
    g.hintAt = now() + HIDE.HINT;
    tell();
  }
  return {
    view,
    /** 이 사람이 지금 판에 들어 있나(모집 중 포함) */
    has: (pid) => !!g?.players.has(pid),
    /** 숨기·찾기가 도는 중의 참가자인가(탈것·앉기·춤을 막는 데 쓴다) */
    playing: (pid) => !!g && g.phase !== 'gather' && g.players.has(pid),
    /** 지금 움직이면 안 되는 사람인가(눈 감은 술래, 가짜를 찍어 멈춘 술래) */
    frozen: (pid) => !!g && pid === g.seeker && (g.phase === 'hiding' || (g.phase === 'seek' && g.stunUntil > now())),
    /** 아직 안 들킨 숨은 사람인가 */
    hidden: (pid) => !!g?.hiders.has(pid),
    open(p) {
      const t = now();
      if (g) return { ok: false, error: '이미 숨바꼭질이 열려 있어요.' };
      if (t < coolUntil) return { ok: false, error: `조금 뒤에 다시 열 수 있어요. (${Math.ceil((coolUntil - t) / 1000)}초)` };
      if (!people().some((x) => x.pid === p.pid)) return { ok: false, error: '광장에서만 열 수 있어요.' };
      g = { phase: 'gather', endsAt: t + HIDE.GATHER, host: p.pid, players: new Map([[p.pid, p.name]]), seeker: null, hiders: new Map(), found: new Set(), decoys: [], stunUntil: 0, hintAt: 0 };
      tell();
      return { ok: true };
    },
    join(p) {
      if (!g || g.phase !== 'gather') return { ok: false, error: '지금은 참가할 수 없어요. 다음 판을 기다려 주세요.' };
      if (g.players.has(p.pid)) return { ok: true };
      if (g.players.size >= HIDE.MAX) return { ok: false, error: `한 판에 ${HIDE.MAX}명까지 할 수 있어요.` };
      if (!people().some((x) => x.pid === p.pid)) return { ok: false, error: '광장에 있어야 참가할 수 있어요.' };
      g.players.set(p.pid, p.name);
      tell();
      return { ok: true };
    },
    /** 판에서 빠진다(광장을 떠나거나 나감). 술래가 빠지면 판이 끝난다 */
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
    /** 술래가 소품을 찍는다. target: { pid } 숨은 사람 또는 { decoy } 가짜 소품 */
    tag(pid, target) {
      const t = now();
      if (!g || g.phase !== 'seek' || pid !== g.seeker) return { ok: false, error: '지금은 찾을 수 없어요.' };
      if (g.stunUntil > t) return { ok: false, error: '아직 움직일 수 없어요.' };
      const here = new Map(people().map((p) => [p.pid, p]));
      const me = here.get(pid);
      if (!me) return { ok: false, error: '광장에서만 찾을 수 있어요.' };
      const near = (s) => Math.hypot(s.x - me.x, s.y - me.y) <= HIDE.NEAR;
      if (typeof target?.pid === 'string' && g.hiders.has(target.pid)) {
        const it = here.get(target.pid);
        if (!it || !near(it)) return { ok: false, error: '조금 더 가까이 가야 해요!' };
        g.hiders.delete(target.pid);
        g.found.add(target.pid);
        send('hide:found', { pid: target.pid, name: g.players.get(target.pid) });
        if (!g.hiders.size) { end('seeker', 'all-found'); return { ok: true, hit: true }; }
        tell();
        return { ok: true, hit: true };
      }
      const i = g.decoys.findIndex((d) => d.id === target?.decoy);
      if (i < 0) return { ok: false, error: '이미 사라진 소품이에요.' };
      if (!near(g.decoys[i])) return { ok: false, error: '조금 더 가까이 가야 해요!' };
      g.decoys.splice(i, 1);
      g.stunUntil = t + HIDE.STUN;
      tell();
      return { ok: true, hit: false };
    },
    /** 1초에 몇 번 불러도 된다. 시간이 되면 다음 단계로 넘긴다 */
    tick(t = now()) {
      if (!g || t < g.endsAt) {
        if (g?.phase === 'seek' && t >= g.hintAt) { g.hintAt = t + HIDE.HINT; send('hide:hint', [...g.hiders.keys()]); }
        return;
      }
      if (g.phase === 'gather') return startHiding();
      if (g.phase === 'hiding') return startSeek();
      end('hiders', 'time');
    },
    inArea,
  };
}
