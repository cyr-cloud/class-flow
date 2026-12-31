import type { Metadata } from 'next';
import { shareMetadata } from './meta.ts';

// 탭마다 다른 공유 미리보기(SHARE-05, 2026-12-28 사용자 「탭마다 다른 오픈그래프 뜨게 해줘」 「카톡보낼때」).
// 그림은 scripts/make-share-images.py 가 만든다. 로그인이 필요한 탭은 카카오톡이 로그인 화면으로 넘어가 읽으므로, 로그인 화면이 가려던 탭의 것을 보여 준다.
export type ShareTab = 'about' | 'room' | 'practice' | 'village' | 'live' | 'courses' | 'ranking' | 'characters' | 'launch';
export const SHARE_TABS: Record<ShareTab, { title: string; description: string; path: string }> = {
  about: { title: '클래스플로우란?', description: '수업 참여, 배움 오솔길, 마을까지. 기능과 사용법을 한눈에 볼 수 있어요.', path: '/about' },
  room: { title: '내 강의실', description: '듣는 강의와 차시, 실습 결과가 한곳에 모여 있어요.', path: '/me' },
  practice: { title: '배움 오솔길', description: '읽고, 풀고, 한 걸음씩. 단원 이론을 읽고 문제를 풀며 발자국을 모아요.', path: '/practice' },
  village: { title: '마을', description: '내 캐릭터로 들어가 친구들과 같이 공부하는 마을이에요.', path: '/space' },
  live: { title: '실시간 수업', description: '슬라이드를 함께 보며 퀴즈와 투표에 바로 참여해요.', path: '/' },
  courses: { title: '내 수업', description: '수업을 만들고 차시와 자료를 관리해요.', path: '/me/courses' },
  ranking: { title: '레벨 랭킹', description: '누가 가장 앞서 걷고 있을까요? 이번 순위를 확인해요.', path: '/ranking' },
  characters: { title: '내 캐릭터', description: '캐릭터를 모으고 옷장을 꾸며 보세요.', path: '/me/characters' },
  launch: { title: '서비스 발사대', description: '수강생이 직접 만든 서비스를 써 보고, 어디서 멈칫했는지 알려 주는 곳이에요.', path: '/launch' },
};
export const shareTabImage = (id: ShareTab) => ({ url: `/share/${id}.jpg`, width: 1200, height: 630, alt: `ClassFlow ${SHARE_TABS[id].title}` });

// 앞의 것이 먼저다(/me 아래의 다른 탭을 먼저 가린다)
const PREFIX: [string, ShareTab][] = [['/about', 'about'], ['/launch', 'launch'], ['/practice', 'practice'], ['/space', 'village'], ['/ranking', 'ranking'], ['/student', 'live'], ['/teacher', 'live'], ['/me/characters', 'characters'], ['/me/courses', 'courses'], ['/me', 'room']];
/** 주소가 어느 탭인지. 탭이 아니면 null */
export function shareTabOf(path: string): ShareTab | null {
  const p = path.split(/[?#]/)[0];
  return PREFIX.find(([k]) => p === k || p.startsWith(`${k}/`))?.[1] ?? null;
}
/** 탭의 메타. title 은 브라우저 탭에 보이는 제목 */
export function tabMetadata(id: ShareTab, title: string, index = false): Metadata {
  const t = SHARE_TABS[id], image = shareTabImage(id), m = shareMetadata({ title, shareTitle: `${t.title} | ClassFlow`, description: t.description, path: t.path, image: image.url, imageAlt: image.alt, index });
  return { ...m, openGraph: { ...m.openGraph, images: [image] } };
}
