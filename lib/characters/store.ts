import 'server-only';
import { createUserClient } from '@/lib/supabase/server';
import { COLLECTIONS, VIDEO_IDS, bgPath, heldPath, imagePath, parseRoster, videoPath, walkPath, type Character } from './model';

const BUCKET = 'characters';
const TTL = 60 * 60 * 6;

export interface CharacterFiles {
  roster: Character[];
  images: Record<number, string>;
  held: Record<number, string>;
  walks: Record<number, string>;
  videos: Record<number, string>;
  backgrounds: Record<string, string>;
}

// 비공개 버킷이라 사용자 세션(RLS: 관리자만)으로 읽고, 그림은 기한이 있는 주소로 준다.
// 걷는 그림, 집는 그림, 카드 영상은 모은 캐릭터 것만 준다.
export async function readCharacters(owned: number[]): Promise<CharacterFiles | null> {
  try {
    const bucket = (await createUserClient({ readOnly: true })).storage.from(BUCKET);
    const file = await bucket.download('roster.json');
    const roster = file.data && parseRoster(await file.data.text());
    if (!roster) return null;
    const paths = [...roster.map((c) => imagePath(c.id)), ...owned.map(heldPath), ...owned.map(walkPath), ...COLLECTIONS.map((c) => bgPath(c.bg))];
    const videos = VIDEO_IDS.filter((id) => owned.includes(id));
    const { data } = await bucket.createSignedUrls([...paths, ...videos.map(videoPath)], TTL);
    const url = new Map<string, string>();
    for (const d of data ?? []) if (d.path && d.signedUrl) url.set(d.path, d.signedUrl);
    if (paths.some((p) => !url.has(p))) return null;
    return {
      roster,
      images: Object.fromEntries(roster.map((c) => [c.id, url.get(imagePath(c.id))!])),
      held: Object.fromEntries(owned.map((id) => [id, url.get(heldPath(id))!])),
      walks: Object.fromEntries(owned.map((id) => [id, url.get(walkPath(id))!])),
      // 영상은 없어도 그림으로 보이므로 빠진 것은 건너뛴다
      videos: Object.fromEntries(videos.filter((id) => url.has(videoPath(id))).map((id) => [id, url.get(videoPath(id))!])),
      backgrounds: Object.fromEntries(COLLECTIONS.map((c) => [c.name, url.get(bgPath(c.bg))!])),
    };
  } catch (e) {
    console.error('[characters]', e);
    return null;
  }
}
