import 'server-only';
import { coursePath } from '@/lib/course/model';
import { createUserClient } from '@/lib/supabase/server';
import { safeLink } from './links';

// 마을 강의 도서관 (GAME-64, 2026-12-02 사용자 결정). 라이브가 아닌 것만 두 곳에서 가져온다.
// - 전자책 · 녹화 강의: 유코스토어 상품(products, 공개된 것만 — RLS published_products)
// - 유튜브: 클래스플로우 공개 강의 중 채널이 유튜브인 것(courses)
// 스토어 상품 주소는 STORE_PRODUCT_URL(예: https://store.yuniq-coding.shop/{slug})로 만든다. 없으면 「곧 열려요」.

export type ShelfKind = 'ebook' | 'video' | 'youtube';
export interface Book { kind: ShelfKind; title: string; text: string; cover: string | null; price: string; href: string | null }

const won = (n: number) => (n > 0 ? `${n.toLocaleString('ko-KR')}원` : '무료');

export function storeLink(slug: string, template = process.env.STORE_PRODUCT_URL ?? ''): string | null {
  if (!template.includes('{slug}') || !/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug)) return null;
  return safeLink(template.replace('{slug}', slug))?.href ?? null;
}

export async function readLibrary(): Promise<Book[] | null> {
  try {
    const db = await createUserClient({ readOnly: true });
    const [products, courses] = await Promise.all([
      db.from('products').select('slug, title, kind, price_krw').eq('status', 'published').order('created_at', { ascending: false }).limit(60),
      db.from('courses').select('slug, title, description, cover_url').eq('visibility', 'public').eq('channel', 'youtube').order('created_at', { ascending: false }).limit(60),
    ]);
    if (products.error && courses.error) return null;
    const store: Book[] = (products.data ?? []).map((p) => ({
      kind: p.kind === 'course' ? 'video' : 'ebook', title: p.title as string, text: '', cover: null, price: won(Number(p.price_krw)), href: storeLink(p.slug as string),
    }));
    const tube: Book[] = (courses.data ?? []).map((c) => ({
      kind: 'youtube', title: c.title as string, text: String(c.description ?? '').replace(/[#*_`>\[\]()!-]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 90),
      cover: typeof c.cover_url === 'string' && c.cover_url.startsWith('https://') ? c.cover_url : null, price: '무료', href: coursePath(c.slug as string, null),
    }));
    return [...store, ...tube];
  } catch {
    return null;
  }
}
