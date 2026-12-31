'use client';
// 서비스 올리기와 고치기(GAL-18). 이미지는 결과물 올리기와 같은 부품을 쓴다
import { useRouter } from 'next/navigation';
import { useCallback, useState, useTransition } from 'react';
import { saveLaunch } from '@/app/launch/actions';
import ImagePicker, { type PickedImage } from '@/components/gallery/ImagePicker';
import { LAUNCH, LAUNCH_SIGNUP, launchPath, type LaunchDetail, type LaunchSignup } from '@/lib/launch/model';

const box = 'mt-1.5 w-full rounded-xl border border-line-strong bg-paper px-4 py-3 text-base text-ink placeholder:text-mute focus:border-mocha focus:outline-none';
const PROMISE = ['내가 만들었거나 함께 만든 서비스예요.', '함께 만든 사람 모두 여기에 올리는 데 동의했어요.', '회사나 기관의 비밀, 다른 사람의 개인정보, 허락받지 않은 그림이나 글이 들어 있지 않아요.'];

export default function LaunchForm({ old, images = [] }: { old?: LaunchDetail; images?: PickedImage[] }) {
  const router = useRouter();
  const [v, setV] = useState({ title: old?.title ?? '', tagline: old?.tagline ?? '', url: old?.url ?? '', problem: old?.problem ?? '', mission: old?.mission ?? '', q1: old?.questions[0] ?? '', q2: old?.questions[1] ?? '', credit: old?.credit ?? '' });
  const [signup, setSignup] = useState<LaunchSignup | ''>(old?.signup ?? ''), [pics, setPics] = useState<string[]>(() => images.map((i) => i.path));
  const [yes, setYes] = useState([false, false, false]), [bad, setBad] = useState<{ field?: string; message: string } | null>(null), [busy, start] = useTransition();
  const pick = useCallback((l: PickedImage[]) => setPics(l.map((i) => i.path)), []);
  const text = (k: keyof typeof v, label: string, max: number, hint: string, o: { area?: boolean; must?: boolean; example: string }) => (
    <label className="block font-semibold text-ink">{label}{o.must === false && <span className="ml-1.5 text-sm font-normal text-mute">안 써도 돼요</span>}
      <span className="block text-sm font-normal text-ink-soft">{hint}</span>
      {o.area ? <textarea rows={3} value={v[k]} maxLength={max} placeholder={k === 'url' ? o.example : `예: ${o.example}`} aria-invalid={bad?.field === k} onChange={(e) => setV({ ...v, [k]: e.target.value })} className={box} />
        : <input value={v[k]} maxLength={max} placeholder={k === 'url' ? o.example : `예: ${o.example}`} aria-invalid={bad?.field === k} inputMode={k === 'url' ? 'url' : undefined} onChange={(e) => setV({ ...v, [k]: e.target.value })} className={box} />}
      {bad?.field === k && <span className="mt-1 block text-sm font-normal text-mocha-deep">{bad.message}</span>}
    </label>);
  const send = (e: React.FormEvent) => {
    e.preventDefault(); setBad(null);
    start(async () => {
      const r = await saveLaunch(old?.id ?? null, { title: v.title, tagline: v.tagline, url: v.url, problem: v.problem, mission: v.mission, questions: [v.q1, v.q2], credit: v.credit, signup, images: pics, agree: yes.every(Boolean) }).catch(() => null);
      if (r?.ok) { router.push(launchPath(r.id!) + (old ? '' : '?new=1')); router.refresh(); } else setBad(r ? { field: r.field, message: r.message } : { message: '연결이 끊겼어요. 쓴 글은 그대로 있으니 다시 눌러 주세요.' });
    });
  };
  return (
    <form onSubmit={send} className="grid gap-7 [word-break:keep-all]">
      {text('title', '서비스 이름', LAUNCH.TITLE, `${LAUNCH.TITLE}자까지 쓸 수 있어요.`, { example: '책 반납 알리미' })}
      {text('tagline', '한 줄 소개', LAUNCH.TAGLINE, '처음 본 사람도 무엇인지 알 수 있게 적어 주세요.', { example: '도서관 책 반납일을 전날 저녁에 알려 줘요' })}
      {text('url', '서비스 주소', 500, '다른 사람도 열 수 있는 https 주소예요. 줄인 주소는 넣을 수 없어요.', { example: 'https://my-service.vercel.app' })}
      <fieldset><legend className="font-semibold text-ink">가입이 필요한가요?</legend>
        <div className="mt-2 grid gap-2 sm:grid-cols-3">{(Object.keys(LAUNCH_SIGNUP) as LaunchSignup[]).map((k) => <label key={k} className={`flex cursor-pointer items-center gap-2 rounded-xl border px-4 py-3 text-sm ${signup === k ? 'border-mocha bg-mocha-tint font-semibold text-mocha-deep' : 'border-line-strong bg-paper text-ink'}`}><input type="radio" name="signup" checked={signup === k} onChange={() => setSignup(k)} className="accent-mocha" />{LAUNCH_SIGNUP[k]}</label>)}</div>
        {signup === 'demo' && <p className="mt-2 text-sm text-ink-soft">체험 계정은 시험용으로 새로 만들어서 아래 「해 볼 일」에 함께 적어 주세요. 내가 쓰는 비밀번호는 적지 마세요.</p>}
        {bad?.field === 'signup' && <p className="mt-1 text-sm text-mocha-deep">{bad.message}</p>}
      </fieldset>
      <div><p className="font-semibold text-ink">서비스 화면</p><p className="mb-2 text-sm text-ink-soft">첫 번째 그림이 목록에 보여요. 이름, 전화번호 같은 개인정보가 보이지 않는지 확인해 주세요.</p><ImagePicker onChange={pick} initial={images} error={bad?.field === 'images' ? bad.message : undefined} /></div>
      {text('problem', '누구의 어떤 불편을 풀어요?', LAUNCH.PROBLEM, '쓰는 사람과 그 사람이 겪는 일을 적어 주세요.', { area: true, example: '도서관에서 책을 자주 빌리는데 반납일을 잊어서 연체되는 사람을 위해 만들었어요.' })}
      {text('mission', '3분 동안 해 볼 일', LAUNCH.MISSION, '써 보는 사람에게 부탁할 일 하나만 적어 주세요.', { example: '빌린 책을 한 권 등록하고 알림 시간을 바꿔 보세요' })}
      <div className="grid gap-4 sm:grid-cols-2">
        {text('q1', '궁금한 것 1', LAUNCH.QUESTION, '꼭 듣고 싶은 의견이 있으면 물어보세요.', { must: false, example: '첫 화면만 보고 무엇을 하는 곳인지 알았나요?' })}
        {text('q2', '궁금한 것 2', LAUNCH.QUESTION, '두 개까지 물어볼 수 있어요.', { must: false, example: '알림 시간은 바꾸기 쉬웠나요?' })}
      </div>
      {bad?.field === 'questions' && <p className="text-sm text-mocha-deep">{bad.message}</p>}
      {text('credit', '함께 만든 사람과 맡은 일', LAUNCH.CREDIT, '실명 대신 별명으로 적어 주세요.', { must: false, example: '하늘(기획), 보리(화면), 초코(개발)' })}
      <fieldset className="rounded-2xl border border-line bg-cream p-5"><legend className="px-1 font-semibold text-ink">올리기 전에 확인해 주세요</legend>
        <div className="grid gap-3">{PROMISE.map((t, i) => <label key={t} className="flex items-start gap-2.5 text-sm leading-relaxed text-ink"><input type="checkbox" checked={yes[i]} onChange={(e) => setYes(yes.map((y, n) => (n === i ? e.target.checked : y)))} className="mt-1 accent-mocha" />{t}</label>)}</div>
        <p className="mt-3 text-sm text-ink-soft">올리면 로그인하지 않은 사람에게도 바로 보여요. 이름은 내 닉네임으로 나와요.</p>
      </fieldset>
      {bad && <p role="alert" className="rounded-xl bg-mocha-tint px-4 py-3 text-sm font-semibold text-mocha-deep">{bad.message}</p>}
      <button type="submit" disabled={busy} className="rounded-xl bg-ink px-6 py-4 font-semibold text-white hover:bg-mocha-deep disabled:opacity-60">{busy ? '저장하는 중…' : old ? '고친 내용 저장하기' : '발사대에 올리기'}</button>
    </form>
  );
}
