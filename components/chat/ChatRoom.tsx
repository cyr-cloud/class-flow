"use client";
import { createContext, useCallback, useContext, useEffect, useRef, useState, useSyncExternalStore, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { io, type Socket } from 'socket.io-client';
import { accountStatus } from '@/lib/auth/statusStore';
import { liveClient, emptyLive, responderId, sendLive } from '@/lib/live/client';
import styles from './ChatMessage.module.css';
import { chatChoice } from '@/lib/lecture/chatQuiz';
import { ONBOARDING_CLOSED } from '../lecture/OnboardingModal';

const EMOJIS = ['👍', '✅', '❤️', '👏', '😂', '🙋'];
type Reaction = { actor: string; name: string; emoji: string };
type Message = { id: string; actor: string; name: string; role: string; text: string; createdAt: string; reactions: Reaction[] };
type Snapshot = { revision: number; messages: Message[]; pinned: Message | null; hasMore: boolean; people?: { id: string; name: string }[] };
type Ack = { ok: boolean; error?: string; data?: Snapshot };
type Command = { type: string; [key: string]: string | boolean };
type ChatContext = {
  enabled: boolean; open: boolean; setOpen: (v: boolean) => void; fullscreen: boolean; setFullscreen: (v: boolean) => void;
  unread: number; status: string; error: string; name: string; id: string; teacher: boolean;
  data: Snapshot; send: (c: Command) => Promise<void>; history: () => Promise<void>; rename: () => void;
  draft: string; setDraft: (v: string) => void; sendDraft: () => Promise<void>; busy: boolean;
};
const Context = createContext<ChatContext | null>(null);
export const useChat = () => useContext(Context);
const EMPTY: Snapshot = { revision: -1, messages: [], pinned: null, hasMore: false };
const serverLive = () => emptyLive;
const noSubscribe = () => () => {};

// 오른쪽 카드 열(--rail-w)이 본문 옆에 자리를 잡는 너비 — globals.css의 .page-rail(80rem)과 같다.
// 이 너비부터는 채팅을 그 열 안의 카드로 연다(CLS-82). 그보다 좁으면 본문을 밀지 않고 위에 덮는다
const RAIL_QUERY = '(min-width: 80rem)';
const railSubscribe = (fn: () => void) => { const m = window.matchMedia(RAIL_QUERY); m.addEventListener('change', fn); return () => m.removeEventListener('change', fn); };
const railSnapshot = () => window.matchMedia(RAIL_QUERY).matches;
const railServer = () => false;
/** 오른쪽 카드 열에 채팅을 넣을 수 있는 너비인가 */
export const useRailChat = () => useSyncExternalStore(railSubscribe, railSnapshot, railServer);

export default function ChatRoom({ children, sessionId, role, enabled }: { children: ReactNode; sessionId: string; role: 'teacher' | 'student'; enabled: boolean }) {
  const client = liveClient(sessionId);
  const live = useSyncExternalStore(enabled ? client.subscribe : noSubscribe, client.snapshot, serverLive);
  const roomReady = live.revision >= 0;
  const account = useSyncExternalStore(accountStatus.subscribe, accountStatus.read, accountStatus.server);
  const [open, setOpen] = useState(false), [fullscreen, setFullscreen] = useState(false);
  const inRail = useRailChat();
  const [name, setName] = useState(''), [id, setId] = useState(''), [status, setStatus] = useState('연결 준비 중');
  const [error, setError] = useState(''), [data, setData] = useState<Snapshot>(EMPTY), [unread, setUnread] = useState(0);
  const [nameDraft, setNameDraft] = useState(''), [joining, setJoining] = useState(false);
  const [draft, setDraft] = useState(''), [busy, setBusy] = useState(false);
  const sending = useRef(false);
  const pending = useRef<{ clientId: string; text: string } | null>(null);
  const said = useRef(new Map<string, string[]>());
  const dialog = useRef<HTMLDialogElement>(null), socket = useRef<Socket | null>(null);
  const revision = useRef(-1), latest = useRef(''), opened = useRef(false), generation = useRef(0);
  const key = `classflow:chat-name:${role}:${sessionId}`;
  const join = useCallback(async (displayName: string) => {
    const attempt = ++generation.current;
    setJoining(true); setError('');
    try {
      const response = await fetch('/api/chat/join', { method: 'POST', headers: { 'Content-Type': 'application/json', 'x-teacher-token': role === 'teacher' ? localStorage.getItem(`classflow:teacher:${sessionId}`) || '' : '' }, body: JSON.stringify({ sessionId, name: displayName, role }) });
      const body = await response.json();
      if (!response.ok) throw Error(body.error);
      if (attempt !== generation.current) return;
      socket.current?.disconnect();
      setName(body.actor.name); setId(body.actor.id); localStorage.setItem(key, body.actor.name);
      // 퀴즈 응답·결과물(탭 식별자)과 이름을 이어 둔다 — 강사의 학생별 집계용
      if (role === 'student') sendLive(sessionId, { action: 'identify', responderId: responderId(), name: body.actor.name });
      dialog.current?.close();
      const connection = io(body.url, { auth: { ticket: body.ticket }, transports: ['websocket'], reconnectionDelayMax: 5000 });
      socket.current = connection;
      connection.on('connect', () => { setStatus('실시간 연결됨'); setError(''); });
      connection.on('disconnect', () => setStatus('연결 끊김, 다시 입장해 주세요'));
      connection.on('connect_error', () => setStatus('연결 실패, 다시 입장해 주세요'));
      connection.on('chat-error', (message: string) => setError(message));
      connection.on('snapshot', (next: Snapshot) => {
        if (next.revision < revision.current) return;
        revision.current = next.revision;
        const newest = next.messages.at(-1)?.id || '';
        if (latest.current && !opened.current) setUnread(n => n + next.messages.filter(m => BigInt(m.id) > BigInt(latest.current)).length);
        latest.current = newest;
        setData(current => ({ ...next, messages: [...current.messages.filter(m => next.messages.length > 0 && BigInt(m.id) < BigInt(next.messages[0].id)), ...next.messages], hasMore: current.messages.length > 100 ? current.hasMore : next.hasMore }));
      });
    } catch (e) { setError(e instanceof Error ? e.message : '채팅 입장에 실패했어요.'); setStatus('연결 실패, 다시 입장해 주세요'); }
    finally { if (attempt === generation.current) setJoining(false); }
  }, [key, role, sessionId]);
  useEffect(() => {
    if (!enabled || !roomReady) return;
    let active = true;
    void (role === 'teacher' ? Promise.resolve(null) : accountStatus.wait(2500)).then((account) => {
      if (!active) return;
      // 로그인했으면 프로필 닉네임으로 들어간다. 이 수업에서 이름을 따로 바꿨으면 그 이름
      const saved = role === 'teacher' ? '강사' : localStorage.getItem(`${key}:own`) ?? ((account?.signedIn && account.nickname) || localStorage.getItem(key));
      if (saved) { void join(saved); return; }
      // 첫 방문이면 사용법 창이 먼저 떠 있다 — 두 창이 겹치지 않게 닫힌 뒤에 이름을 묻는다
      const ask = () => { if (active && !dialog.current?.open) dialog.current?.showModal(); };
      if (document.documentElement.dataset.onboarding === 'open') window.addEventListener(ONBOARDING_CLOSED, ask, { once: true });
      else ask();
    });
    const invalidate = () => { generation.current++; socket.current?.disconnect(); };
    return () => { active = false; invalidate(); };
  }, [enabled, roomReady, key, role, join]);
  useEffect(() => {
    if (!enabled) return;
    const refresh = () => { if (document.visibilityState === 'visible' && socket.current?.connected) socket.current.emit('sync'); };
    document.addEventListener('visibilitychange', refresh);
    const timer = setInterval(refresh, 30000);
    return () => { clearInterval(timer); document.removeEventListener('visibilitychange', refresh); };
  }, [enabled]);
  const toggle = (value: boolean) => { opened.current = value; setOpen(value); if (value) setUnread(0); };
  const send = async (command: Command) => {
    if (!socket.current?.connected) throw Error('채팅 연결을 확인해 주세요.');
    const ack: Ack = await socket.current.timeout(10000).emitWithAck('command', command);
    if (!ack.ok) throw Error(ack.error || '저장하지 못했어요.');
  };
  const sendDraft = async () => {
    if (sending.current || !draft.trim()) return;
    sending.current = true; setBusy(true);
    const text = draft.trim();
    if (!pending.current || pending.current.text !== text) pending.current = { clientId: crypto.randomUUID(), text };
    try {
      await send({ type: 'message', ...pending.current });
      setDraft(current => current.trim() === text ? '' : current);
      pending.current = null;
      // CLS-128: 채팅으로 답하는 퀴즈 장이면 적은 글을 퀴즈 응답으로도 넣는다. 정답 공개 뒤에는 서버가 받지 않는다
      if (role === 'student') {
        const now = client.snapshot();
        const item = now.deck?.slides.find(s => s.slideNo === now.session.currentSlide)?.items.find(i => chatChoice(i, text) !== null);
        // 하나씩 나눠 적은 답도 이어서 읽는다
        const before = item ? said.current.get(item.id) ?? [] : [];
        const choiceIndex = chatChoice(item, text, before);
        if (item && !now.session.revealAnswer) said.current.set(item.id, [...before, text].slice(-20));
        if (item && choiceIndex !== null && !now.session.revealAnswer) void client.send({ action: 'respond', itemId: item.id, choiceIndex, responderId: responderId() }).catch(() => {});
      }
    } finally { sending.current = false; setBusy(false); }
  };
  const history = async () => {
    if (!socket.current?.connected || !data.messages.length) return;
    const ack: Ack = await socket.current.timeout(10000).emitWithAck('history', data.messages[0].id);
    if (!ack.ok || !ack.data) throw Error(ack.error || '이전 대화를 읽지 못했어요.');
    const older = ack.data;
    setData(current => ({ ...current, hasMore: older.hasMore, messages: [...older.messages.filter(m => !current.messages.some(c => c.id === m.id)), ...current.messages] }));
  };
  const rename = () => { setNameDraft(name); dialog.current?.showModal(); };
  const context = { enabled, open, setOpen: toggle, fullscreen, setFullscreen, unread, status, error, name, id, teacher: role === 'teacher', data, send, history, rename, draft, setDraft, sendDraft, busy };
  return <Context.Provider value={context}>
    {/* 채팅을 열어도 본문 폭은 그대로다(CLS-82, 학생 QA 「채팅을 펼쳤을 때랑 안 펼쳤을 때 너비가 달라진다」).
        넓은 화면은 오른쪽 카드 열 안(ChatRailCard), 좁은 화면은 본문 위에 덮는 패널 */}
    {children}
    {enabled && open && !fullscreen && !inRail && <div className="fixed bottom-0 right-0 z-40 h-[65dvh] w-full lg:top-24 lg:h-auto lg:w-96"><ChatPanel /></div>}
    {enabled && <dialog ref={dialog} aria-label="채팅 참여 이름" className="m-auto w-[min(92vw,420px)] rounded-2xl bg-paper p-6 shadow-xl backdrop:bg-black/50">
      <form onSubmit={e => {
        e.preventDefault();
        if (role === 'teacher') { void join('강사'); return; }
        // 프로필 닉네임과 다른 이름을 적었을 때만 이 수업의 이름으로 기억한다
        const mine = account?.signedIn ? account.nickname : null;
        if (mine && nameDraft.trim() !== mine) localStorage.setItem(`${key}:own`, nameDraft.trim()); else localStorage.removeItem(`${key}:own`);
        void join(nameDraft);
      }}>
        <h2 className="text-xl font-bold">수업에서 사용할 이름</h2>
        <p className="my-3 text-sm text-ink-soft">채팅과 이모지 반응에 표시되고, 강사가 참여 랭킹을 켜 두면 랭킹에도 이름이 올라 같은 수업 사람들에게 보여요. 실명 대신 별명을 써도 돼요. 같은 브라우저에서는 기억합니다.{role === 'student' && account?.signedIn && account.nickname ? ` 여기서 바꾸면 프로필 닉네임(${account.nickname})은 그대로이고 이 수업에서만 달라져요.` : ''}</p>
        {role === 'student' && <input aria-label="이름 또는 닉네임" autoFocus required maxLength={30} value={nameDraft} onChange={e => setNameDraft(e.target.value)} className="w-full rounded-lg border border-line p-3" placeholder="이름 또는 닉네임" />}
        {error && <p role="alert" className="mt-2 text-sm text-rosetan-deep">{error}</p>}
        <div className="mt-4 flex gap-2"><button disabled={joining} className="min-h-12 flex-1 rounded-full bg-ink px-6 py-3 text-white">{joining ? '연결 중…' : '채팅 입장'}</button><button type="button" onClick={() => dialog.current?.close()} className="px-3">나중에</button></div>
      </form>
    </dialog>}
  </Context.Provider>;
}

export function ChatToggle() {
  const chat = useChat();
  if (!chat?.enabled) return null;
  return <button type="button" aria-expanded={chat.open} onClick={() => chat.setOpen(!chat.open)} className={`rounded-full border px-4 py-2 text-sm font-medium transition-colors ${chat.open ? 'border-mocha bg-mocha text-white' : 'border-line-strong text-ink-soft hover:border-mocha hover:text-mocha'}`}>채팅{chat.unread > 0 ? <span className="ml-1.5 inline-block min-w-5 rounded-full bg-mocha px-1.5 text-xs font-bold text-white">{chat.unread}</span> : ''}</button>;
}

/** 오른쪽 카드 열(StudentView·TeacherView)에 끼우는 채팅 카드. 열려 있고 열이 본문 옆에 있을 때만 그린다 */
export function ChatRailCard({ className = '' }: { className?: string }) {
  const chat = useChat();
  const inRail = useRailChat();
  if (!chat?.enabled || !chat.open || chat.fullscreen || !inRail) return null;
  return <div className={`pointer-events-auto flex min-h-0 w-full flex-1 flex-col overflow-hidden rounded-2xl border border-line-strong shadow-md ${className}`}><ChatPanel card /></div>;
}

/** 지금 채팅이 오른쪽 카드 열을 쓰고 있는가 — 그동안 랭킹·목차 카드는 잠시 빠진다 */
export function useChatInRail() {
  const chat = useChat();
  const inRail = useRailChat();
  return !!chat?.enabled && chat.open && !chat.fullscreen && inRail;
}

export function ChatPanel({ card = false }: { card?: boolean }) {
  const chat = useChat();
  const [error, setError] = useState('');
  const bottom = useRef<HTMLDivElement>(null), nearBottom = useRef(true);
  const lastId = chat?.data.messages.at(-1)?.id;
  useEffect(() => { if (nearBottom.current) bottom.current?.scrollIntoView({ block: 'nearest' }); }, [lastId]);
  if (!chat) return null;
  const { draft, setDraft, busy } = chat;
  const run = async (cmd: Command) => { try { setError(''); await chat.send(cmd); } catch (e) { setError(e instanceof Error ? e.message : '전송 실패, 다시 시도해 주세요.'); } };
  const render = (m: Message, pinned = false, grouped = false) => <ChatMessage key={m.id} message={m} grouped={grouped} pinned={pinned} teacher={chat.teacher} actorId={chat.id} run={run} />;
  const pinned = chat.data.pinned;
  const waiting = chat.data.people?.filter(p => !pinned?.reactions.some(r => r.actor === p.id)) || [];
  return <aside aria-label="실시간 수업 채팅" className={`flex h-full min-h-0 flex-col bg-cream text-ink ${card ? '' : 'border-l border-line-strong shadow-xl'}`}>
    <header className="flex shrink-0 items-center justify-between gap-2 border-b border-line bg-gardenia p-4 text-ink">
      <div><h2 className="font-bold">수업 채팅</h2><p className="text-xs text-ink-soft" role="status">{chat.status}</p></div>
      <div className="flex items-center gap-1">
        <details className="relative"><summary aria-label="채팅 설정" className="flex min-h-11 min-w-11 list-none items-center justify-center rounded-full text-xl [&::-webkit-details-marker]:hidden">⋯</summary>
          <div className="absolute right-0 top-full z-20 mt-2 w-56 rounded-xl border border-line bg-paper p-2 shadow-lg">
            <p className="break-words px-3 py-2 text-xs text-ink-soft">{chat.name || '아직 입장하지 않았어요'}</p>
            <button type="button" onClick={e => { e.currentTarget.closest('details')?.removeAttribute('open'); chat.rename(); }} className="w-full rounded-lg px-3 py-3 text-left text-sm">{chat.name ? '이름 변경 / 다시 입장' : '이름 입력하고 입장'}</button>
          </div>
        </details>
        <button type="button" aria-label="채팅 닫기" title="채팅 닫기" onClick={() => chat.setOpen(false)} className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-ink-soft hover:bg-mocha-tint hover:text-ink">
          <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"><path d="m6 6 12 12M18 6 6 18" /></svg>
        </button>
      </div>
    </header>
    {pinned && <div className="max-h-[35%] shrink-0 overflow-auto border-b border-tendril/40 bg-tendril-tint p-3"><p className="mb-2 text-xs font-bold">📌 진행 확인</p>{render(pinned, true)}{chat.teacher && <details className="mt-2 text-xs"><summary className="cursor-pointer">아직 반응하지 않은 참여자 {waiting.length}명</summary><p className="mt-2">{waiting.map(p => p.name).join(', ') || '모두 반응했어요.'}</p><p className="mt-1 text-mute">이 채팅에 입장한 학생 기준입니다. 미반응이 미완료를 의미하지는 않아요.</p></details>}</div>}
    <div className="min-h-0 flex-1 overflow-auto px-4 pb-3 pt-5" onScroll={e => { const el = e.currentTarget; nearBottom.current = el.scrollHeight - el.scrollTop - el.clientHeight < 100; }}>
      {chat.data.hasMore && <button className="w-full text-sm underline" onClick={() => void chat.history().catch(() => setError('이전 대화를 읽지 못했어요.'))}>이전 대화 더 보기</button>}
      {chat.data.messages.map((m, index) => {
        const previous = chat.data.messages[index - 1];
        const gap = previous ? Date.parse(m.createdAt) - Date.parse(previous.createdAt) : Infinity;
        const grouped = !!previous && previous.actor === m.actor && previous.name === m.name && previous.role === m.role && gap >= 0 && gap < 5 * 60_000 && new Date(previous.createdAt).toDateString() === new Date(m.createdAt).toDateString();
        return render(m, m.id === pinned?.id, grouped);
      })}<div ref={bottom} />
    </div>
    {(error || chat.error) && <p role="alert" className="px-3 text-sm text-rosetan-deep">{error || chat.error}</p>}
    <form className="shrink-0 border-t border-mocha/30 bg-paper p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]" onSubmit={async e => {
      e.preventDefault(); if (busy || !draft.trim()) return;
      setError('');
      try { await chat.sendDraft(); nearBottom.current = true; }
      catch { setError('전송을 확인하지 못했어요. 다시 보내도 같은 메시지는 중복 저장되지 않습니다.'); }
    }}>
      <div className="flex gap-2"><textarea aria-label="채팅 메시지" value={draft} onChange={e => setDraft(e.target.value)} onKeyDown={e => {
        // 엔터로 보내고 Shift+엔터로 줄을 바꾼다. 한글을 조합하는 중의 엔터는 보내지 않는다
        if (e.key !== 'Enter' || e.shiftKey || e.nativeEvent.isComposing) return;
        e.preventDefault();
        e.currentTarget.form?.requestSubmit();
      }} maxLength={2000} rows={2} placeholder="메시지를 입력하세요 (Shift+Enter 줄바꿈)" className="min-w-0 flex-1 resize-none rounded-lg border border-mocha/40 bg-paper p-2 text-base sm:text-sm" /><button disabled={busy || !draft.trim()} className="rounded-lg bg-mocha-deep px-3 text-sm text-white disabled:opacity-40">보내기</button></div>
    </form>
  </aside>;
}

/** 복사. 수업을 http(내부망 주소)로 열면 clipboard API가 막혀 있어서 예전 방식으로 한 번 더 시도한다 */
async function copyText(text: string) {
  try { await navigator.clipboard.writeText(text); return true; } catch { /* 아래로 */ }
  const area = document.createElement('textarea');
  area.value = text; area.setAttribute('readonly', ''); area.style.position = 'fixed'; area.style.opacity = '0';
  document.body.appendChild(area); area.select();
  try { return document.execCommand('copy'); } finally { area.remove(); }
}

/** 복사 아이콘. 누르면 잠깐 체크 표시로 바뀐다 */
function CopyButton({ text, className = '' }: { text: string; className?: string }) {
  const [done, setDone] = useState(false);
  return <button type="button" title={done ? '복사됨' : '복사'} aria-label={done ? '복사됨' : '복사하기'} onClick={async () => { if (await copyText(text)) { setDone(true); setTimeout(() => setDone(false), 1500); } }}
    className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-md transition-colors ${done ? 'text-tendril' : 'text-mute hover:bg-gardenia hover:text-mocha'} ${className}`}>
    {done
      ? <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12.5l4.5 4.5L19 7" /></svg>
      : <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><rect x="9" y="9" width="11" height="11" rx="2" /><path d="M5 15V5a2 2 0 0 1 2-2h10" /></svg>}
  </button>;
}

const CODE_BLOCK = /```[^\n`]*\n?([\s\S]*?)```/g;

/** ``` 로 감싼 부분은 코드 블록으로 — 명령어를 한 번에 복사할 수 있게 */
function MessageText({ text }: { text: string }) {
  const parts = text.split(CODE_BLOCK);
  if (parts.length === 1) return <p className="mb-1 mt-1 whitespace-pre-wrap break-words text-sm leading-relaxed text-ink">{text}</p>;
  return <div className="mb-1 mt-1 space-y-1">{parts.map((part, i) => {
    if (i % 2 === 0) return part.trim() ? <p key={i} className="whitespace-pre-wrap break-words text-sm leading-relaxed text-ink">{part.replace(/^\n+|\n+$/g, '')}</p> : null;
    const code = part.replace(/\n$/, '');
    return <div key={i} className="relative rounded-lg border border-line bg-cream">
      <pre className="overflow-x-auto p-2 pr-10 font-mono text-[13px] leading-relaxed text-ink"><code>{code}</code></pre>
      <CopyButton text={code} className="absolute right-1 top-1" />
    </div>;
  })}</div>;
}

/** 이모지 고르기: 채팅 위에 겹쳐 뜬다 — 메시지를 밀어내지 않는다 (CLS-133, 2026-12-30 사용자 「채팅은 그대로 있고 + 버튼을 눌렀을때만」) */
function EmojiPicker({ anchor, picked, onPick, onClose }: { anchor: HTMLButtonElement; picked: (emoji: string) => boolean; onPick: (emoji: string) => void; onClose: () => void }) {
  const box = useRef<HTMLDivElement>(null);
  const close = useRef(onClose);
  useEffect(() => { close.current = onClose; });
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    // 버튼 바로 위, 자리가 없으면 바로 아래. 화면 밖으로 나가지 않게 한다
    const place = () => {
      const a = anchor.getBoundingClientRect(), w = el.offsetWidth, h = el.offsetHeight;
      if (a.bottom < 0 || a.top > window.innerHeight) { close.current(); return; }
      el.style.left = `${Math.max(8, Math.min(a.right - w, window.innerWidth - w - 8))}px`;
      el.style.top = `${a.top - h - 6 >= 8 ? a.top - h - 6 : a.bottom + 6}px`;
    };
    place();
    el.style.visibility = 'visible';
    el.querySelector('button')?.focus({ preventScroll: true });
    const away = (e: Event) => { const t = e.target as Node; if (!el.contains(t) && !anchor.contains(t)) close.current(); };
    const key = (e: KeyboardEvent) => { if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); close.current(); anchor.focus({ preventScroll: true }); } };
    document.addEventListener('pointerdown', away, true);
    // 새 채팅이 올라와 목록이 움직여도 닫지 않고 버튼을 따라간다
    window.addEventListener('scroll', place, true);
    window.addEventListener('resize', place);
    window.addEventListener('keydown', key, true);
    return () => {
      document.removeEventListener('pointerdown', away, true);
      window.removeEventListener('scroll', place, true);
      window.removeEventListener('resize', place);
      window.removeEventListener('keydown', key, true);
    };
  }, [anchor]);
  return createPortal(
    <div ref={box} role="group" aria-label="이모지 반응 고르기" style={{ position: 'fixed', left: 0, top: 0, visibility: 'hidden', zIndex: 2147483000 }} className="flex rounded-full border border-line bg-paper p-1 shadow-lg">
      {EMOJIS.map(emoji => <button type="button" key={emoji} title={`${emoji} 반응`} aria-label={`${emoji} 반응 추가 또는 취소`} aria-pressed={picked(emoji)} onClick={() => onPick(emoji)} className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-lg hover:bg-gardenia focus-visible:bg-gardenia ${picked(emoji) ? 'bg-cornflower-tint' : ''}`}>{emoji}</button>)}
    </div>,
    // 전체화면이면 그 안에 넣어야 보인다
    document.fullscreenElement ?? document.body,
  );
}

function ChatMessage({ message: m, grouped, pinned, teacher, actorId, run }: { message: Message; grouped: boolean; pinned: boolean; teacher: boolean; actorId: string; run: (cmd: Command) => Promise<void> }) {
  const [expanded, setExpanded] = useState(false);
  const plus = useRef<HTMLButtonElement>(null);
  const [anchor, setAnchor] = useState<HTMLButtonElement | null>(null);
  // 코드 블록이 있으면 블록마다 복사 아이콘이 붙으므로 메시지 전체 복사는 두지 않는다
  const copyable = m.role === 'teacher' && m.text.split(CODE_BLOCK).length === 1;
  const react = (emoji: string) => {
    const mine = m.reactions.some(r => r.emoji === emoji && r.actor === actorId);
    void run({ type: 'reaction', messageId: m.id, emoji, active: !mine });
    setExpanded(false);
  };
  return <article tabIndex={0} aria-label={`${m.role === 'teacher' ? '강사' : m.name}의 메시지`} title={new Date(m.createdAt).toLocaleString("ko-KR")} className={`${styles.message} px-1 pb-1 ${grouped ? "pt-0.5" : "mt-4 pt-2 first:mt-0"} outline-offset-2`}>
    <div className={grouped ? 'sr-only' : 'flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-ink-soft'}>
      <strong className="break-all text-sm text-ink">{m.name}</strong>
      {m.role === 'teacher' && <span className="rounded bg-mocha-tint px-1.5 py-0.5 text-[11px] font-medium text-mocha-deep">강사</span>}
      <time dateTime={m.createdAt} className="shrink-0">{new Date(m.createdAt).toLocaleTimeString('ko-KR', { hour: '2-digit', minute: '2-digit' })}</time>
    </div>
    {/* 오른쪽 끝 도구: 핀(강사 화면만, 고정돼 있으면 항상, 아니면 마우스를 올렸을 때), 복사(강사 메시지), 이모지 + (늘 보인다) */}
    <div className="flex items-start gap-1">
      <div className="min-w-0 flex-1"><MessageText text={m.text} /></div>
      <div className="mt-0.5 flex shrink-0 items-center">
        {teacher && <button type="button" title={pinned ? '고정 해제' : '진행 확인으로 고정'} aria-label={pinned ? '고정 해제' : '진행 확인으로 고정'} aria-pressed={pinned} onClick={() => { void run({ type: 'pin', messageId: m.id, active: !pinned }); setExpanded(false); }}
          className={`${styles.pin} ${pinned ? styles.pinned : ''} ${expanded ? styles.expanded : ''} h-7 w-7 shrink-0 items-center justify-center rounded-md transition-colors hover:bg-gardenia ${pinned ? 'text-mocha' : 'text-mute hover:text-mocha'}`}>
          <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill={pinned ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><path d="M8 3h8l-1 7 4 4v2H5v-2l4-4zM12 16v5" /></svg>
        </button>}
        {copyable && <CopyButton text={m.text} />}
        <button ref={plus} type="button" title="이모지 반응" aria-label="이모지 반응 추가" aria-haspopup="true" aria-expanded={expanded} onClick={() => { setAnchor(plus.current); setExpanded(!expanded); }}
          className={`${styles.plus} flex h-7 w-7 shrink-0 items-center justify-center rounded-full border text-base leading-none transition-colors hover:border-mocha hover:text-mocha ${expanded ? 'border-mocha text-mocha' : 'border-line text-mute'}`}>+</button>
      </div>
    </div>
    {m.reactions.length > 0 && <div className="mt-1 flex flex-wrap items-center gap-1">
      {EMOJIS.filter(emoji => m.reactions.some(r => r.emoji === emoji)).map(emoji => {
        const reactions = m.reactions.filter(r => r.emoji === emoji), mine = reactions.some(r => r.actor === actorId);
        return <button type="button" key={emoji} title={reactions.map(r => r.name).join(', ')} aria-label={`${emoji} 반응 ${reactions.length}명, ${reactions.map(r => r.name).join(', ')}. ${mine ? '내 반응 취소' : '반응 추가'}`} aria-pressed={mine} onClick={() => react(emoji)} className={`rounded-full border px-2 py-1 text-sm ${mine ? 'border-cornflower bg-cornflower-tint text-cornflower-deep' : 'border-line bg-paper'}`}>{emoji} {reactions.length}</button>;
      })}
    </div>}
    {expanded && anchor && <EmojiPicker anchor={anchor} picked={emoji => m.reactions.some(r => r.emoji === emoji && r.actor === actorId)} onPick={react} onClose={() => setExpanded(false)} />}
  </article>;
}
