'use client';
// 차시 편집: 웹교안 zip 올리기 — 2026-12-21 사용자 「규격 프롬프트로 본인 클로드에서 다듬어 HTML 업로드」
// zip은 서버를 거치지 않고 비공개 저장소에 바로 올리고(1회용 주소), 서버가 풀어 검사한 뒤 차시 웹교안 주소를 바꾼다.
import { useRef, useState } from 'react';
import { createClient } from '@supabase/supabase-js';

type Result = { url: string; title: string; slides: number; quizzes: number; labs: number; notesMissing: number[]; files: number; skipped: string[] };

async function call(body: object) {
  const res = await fetch('/api/teacher-decks', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(json.error ?? '올리지 못했어요.');
  return json;
}

export function TeacherDeckUpload({ slug, day }: { slug: string; day: string }) {
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState('');
  const [error, setError] = useState('');
  const [result, setResult] = useState<Result | null>(null);
  const [copied, setCopied] = useState(false);

  // 강사 키트(2026-12-21): 내 클로드에 붙여 넣을 규격 프롬프트
  async function copyPrompt() {
    try {
      const text = await (await fetch('/web-lecture-kit/PROMPT.md', { cache: 'no-store' })).text();
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch { setError('프롬프트를 복사하지 못했어요. 키트 zip 안의 PROMPT.md를 열어 주세요.'); }
  }

  async function upload(file: File) {
    setError(''); setResult(null);
    try {
      if (!/\.zip$/i.test(file.name)) throw new Error('zip 파일을 골라 주세요.');
      setBusy('올릴 자리를 만드는 중…');
      const prep = await call({ action: 'prepare', slug, day });
      if (file.size > prep.maxBytes) throw new Error('zip은 50MB까지 올릴 수 있어요.');
      setBusy('zip 올리는 중…');
      const url = process.env.NEXT_PUBLIC_SUPABASE_URL ?? '';
      const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? '';
      const storage = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } }).storage;
      const { error: upError } = await storage.from('lecture-decks').uploadToSignedUrl(prep.path, prep.token, file, { contentType: 'application/zip' });
      if (upError) throw new Error(`zip을 올리지 못했어요. (${upError.message})`);
      setBusy('압축을 풀고 규격을 검사하는 중…');
      const done = await call({ action: 'commit', slug, day, id: prep.id }) as Result;
      // 아래 「차시 저장」을 눌러도 옛 주소로 돌아가지 않게 칸도 바꿔 둔다
      const field = document.getElementById('html_url') as HTMLInputElement | null;
      if (field) field.value = done.url;
      setResult(done);
    } catch (e) {
      setError(e instanceof Error ? e.message : '올리지 못했어요.');
    } finally {
      setBusy('');
      if (input.current) input.current.value = '';
    }
  }

  return (
    <div className="rounded-xl border border-dashed border-line-strong bg-paper px-4 py-3">
      <div className="flex flex-wrap items-center gap-3">
        <span className="text-sm font-medium text-ink">웹교안 zip 올리기</span>
        <span className="text-xs text-mute">index.html + assets 폴더를 zip으로 · 50MB까지 · 올리면 이 차시 웹교안으로 바로 연결돼요</span>
        <a href="/web-lecture-kit/classflow-web-lecture-kit.zip" download className="text-xs font-medium text-mocha-deep underline underline-offset-2">키트 받기(템플릿 · 프롬프트 · 예시)</a>
        <button type="button" onClick={() => void copyPrompt()} className="text-xs font-medium text-mocha-deep underline underline-offset-2">{copied ? '프롬프트 복사됨 ✓' : '프롬프트 복사'}</button>
        <label className={`ml-auto cursor-pointer rounded-full border border-mocha px-4 py-1.5 text-sm font-medium text-mocha-deep hover:bg-mocha hover:text-white ${busy ? 'pointer-events-none opacity-50' : ''}`}>
          {busy ? '올리는 중…' : 'zip 고르기'}
          <input ref={input} type="file" accept=".zip,application/zip" className="hidden" onChange={(e) => { const f = e.target.files?.[0]; if (f) void upload(f); }} />
        </label>
      </div>
      {busy && <p role="status" className="mt-2 text-sm text-ink-soft">{busy}</p>}
      {error && <p role="alert" className="mt-2 text-sm text-mocha-deep">{error}</p>}
      {result && (
        <div role="status" className="mt-2 text-sm text-ink">
          <p><b>{result.title || '웹교안'}</b>을(를) 연결했어요 — 장 {result.slides}개 · 퀴즈 {result.quizzes}개 · 실습 {result.labs}개 · 파일 {result.files}개</p>
          {result.notesMissing.length > 0 && <p className="text-xs text-mute">대본이 없는 장: {result.notesMissing.slice(0, 20).join(', ')}{result.notesMissing.length > 20 ? ' …' : ''}</p>}
          {result.skipped.length > 0 && <p className="text-xs text-mute">올리지 않은 파일(이름 · 종류 확인): {result.skipped.join(', ')}</p>}
          <p className="text-xs text-mute">실시간 수업은 다시 시작해야 새 교안이 떠요.</p>
        </div>
      )}
    </div>
  );
}
