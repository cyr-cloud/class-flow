import Link from 'next/link';
import PageContainer from '@/components/PageContainer';
import { requireAdminPage } from '@/lib/auth/admin';
import { AZIT_URL, PROMPT_COURSE, SHOWCASE_LABEL } from '@/lib/azit/model';
import { showcaseQueue } from '@/lib/azit/store';
import { coursePath } from '@/lib/course/model';
import { galleryImageUrl, postPath } from '@/lib/gallery/model';
import { createUserClient } from '@/lib/supabase/server';
import { ReviewButtons } from './ui';

export const dynamic = 'force-dynamic';

// 아지트에 보일 프롬프트 결과물 확인 (GAL-10). 승인 없이 바로 공개되고(2026-12-28 사용자 결정), 여기서는 보고 내린다.
export default async function AdminShowcasePage() {
  const { access } = await requireAdminPage('/admin/showcase');
  if (access !== 'admin') return null;
  const items = await showcaseQueue(await createUserClient({ readOnly: true }));
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL ?? '';
  const shown = items?.filter((i) => i.state === 'shown').length ?? 0;

  return (
    <PageContainer className="py-16">
      <Link href="/admin" className="text-sm text-mute hover:text-mocha">← 관리자</Link>
      <h1 className="mt-4 text-2xl font-bold text-ink">아지트에 올라온 결과물</h1>
      <p className="mt-2 text-sm leading-relaxed text-ink-soft">
        올리면 승인 없이 바로 <a href={`${AZIT_URL}/prompts/`} target="_blank" rel="noopener noreferrer" className="text-mocha underline underline-offset-2">유코의 아지트</a>에 나와요. 신고가 3번 쌓이면 자동으로 내려가고, 문제가 보이면 여기서 바로 내릴 수 있어요.
      </p>
      {items === null ? (
        <p role="alert" className="mt-8 rounded-2xl border border-line bg-cream px-5 py-6 text-sm text-ink-soft">DB 준비가 끝나지 않았어요. yuco-store의 202612280070_azit_showcase.sql을 실행한 뒤 새로고침해 주세요.</p>
      ) : (
        <>
          <h2 className="mt-10 font-semibold text-ink">공개 중 {shown}개</h2>
          {items.length === 0 ? (
            <p className="mt-3 rounded-2xl border border-dashed border-line-strong px-4 py-8 text-center text-sm text-mute">아직 올라온 결과물이 없어요.</p>
          ) : (
            <ul className="mt-4 grid gap-4 sm:grid-cols-2">
              {items.map((i) => (
                <li key={i.post_id} className={`rounded-2xl border bg-paper p-5 text-sm ${i.state === 'declined' ? 'border-mocha' : 'border-line'}`}>
                  <p className="text-xs text-mute">{i.lesson_title} · {SHOWCASE_LABEL[i.state]}</p>
                  <p className="mt-1 font-medium text-ink break-words">{i.title}</p>
                  <p className="text-xs text-mute">{i.author}</p>
                  {i.images.length > 0 && (
                    <div className="mt-3 grid grid-cols-2 gap-2">
                      {i.images.map((path) => (
                        <a key={path} href={galleryImageUrl(supabaseUrl, path)} target="_blank" rel="noopener noreferrer">
                          {/* eslint-disable-next-line @next/next/no-img-element -- Storage 공개 주소 */}
                          <img src={galleryImageUrl(supabaseUrl, path)} alt={`${i.title} 이미지`} loading="lazy" className="aspect-square w-full rounded-lg border border-line bg-cream object-contain" />
                        </a>
                      ))}
                    </div>
                  )}
                  {i.body && <p className="mt-3 whitespace-pre-line break-words text-ink-soft">{i.body}</p>}
                  <Link href={postPath(coursePath(PROMPT_COURSE, null, i.lesson_number), i.post_id)} className="mt-3 inline-block text-xs text-mocha hover:underline">결과물 열어 보기</Link>
                  <ReviewButtons postId={i.post_id} state={i.state} />
                </li>
              ))}
            </ul>
          )}
        </>
      )}
    </PageContainer>
  );
}
