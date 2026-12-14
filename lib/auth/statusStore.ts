// 상단 바가 이미 물어본 로그인 상태를 다른 화면도 같이 쓴다(같은 질문을 두 번 보내지 않게).
export interface AccountStatus { enabled: boolean; signedIn: boolean; admin: boolean; /** 캐릭터·마을을 쓸 수 있는가 */ game?: boolean; /** 강사 인증(강사·관리자 역할) */ teacher?: boolean; nickname?: string | null }

let now: AccountStatus | null = null;
const listeners = new Set<() => void>();
export const accountStatus = {
  subscribe(f: () => void) { listeners.add(f); return () => { listeners.delete(f); }; },
  read: () => now,
  server: (): AccountStatus | null => null,
  write(v: AccountStatus | null) { if (v === now) return; now = v; listeners.forEach((f) => f()); },
  /** 상단 바가 물어본 답을 기다린다. 늦으면 모르는 것으로 본다 */
  wait(ms: number): Promise<AccountStatus | null> {
    if (now) return Promise.resolve(now);
    return new Promise((done) => {
      const end = () => { clearTimeout(timer); listeners.delete(check); done(now); };
      const check = () => { if (now) end(); };
      const timer = setTimeout(end, ms);
      listeners.add(check);
    });
  },
};
