'use client';
// 세미나 소식을 받겠다고 한 분들의 이메일 복사 (CLS-122)
import { useState } from 'react';

export function CopyNewsEmails({ emails }: { emails: string[] }) {
  const [done, setDone] = useState('');
  return (
    <div className="mt-4 flex flex-wrap items-center gap-3 rounded-xl bg-cream px-4 py-3 text-sm text-ink">
      <span>소식을 받겠다고 한 분 <b>{emails.length}명</b></span>
      {emails.length > 0 && (
        <button type="button" className="rounded-full border border-line-strong bg-paper px-4 py-1.5 font-medium hover:border-mocha hover:text-mocha"
          onClick={async () => { try { await navigator.clipboard.writeText(emails.join(', ')); setDone('복사했어요. 보낼 때는 숨은참조에 넣어 주세요.'); } catch { setDone('복사하지 못했어요.'); } }}>이메일 복사</button>
      )}
      {done && <span role="status" className="text-xs text-mute">{done}</span>}
    </div>
  );
}
