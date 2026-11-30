import 'server-only';
import { createUserClient } from '@/lib/supabase/server';
import { COLLECTIONS, bgPath, heldPath, imagePath, parseRoster, type Character } from './model';

const BUCKET = 'characters';
const TTL = 60 * 60 * 6;

export interface CharacterFiles {
  roster: Character[];
  images: Record<number, string>;
  held: Record<number, string>;
  backgrounds: Record<string, string>;
}

// 비공개 버킷이라 사용자 세션(RLS: 관리자만)으로 읽고, 그림은 기한이 있는 주소로 준다.
// 집는 그림은 모은 캐릭터 것만 준다.
export async function readCharacters(owned: number[]): Promise<CharacterFiles | null> {
  try {
    const bucket = (await createUserClient({ readOnly: true })).storage.from(BUCKET);
    const file = await bucket.download('roster.json');
    const roster = file.data && parseRoster(await file.data.text());
    if (!roster) return null;
    const paths = [...roster.map((c) => imagePath(c.id)), ...owned.map(heldPath), ...COLLECTIONS.map((c) => bgPath(c.bg))];
    const { data } = await bucket.createSignedUrls(paths, TTL);
    const url = new Map<string, string>();
    for (const d of data ?? []) if (d.path && d.signedUrl) url.set(d.path, d.signedUrl);
    if (paths.some((p) => !url.has(p))) return null;
    return {
      roster,
      images: Object.fromEntries(roster.map((c) => [c.id, url.get(imagePath(c.id))!])),
      held: Object.fromEntries(owned.map((id) => [id, url.get(heldPath(id))!])),
      backgrounds: Object.fromEntries(COLLECTIONS.map((c) => [c.name, url.get(bgPath(c.bg))!])),
    };
  } catch (e) {
    console.error('[characters]', e);
    return null;
  }
}
