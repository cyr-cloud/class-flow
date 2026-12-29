'use client';
import { track } from '@/lib/analytics';
import { useState } from 'react';
import { checkConsents, MIN_SIGNUP_AGE } from '@/lib/legal/documents';
import { checkNickname, NICKNAME_MAX, randomNickname } from '@/lib/profile/nickname';
import { TEACHER_NAME_MAX, TEACHER_SUBJECT_MAX } from '@/lib/auth/teacherRequest';

// needConsent: 지금 판 약관·처리방침·만 14세 확인이 없을 때 체크란을 보여 준다(LEGAL-04·05). 미리 체크해 두지 않는다.
export default function NicknameForm({ initial, next, first, needConsent, staff }: { initial: string; next: string; first: boolean; needConsent: boolean; staff: boolean }) {
  const [nickname, setNickname] = useState(initial);
  const [consents, setConsents] = useState({ age14: false, terms: false, privacy: false });
  const allChecked = consents.age14 && consents.terms && consents.privacy;
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  // 가입 후 모드 고르기(CLS-67): 기본은 학생. 강사로 바꾸면 강사 신청이 들어가고, 관리자 승인 뒤에 수업을 만들 수 있다
  const [teacher, setTeacher] = useState(false);
  const [realName, setRealName] = useState('');
  const [subject, setSubject] = useState('');

  async function save() {
    const checked = checkNickname(nickname, staff);
    if (!checked.ok) { setMessage(checked.message); return; }
    // 강사 신청은 실명·강의 분야가 있어야 승인할 수 있다(2026-12-23)
    if (first && teacher && (realName.trim().length < 2 || subject.trim().length < 2)) { setMessage('강사로 신청하려면 실명과 강의 분야를 적어 주세요.'); return; }
    if (needConsent) {
      const consent = checkConsents(consents);
      if (!consent.ok) { setMessage(consent.message); return; }
    }
    setBusy(true);
    setMessage('');
    try {
      const r = await fetch('/api/profile/nickname', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ nickname: checked.value, next, ...(needConsent ? { consents } : {}) }),
      });
      const data = await r.json();
      if (r.ok && first && teacher) {
        // 신청이 안 들어가도 가입은 끝났다 — 강사 화면에서 다시 신청할 수 있다
        await fetch('/api/profile/teacher', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name: realName, subject }) }).catch(() => null);
        if (next === '/me') data.next = '/me/courses';
      }
      if (r.ok) { if (first) track('sign_up'); /* 지표(STAT-01)가 나갈 틈을 준다 */ setTimeout(() => window.location.assign(data.next), first ? 300 : 0); return; }
      if (r.status === 401) { window.location.assign('/login?next=' + encodeURIComponent('/me/nickname')); return; }
      setMessage(data.message);
    } catch {
      setMessage('연결하지 못했습니다. 네트워크를 확인하고 다시 시도해주세요.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className="mt-8" onSubmit={(e) => { e.preventDefault(); void save(); }}>
      <label htmlFor="nickname" className="text-sm font-medium text-ink">닉네임</label>
      <div className="mt-2 flex gap-2">
        <input
          id="nickname" autoComplete="nickname" required minLength={2} maxLength={NICKNAME_MAX} autoFocus
          value={nickname} disabled={busy} onChange={(e) => setNickname(e.target.value)}
          placeholder="예: 코딩하는곰"
          className="min-w-0 flex-1 rounded-xl border border-line-strong bg-paper px-4 py-3 text-ink outline-none focus:border-mocha disabled:opacity-60"
        />
        <button type="button" disabled={busy} onClick={() => { setNickname(randomNickname()); setMessage(''); }}
          className="shrink-0 rounded-xl border border-line-strong bg-cream px-3 text-sm font-medium text-ink-soft transition-colors hover:border-mocha hover:text-mocha-deep disabled:opacity-50">
          🎲 다른 이름
        </button>
      </div>
      <p className="mt-2 text-xs text-mute">추천 이름을 그대로 써도 되고, 직접 고쳐도 돼요. 2~{NICKNAME_MAX}자, 한글, 영문, 숫자, 공백, 점, 밑줄, 하이픈</p>

      {first && (
        <fieldset className="mt-6" disabled={busy}>
          <legend className="text-sm font-medium text-ink">어떻게 쓸 건가요?</legend>
          <div role="radiogroup" aria-label="모드" className="mt-2 grid grid-cols-2 gap-1 rounded-full bg-gardenia p-1">
            {([[false, '학생'], [true, '강사']] as const).map(([value, label]) => (
              <button key={label} type="button" role="radio" aria-checked={teacher === value} onClick={() => setTeacher(value)}
                className={`rounded-full px-4 py-2 text-sm font-medium transition-colors ${teacher === value ? 'bg-ink text-white' : 'text-ink-soft hover:text-ink'}`}>
                {label}
              </button>
            ))}
          </div>
          <p className="mt-2 text-xs leading-relaxed text-mute">
            {teacher ? '강사 신청이 함께 들어가요. 관리자가 승인하면 수업을 만들 수 있고, 그동안은 학생으로 쓸 수 있어요.' : '수업에 참여하고 결과물을 올려요. 강사는 나중에 위쪽 「강사」 버튼에서 신청할 수 있어요.'}
          </p>
          {teacher && (
            <div className="mt-3 grid gap-2">
              <label htmlFor="teacher-name" className="text-sm font-medium text-ink">실명 (필수)</label>
              <input id="teacher-name" value={realName} onChange={(e) => setRealName(e.target.value)} maxLength={TEACHER_NAME_MAX} autoComplete="name" placeholder="예: 홍길동"
                className="rounded-xl border border-line-strong bg-paper px-4 py-3 text-sm text-ink outline-none focus:border-mocha disabled:opacity-60" />
              <label htmlFor="teacher-subject" className="mt-1 text-sm font-medium text-ink">강의 분야 (필수)</label>
              <input id="teacher-subject" value={subject} onChange={(e) => setSubject(e.target.value)} maxLength={TEACHER_SUBJECT_MAX} placeholder="예: 파이썬 기초, 데이터 분석"
                className="rounded-xl border border-line-strong bg-paper px-4 py-3 text-sm text-ink outline-none focus:border-mocha disabled:opacity-60" />
              <p className="text-xs leading-relaxed text-mute">실명과 강의 분야는 강사 승인 심사에만 쓰고 운영자만 봐요. 다른 회원에게는 닉네임만 보여요.</p>
            </div>
          )}
        </fieldset>
      )}

      {needConsent && (
        <fieldset className="mt-6 rounded-2xl border border-line-strong px-4 py-4" disabled={busy}>
          <legend className="px-1 text-sm font-medium text-ink">가입 확인 (모두 필수)</legend>
          <label className="flex items-center gap-2.5 border-b border-line pb-3 text-sm font-semibold text-ink">
            <input type="checkbox" className="h-4 w-4 accent-mocha" checked={allChecked}
              onChange={(e) => setConsents({ age14: e.target.checked, terms: e.target.checked, privacy: e.target.checked })} />
            아래 내용에 모두 동의해요
          </label>
          <div className="mt-3 grid gap-2.5 text-sm text-ink-soft">
            <label className="flex items-start gap-2.5">
              <input type="checkbox" className="mt-0.5 h-4 w-4 accent-mocha" checked={consents.age14} onChange={(e) => setConsents((c) => ({ ...c, age14: e.target.checked }))} />
              <span>(필수) <b className="text-ink">만 {MIN_SIGNUP_AGE}세 이상</b>이에요. 만 {MIN_SIGNUP_AGE}세 미만은 가입할 수 없어요.</span>
            </label>
            <label className="flex items-start gap-2.5">
              <input type="checkbox" className="mt-0.5 h-4 w-4 accent-mocha" checked={consents.terms} onChange={(e) => setConsents((c) => ({ ...c, terms: e.target.checked }))} />
              <span>(필수) <a href="/terms" target="_blank" rel="noopener" className="text-mocha underline underline-offset-2">이용약관</a>에 동의해요.</span>
            </label>
            <label className="flex items-start gap-2.5">
              <input type="checkbox" className="mt-0.5 h-4 w-4 accent-mocha" checked={consents.privacy} onChange={(e) => setConsents((c) => ({ ...c, privacy: e.target.checked }))} />
              <span>(필수) <a href="/privacy" target="_blank" rel="noopener" className="text-mocha underline underline-offset-2">개인정보 수집·이용</a>에 동의해요. (이메일, 닉네임, 올린 결과물 등, 탈퇴할 때까지 보관)</span>
            </label>
          </div>
        </fieldset>
      )}
      <p role="status" aria-live="polite" className="mt-4 min-h-5 text-sm text-mocha-deep">{message}</p>
      <button
        disabled={busy || (needConsent && !allChecked)}
        className="mt-2 w-full rounded-full bg-ink px-5 py-3 text-sm font-medium text-white transition-colors hover:bg-mocha-deep disabled:opacity-50"
      >
        {busy ? '저장 중…' : first ? '이 이름으로 시작하기' : '저장'}
      </button>
    </form>
  );
}
