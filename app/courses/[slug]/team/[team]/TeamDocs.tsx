'use client';
// 팀 글 한 칸씩 보고 고치기 (CLS-21). 고치는 동안 다른 팀원에게 이름이 보이고, 그 사이 누가 먼저 저장했으면 덮어쓰지 않고 알려 준다.
import { useRouter } from 'next/navigation';
import { useActionState, useEffect, useRef, useState, useTransition } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { DOC_MAX, type TeamDocState } from '@/lib/course/teamPages';
import { renameTeam, saveTeamDoc, touchTeamDoc } from '../actions';

const main = 'rounded-full bg-ink px-5 py-2 text-sm font-semibold text-white hover:bg-mocha-deep disabled:opacity-50';
const sub = 'rounded-full border border-line-strong px-4 py-2 text-sm font-medium text-ink hover:border-mocha hover:text-mocha disabled:opacity-50';
const when = new Intl.DateTimeFormat('ko-KR', { timeZone: 'Asia/Seoul', month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });

const View = ({ body }: { body: string }) => <div className="guide-markdown overflow-x-auto break-words text-[15px] leading-relaxed text-ink"><ReactMarkdown remarkPlugins={[remarkGfm]}>{body}</ReactMarkdown></div>;

/** 팀원이 저장한 글이 새로고침 없이 보이게 20초마다 다시 읽는다. 고치는 중인 글은 이 화면에 남아 있어 바뀌지 않는다 */
export function LiveRefresh() {
  const router = useRouter();
  useEffect(() => {
    const t = setInterval(() => { if (document.visibilityState === 'visible') router.refresh(); }, 20_000);
    return () => clearInterval(t);
  }, [router]);
  return null;
}

export function CopyCode({ code }: { code: string }) {
  const [copied, setCopied] = useState(false);
  return <button type="button" onClick={() => void navigator.clipboard.writeText(code).then(() => setCopied(true), () => setCopied(false))} className="rounded-full border border-dashed border-mocha bg-paper px-3 py-1 text-ink hover:text-mocha">참여 코드 <b className="tracking-widest">{code}</b> {copied ? '복사했어요' : '복사'}</button>;
}

export function TeamName({ team, name, canEdit }: { team: string; name: string; canEdit: boolean }) {
  const [open, setOpen] = useState(false);
  const [state, action, pending] = useActionState(async (prev: { message?: string }, form: FormData) => {
    const r = await renameTeam(prev, form);
    if (r.saved) setOpen(false);
    return r;
  }, {} as { message?: string });
  if (!open) return <h1 className="mt-1 flex flex-wrap items-center gap-3 text-2xl font-bold text-ink sm:text-3xl">{name}{canEdit && <button type="button" onClick={() => setOpen(true)} className="text-sm font-normal text-mute hover:text-mocha">이름 바꾸기</button>}</h1>;
  return (
    <form action={action} className="mt-2 flex flex-wrap items-center gap-2">
      <input type="hidden" name="team" value={team} />
      <input name="name" aria-label="팀 이름" defaultValue={name} required maxLength={40} autoFocus className="min-w-0 flex-1 basis-60 rounded-xl border border-line-strong bg-paper px-3.5 py-2 text-lg font-bold text-ink outline-none focus:border-mocha" />
      <button disabled={pending} className={main}>{pending ? '저장 중…' : '저장'}</button>
      <button type="button" onClick={() => setOpen(false)} className={sub}>취소</button>
      {state.message && <p role="alert" className="w-full text-sm text-mocha-deep">{state.message}</p>}
    </form>
  );
}

interface CardProps { team: string; docKey: string; title: string; art?: string; what?: string; optional?: boolean; doc: TeamDocState | null; template: string; canEdit: boolean; startOpen?: boolean; startEdit?: boolean }

export function TeamDocCard({ team, docKey, title, art, what, optional, doc, template, canEdit, startOpen = false, startEdit = false }: CardProps) {
  const written = !!doc && doc.version > 0;
  const [open, setOpen] = useState(startOpen || startEdit);
  const [edit, setEdit] = useState<{ body: string; version: number } | null>(startEdit && canEdit ? { body: written ? doc.body : template, version: doc?.version ?? 0 } : null);
  const [preview, setPreview] = useState(false);
  const [note, setNote] = useState('');
  const [other, setOther] = useState<{ body: string; version: number; by: string } | null>(null);
  const [saving, start] = useTransition();
  const editing = edit !== null, dirty = useRef(false);

  // 고치는 동안 30초마다 「고치는 중」을 알린다
  useEffect(() => {
    if (!editing) return;
    void touchTeamDoc(team, docKey, true);
    const t = setInterval(() => void touchTeamDoc(team, docKey, true), 30_000);
    const warn = (e: BeforeUnloadEvent) => { if (dirty.current) e.preventDefault(); };
    window.addEventListener('beforeunload', warn);
    return () => { clearInterval(t); window.removeEventListener('beforeunload', warn); };
  }, [editing, team, docKey]);

  const begin = () => { dirty.current = false; setNote(''); setOther(null); setPreview(false); setOpen(true); setEdit({ body: written ? doc.body : template, version: doc?.version ?? 0 }); };
  const close = () => {
    if (dirty.current && !confirm('저장하지 않은 글이 있어요. 그만둘까요?')) return;
    dirty.current = false; setEdit(null); setOther(null); void touchTeamDoc(team, docKey, false);
  };
  const save = (version: number) => start(async () => {
    if (!edit) return;
    const r = await saveTeamDoc(team, docKey, edit.body, version).catch(() => ({ ok: false as const, message: '저장하지 못했어요. 쓴 글은 그대로 있으니 인터넷 연결을 보고 다시 눌러 주세요.' }));
    if (r.ok) { dirty.current = false; setEdit(null); setOther(null); setNote('저장했어요.'); return; }
    if ('conflict' in r) { setOther(r.conflict); setNote(''); return; }
    setNote(r.message);
  });

  return (
    <article className="overflow-hidden rounded-2xl border border-line-strong bg-paper">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 px-4 py-3">
        <button type="button" aria-expanded={open} onClick={() => !editing && setOpen((v) => !v)} className="flex min-w-0 flex-1 basis-28 items-center gap-2 text-left">
          <span aria-hidden className={`text-mute transition-transform ${open ? 'rotate-90' : ''}`}>›</span>
          {art && <img src={art} alt="" width={160} height={160} className="h-9 w-9 object-contain" />}
          <span className="font-semibold text-ink">{title}</span>
          {optional && <span className="text-xs text-mute">선택</span>}
        </button>
        {doc?.editing && !editing && <span className="rounded-full bg-mocha-tint px-2.5 py-0.5 text-xs font-semibold text-mocha-deep">✍️ {doc.editing} 고치는 중</span>}
        <span className="text-xs text-mute">{written ? `${doc.by}, ${doc.at ? when.format(new Date(doc.at)) : ''}` : '아직 안 썼어요'}</span>
        {canEdit && !editing && <button type="button" onClick={begin} className="rounded-full border border-line-strong px-3 py-1 text-sm text-ink hover:border-mocha hover:text-mocha">{written ? '고치기' : '쓰기'}</button>}
      </div>
      {open && (
        <div className="border-t border-line px-4 py-4">
          {what && <p className="mb-3 break-keep text-sm text-ink-soft">{what}</p>}
          {edit ? (
            <>
              {doc?.editing && <p role="status" className="mb-3 rounded-xl bg-mocha-tint px-4 py-2.5 text-sm text-ink">{doc.editing}님도 이 칸을 고치고 있어요. 먼저 저장한 글이 남고, 나중에 저장하는 사람에게 알려 줘요.</p>}
              {other && (
                <div role="alert" className="mb-4 rounded-xl border-2 border-mocha px-4 py-3">
                  <p className="text-sm font-semibold text-ink">{other.by}님이 먼저 저장했어요. 아래 글을 보고 내 글에 합친 뒤 저장해 주세요.</p>
                  <pre className="mt-2 max-h-60 overflow-auto whitespace-pre-wrap rounded-lg bg-cream px-3 py-2 text-[13px] text-ink">{other.body}</pre>
                  <div className="mt-3 flex flex-wrap gap-2">
                    <button type="button" disabled={saving} onClick={() => save(other.version)} className={main}>합쳤어요, 내 글로 저장</button>
                    <button type="button" onClick={() => { dirty.current = false; setEdit({ body: other.body, version: other.version }); setOther(null); }} className={sub}>내 글을 버리고 이 글에서 이어 쓰기</button>
                  </div>
                </div>
              )}
              {preview ? <div className="min-h-60 rounded-xl border border-line px-4 py-3"><View body={edit.body} /></div> : (
                <textarea aria-label={`${title} 글`} value={edit.body} maxLength={DOC_MAX} rows={Math.min(28, Math.max(10, edit.body.split('\n').length + 2))}
                  onChange={(e) => { dirty.current = true; setEdit({ ...edit, body: e.target.value }); }}
                  className="w-full rounded-xl border border-line-strong bg-paper px-3.5 py-3 font-mono text-[14px] leading-relaxed text-ink outline-none focus:border-mocha" />
              )}
              <div className="mt-3 flex flex-wrap items-center gap-2">
                <button type="button" disabled={saving || !!other} onClick={() => save(edit.version)} className={main}>{saving ? '저장 중…' : '저장'}</button>
                <button type="button" onClick={() => setPreview((v) => !v)} className={sub}>{preview ? '이어서 쓰기' : '미리 보기'}</button>
                <button type="button" onClick={close} className={sub}>그만두기</button>
                <span className="text-xs text-mute">마크다운으로 써요. # 제목, - 목록, **굵게**, | 표 |</span>
              </div>
            </>
          ) : written ? <View body={doc.body} /> : <><p className="mb-3 text-sm text-mute">들어 있는 틀이에요. 「쓰기」를 누르면 이 틀에서 시작해요.</p><div className="opacity-60"><View body={template} /></div></>}
          {note && <p role="status" className="mt-3 text-sm text-mocha-deep">{note}</p>}
        </div>
      )}
    </article>
  );
}

const WEEKDAY = ['일', '월', '화', '수', '목', '금', '토'];
const dayTitle = (d: string) => `${Number(d.slice(5, 7))}월 ${Number(d.slice(8))}일 (${WEEKDAY[new Date(`${d}T00:00:00Z`).getUTCDay()]})`;

export function DailyReports({ team, canEdit, today, days, template }: { team: string; canEdit: boolean; today: string; days: { day: string; doc: TeamDocState }[]; template: string }) {
  const [pick, setPick] = useState(today);
  const [added, setAdded] = useState<string[]>([]);
  const extra = added.filter((d) => !days.some((x) => x.day === d));
  const all = [...extra.map((day) => ({ day, doc: null as TeamDocState | null })), ...days].sort((a, b) => b.day.localeCompare(a.day));
  const has = all.some((x) => x.day === pick);
  return (
    <div className="mt-4 grid gap-2">
      {canEdit && (
        <div className="mb-2 flex flex-wrap items-center gap-2">
          <input type="date" aria-label="보고서 날짜" value={pick} onChange={(e) => setPick(e.target.value)} className="rounded-xl border border-line-strong bg-paper px-3 py-2 text-sm text-ink outline-none focus:border-mocha" />
          <button type="button" disabled={!pick || has} onClick={() => setAdded((v) => [...v, pick])} className={main}>{has ? '이 날 보고서가 있어요' : pick === today ? '오늘 보고서 쓰기' : '이 날 보고서 쓰기'}</button>
        </div>
      )}
      {all.length === 0 && <div className="flex items-center gap-4 rounded-2xl border border-dashed border-line-strong bg-paper px-5 py-4"><img src="/ui/team/empty.webp" alt="" width={160} height={160} className="h-16 w-16 object-contain" /><p className="text-sm text-ink-soft">아직 쓴 보고서가 없어요. 오늘 한 일부터 적어 볼까요?</p></div>}
      {all.map(({ day, doc }) => <TeamDocCard key={day} team={team} canEdit={canEdit} docKey={`daily:${day}`} title={dayTitle(day)} doc={doc} template={template} startEdit={added.includes(day)} />)}
    </div>
  );
}
