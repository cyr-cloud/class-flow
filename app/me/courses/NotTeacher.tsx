import Link from 'next/link';

export default function NotTeacher() {
  return (
    <main className="mx-auto w-full max-w-md px-6 py-20">
      <p className="eyebrow">MY COURSES</p>
      <h1 className="mt-3 text-2xl font-bold text-ink">강사 계정만 볼 수 있는 화면이에요</h1>
      <p className="mt-3 text-sm leading-relaxed text-ink-soft">과정을 만들려면 강사 권한이 필요해요. 권한이 필요하면 관리자에게 알려 주세요.</p>
      <Link href="/me" className="mt-8 inline-block rounded-full border border-line-strong px-5 py-2.5 text-sm text-ink-soft hover:border-mocha hover:text-mocha">
        마이페이지로
      </Link>
    </main>
  );
}
