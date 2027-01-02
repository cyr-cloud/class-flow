import 'server-only';
import { del, list } from '@vercel/blob';
import { createClient } from '@supabase/supabase-js';
import { ConversionQueue } from '@/lib/conversion/queue';
import { retentionPurge, type PurgeFiles } from './retention';
import { kv } from './storage';
import { purgePlays } from '@/lib/play/store';

// 보관 기간 지우기 (LEGAL-10b, 2026-12-02). Vercel Cron이 하루 한 번 부른다(app/api/cron/retention).
// 1) 실시간 수업: 1년 동안 안 쓴 수업과 그 백업·이미지·PDF·PPT 원본 (lib/live/retention.ts)
// 2) DB: 처리한 지 1년 지난 신고, 처리 끝난 지 1년 지난 우편함 편지와 그 캡처 (purge_expired_records)
// 3) DB: 마지막으로 참여한 지 1년 지난 「내 강의실」 기록 (purge_old_class_joins, CLS-43b)
// 수업 채팅은 마을 서버(chat-server/store.mjs prune)가 스스로 지운다.
// 한쪽이 실패해도 다른 쪽은 돌고, 끝에 실패를 알린다(다음 날 다시 한다).

function blobFiles(): PurgeFiles | null {
  if (!process.env.BLOB_READ_WRITE_TOKEN) return null;
  return {
    async list(prefix) {
      const urls: string[] = [];
      let cursor: string | undefined;
      do {
        const page = await list({ prefix, cursor, limit: 1000 });
        urls.push(...page.blobs.map((b) => b.url));
        cursor = page.hasMore ? page.cursor : undefined;
      } while (cursor);
      return urls;
    },
    async del(items) {
      await del(items);
    },
  };
}

export async function runRetentionPurge() {
  const failures: string[] = [];
  let live = null;
  try {
    const queue = new ConversionQueue();
    const log = await retentionPurge(kv(), {
      files: blobFiles(),
      conversions: { files: (ids) => queue.sessionFiles(ids), forget: (ids) => queue.forgetSessions(ids) },
    });
    live = { sessions: log.sessions.length, backups: log.backups, images: log.images + log.orphanImages, pdfs: log.pdfs, conversions: log.conversions, left: log.left };
  } catch (error) {
    console.error('[retention] live', error);
    failures.push('실시간 수업: ' + (error instanceof Error ? error.message : '실패'));
  }

  // 레크레이션: 하루 지난 판과 남은 이름, 답 (CLS-148)
  await purgePlays().catch((error) => { console.error('[retention] play', error); failures.push('레크레이션: 실패'); });

  let records = null;
  try {
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
    if (!url || !serviceKey) throw new Error('SUPABASE_SERVICE_ROLE_KEY가 설정되지 않았어요.');
    const admin = createClient(url, serviceKey, { auth: { persistSession: false, autoRefreshToken: false } });
    const { data, error } = await admin.rpc('purge_expired_records');
    if (error) throw new Error(error.message);
    const result = data as { reports: number; letters: number; images: string[] };
    const images = result.images ?? [];
    for (let i = 0; i < images.length; i += 100) {
      const removed = await admin.storage.from('feedback').remove(images.slice(i, i + 100));
      if (removed.error) throw new Error('편지 캡처 지우기 실패: ' + removed.error.message);
    }
    records = { reports: result.reports, letters: result.letters, letterImages: images.length };
  } catch (error) {
    console.error('[retention] records', error);
    failures.push('신고와 우편함: ' + (error instanceof Error ? error.message : '실패'));
  }

  // 3) 학생 「내 강의실」 계정 기록: 마지막으로 참여한 날부터 1년 (CLS-43b · LEGAL-23)
  let classJoins: number | null = null;
  try {
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
    if (!url || !serviceKey) throw new Error('SUPABASE_SERVICE_ROLE_KEY가 설정되지 않았어요.');
    const admin = createClient(url, serviceKey, { auth: { persistSession: false, autoRefreshToken: false } });
    const { data, error } = await admin.rpc('purge_old_class_joins');
    if (error) throw new Error(error.message);
    classJoins = Number(data) || 0;
  } catch (error) {
    console.error('[retention] class joins', error);
    failures.push('내 강의실: ' + (error instanceof Error ? error.message : '실패'));
  }
  return { live, records, classJoins, failures };
}
