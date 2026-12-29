'use client';
// 결과물 올리기 폼: 이미지(GAL-01b) · 링크·미리보기(GAL-01c) · 개인정보 안내(GAL-08). 이미지·링크 없이 글만 올려도 된다.
import { useActionState, useCallback, useState } from 'react';
import ImagePicker, { type PickedImage } from '@/components/gallery/ImagePicker';
import VideoPicker, { type PickedVideo } from '@/components/gallery/VideoPicker';
import HtmlPicker from '@/components/gallery/HtmlPicker';
import { BODY_MAX, MAX_LINKS, TITLE_MAX, linkLabel, parseLink, type HtmlFile } from '@/lib/gallery/model';
import { PROMPT_COURSE } from '@/lib/azit/model';
import { submitPost } from '../../../actions';

const inputClass = 'mt-1.5 w-full rounded-xl border border-line-strong bg-paper px-3.5 py-2.5 text-[15px] text-ink outline-none focus:border-mocha';

// 수정(GAL-05)할 때는 edit에 원래 값을 넣는다. 같은 폼·같은 검사를 쓴다.
export interface PostDraft { postId: string; title: string; body: string; images: PickedImage[]; links: string[]; hasHtml?: boolean; hasVideo?: boolean }

export default function NewPostForm({ slug, accessKey, lesson, author, edit }: { slug: string; accessKey: string | null; lesson: number; author: string; edit?: PostDraft }) {
  const [state, action, pending] = useActionState(submitPost, {});
  const [images, setImages] = useState<PickedImage[]>(edit?.images ?? []);
  const [links, setLinks] = useState<string[]>(edit?.links.length ? edit.links : ['']);
  const [title, setTitle] = useState(edit?.title ?? '');
  const [body, setBody] = useState(edit?.body ?? '');
  const onImages = useCallback((picked: PickedImage[]) => setImages(picked), []);
  // HTML 결과물(GAL-09). 고칠 때는 파일을 바꾸지 않는다(edit.hasHtml).
  const [html, setHtml] = useState<HtmlFile | null>(null);
  const hasHtml = !!html || !!edit?.hasHtml;
  const e = state.errors ?? {};
  // 프롬프트 따라 하기(GAL-10): 그림이나 글만 받고, 사진 확인과 아지트 공개 동의를 함께 받는다.
  const promptShare = slug === PROMPT_COURSE;
  const [faceOk, setFaceOk] = useState(false);
  // 영상(GAL-12): 고르면 표지 그림이 이미지 자리를 대신한다. 고칠 때는 영상과 표지를 바꾸지 않는다.
  const [video, setVideo] = useState<PickedVideo | null>(null);
  const [videoBusy, setVideoBusy] = useState(false);
  const onVideo = useCallback((v: PickedVideo | null) => { setVideo(v); setImages(v ? [v.poster] : []); }, []);

  // 입력하는 동안 바로 보여 주는 링크 검사(빈 칸은 건너뜀). 서버가 같은 규칙으로 다시 확인한다.
  const checked = links.map((l) => (l.trim() ? parseLink(l) : null));
  const goodLinks = [...new Set(checked.flatMap((c) => (c?.ok ? [c.value] : [])))];
  const linkError = checked.some((c) => c && !c.ok);
  const textOnly = images.length === 0 && goodLinks.length === 0 && !hasHtml;
  const ready = title.trim() && (!textOnly || body.trim()) && !linkError && !videoBusy && (!promptShare || faceOk);

  return (
    <form action={action} className="grid gap-6">
      <input type="hidden" name="slug" value={slug} />
      {accessKey && <input type="hidden" name="key" value={accessKey} />}
      <input type="hidden" name="lesson" value={lesson} />
      {edit && <input type="hidden" name="postId" value={edit.postId} />}
      <input type="hidden" name="images" value={JSON.stringify(images.map((i) => i.path))} />
      {edit?.hasHtml && <input type="hidden" name="has_html" value="1" />}

      {/* GAL-08 개인정보 안내: 이미지 고르기 바로 위, 눈에 띄게 */}
      <aside className="rounded-2xl border border-mocha bg-mocha-tint px-4 py-3.5 text-sm leading-relaxed text-mocha-deep">
        <p className="font-semibold">올리기 전에 꼭 확인해 주세요 🔒</p>
        <ul className="mt-1.5 list-disc space-y-0.5 pl-5">
          <li>스크린샷, HTML 안에 <b>API 키, 비밀번호, 토큰</b>이 보이지 않나요?</li>
          <li><b>이메일, 전화번호, 실명, 주소</b>가 들어 있지 않나요? 자기소개 HTML이면 꼭 확인해 주세요.</li>
          <li>올린 결과물은 이 강의를 보는 <b>다른 사람도 볼 수 있어요.</b></li>
        </ul>
        <p className="mt-1.5 text-xs">보이면 가리고 다시 캡처해 주세요. 실수로 올렸다면 바로 지우거나 강사에게 알려 주세요.</p>
      </aside>

      {!promptShare && <div>
        <p className="block text-sm font-medium text-ink">HTML 파일 <span className="text-mute">(선택, 직접 만든 .html 한 개)</span></p>
        {edit?.hasHtml ? (
          <p className="mt-1.5 rounded-xl bg-cream px-4 py-3 text-sm text-ink-soft">올린 HTML 파일은 그대로 두고 제목과 소개만 고쳐요. 파일을 바꾸려면 지우고 다시 올려 주세요.</p>
        ) : (
          <div className="mt-1.5"><HtmlPicker onChange={setHtml} error={e.html} /></div>
        )}
        <p className="mt-1 text-xs text-mute">올린 HTML은 이 과정 수강생과 운영자만, 로그인한 뒤 사이트와 분리된 미리보기 창에서 볼 수 있어요.</p>
      </div>}

      {edit?.hasVideo && <p className="rounded-xl bg-cream px-4 py-3 text-sm text-ink-soft">올린 영상은 그대로 두고 제목과 소개만 고쳐요. 영상을 바꾸려면 지우고 다시 올려 주세요.</p>}
      {!video && !edit?.hasVideo && <div>
        <p className="block text-sm font-medium text-ink">이미지 <span className="text-mute">(선택, 4장까지)</span></p>
        <div className="mt-1.5"><ImagePicker onChange={onImages} error={e.images} initial={edit?.images} /></div>
      </div>}
      {promptShare && !edit && (video || images.length === 0) && <div>
        <p className="block text-sm font-medium text-ink">{video ? '영상' : '또는 영상'} <span className="text-mute">(선택, 1개)</span></p>
        <div className="mt-1.5"><VideoPicker value={video} onChange={onVideo} onBusy={setVideoBusy} /></div>
        {video && <input type="hidden" name="video" value={video.path} />}
      </div>}

      {!promptShare && <div>
        <p className="block text-sm font-medium text-ink">링크 <span className="text-mute">(선택, {MAX_LINKS}개까지 — 배포 주소, GitHub, 노션 등)</span></p>
        <div className="mt-1.5 grid gap-2">
          {links.map((l, i) => (
            <div key={i}>
              <div className="flex gap-2">
                <input
                  name="link" value={l} inputMode="url" autoComplete="off" spellCheck={false} maxLength={500}
                  aria-label={`링크 ${i + 1}`} placeholder="https://github.com/내아이디/프로젝트"
                  onChange={(ev) => setLinks((all) => all.map((x, k) => (k === i ? ev.target.value : x)))}
                  className={inputClass + ' mt-0 min-w-0 flex-1 font-mono text-sm'}
                />
                {links.length > 1 && (
                  <button type="button" aria-label={`링크 ${i + 1} 빼기`} onClick={() => setLinks((all) => all.filter((_, k) => k !== i))}
                    className="rounded-xl border border-line-strong px-3 text-sm text-mute hover:border-mocha hover:text-mocha">×</button>
                )}
              </div>
              {(checked[i] && !checked[i]!.ok) || e[`links.${i}`] ? (
                <p className="mt-1 text-xs text-mocha-deep">{checked[i] && !checked[i]!.ok ? checked[i]!.message : e[`links.${i}`]}</p>
              ) : null}
            </div>
          ))}
          {links.length < MAX_LINKS && (
            <button type="button" onClick={() => setLinks((all) => [...all, ''])} className="justify-self-start text-sm text-mocha underline-offset-4 hover:underline">
              + 링크 추가
            </button>
          )}
        </div>
      </div>}

      <div>
        <label htmlFor="title" className="block text-sm font-medium text-ink">제목</label>
        <input id="title" name="title" required maxLength={TITLE_MAX} value={title} onChange={(ev) => setTitle(ev.target.value)}
          placeholder={promptShare ? '예: 나는 여우가 나왔어요' : '예: 나만의 RPG 캐릭터'} className={inputClass} />
        <p className={`mt-1 text-xs ${e.title ? 'text-mocha-deep' : 'text-mute'}`}>{e.title ?? `${[...title].length}/${TITLE_MAX}자`}</p>
      </div>

      <div>
        <label htmlFor="body" className="block text-sm font-medium text-ink">소개 <span className="text-mute">{textOnly ? '(글만 올릴 땐 꼭 적어 주세요)' : '(선택)'}</span></label>
        <textarea id="body" name="body" rows={4} maxLength={BODY_MAX} value={body} onChange={(ev) => setBody(ev.target.value)}
          placeholder="무엇을 만들었는지, 어디가 재밌었는지 적어 주세요." className={inputClass} />
        <p className={`mt-1 text-xs ${e.body ? 'text-mocha-deep' : 'text-mute'}`}>{e.body ?? `${[...body].length}/${BODY_MAX}자`}</p>
      </div>

      {/* GAL-01c 미리보기: 다른 사람에게 보일 모습 */}
      <section aria-label="미리보기">
        <p className="eyebrow">미리보기 — 다른 사람에게 이렇게 보여요</p>
        <article className="mt-2 max-w-xs overflow-hidden rounded-2xl border border-line bg-paper">
          {hasHtml && images.length === 0 ? (
            <div className="grid aspect-[4/3] place-items-center bg-cream px-4 text-center text-sm text-mute">📄 {html?.name ?? 'HTML 결과물'}</div>
          ) : images.length > 0 ? (
            <div className={`grid gap-0.5 ${images.length > 1 ? 'grid-cols-2' : ''}`}>
              {images.map((img, i) => (
                // eslint-disable-next-line @next/next/no-img-element -- Storage 공개 주소
                <img key={img.path} src={img.url} alt={`미리보기 이미지 ${i + 1}`} className="aspect-[4/3] w-full bg-cream object-cover" />
              ))}
            </div>
          ) : goodLinks.length > 0 ? (
            <div className="grid aspect-[4/3] place-items-center bg-cream px-4 text-center text-sm text-mute">🔗 {linkLabel(goodLinks[0])}</div>
          ) : null}
          <div className="px-4 py-3">
            <p className="font-medium text-ink">{title.trim() || '제목'}</p>
            <p className="mt-0.5 text-xs text-mute">{author}</p>
            {body.trim() && <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-ink-soft">{body.trim()}</p>}
            {goodLinks.length > 0 && (
              <ul className="mt-2 grid gap-1">
                {goodLinks.map((l) => <li key={l} className="truncate text-sm text-mocha-deep underline underline-offset-2">🔗 {linkLabel(l)}</li>)}
              </ul>
            )}
          </div>
        </article>
      </section>

      {promptShare && (
        <fieldset className="grid gap-3 rounded-2xl border border-line bg-cream px-5 py-4 text-sm leading-relaxed text-ink">
          <label className="flex items-start gap-3">
            <input type="checkbox" name="face_ok" value="1" required checked={faceOk} onChange={(ev) => setFaceOk(ev.target.checked)} className="mt-1 size-4 shrink-0 accent-mocha" />
            <span>내 사진이거나, 사진 속 사람에게 올려도 된다고 허락받았어요. 만 14세 미만의 얼굴은 없어요. <b>(필수)</b></span>
          </label>
          <p className="text-ink-soft">올리면 클래스플로우와 유코의 아지트에 바로 공개돼요. <b>로그인하지 않은 사람도</b> 그림, 영상, 글, 닉네임을 볼 수 있어요. 언제든 지울 수 있고, 신고가 3번 쌓이면 자동으로 내려가요.</p>
        </fieldset>
      )}

      {state.message && <p role="alert" className="rounded-xl bg-mocha-tint px-4 py-3 text-sm text-mocha-deep">{state.message}</p>}
      <button disabled={pending || !ready}
        className="w-full rounded-2xl bg-ink px-6 py-4 text-base font-semibold text-white transition-colors hover:bg-mocha-deep disabled:opacity-40">
        {pending ? (edit ? '고치는 중…' : '올리는 중…') : (edit ? '고친 내용 저장' : '결과물 올리기')}
      </button>
      {!ready && !pending && <p className="-mt-3 text-center text-xs text-mute">{linkError ? '빨간 안내가 있는 링크를 고쳐 주세요.' : promptShare ? '제목과 그림이나 영상(또는 소개)을 넣고, 사진 확인에 체크해 주세요.' : '제목과 함께 HTML, 이미지, 링크, 소개 중 하나를 넣어 주세요.'}</p>}
    </form>
  );
}
