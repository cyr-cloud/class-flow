import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { CODE_RE } from '@/lib/play/model';
import Student from '@/components/play/Student';
import styles from '@/components/play/Play.module.css';

export const metadata: Metadata = { title: '팀 게임 — ClassFlow', robots: { index: false } };
// 레크레이션 학생 화면 (CLS-148): QR이나 링크로 들어온다. 로그인하지 않아도 된다
export default async function PlayPage({ params }: { params: Promise<{ code: string }> }) {
  const code = (await params).code.toUpperCase();
  if (!CODE_RE.test(code)) notFound();
  return <div className={styles.page}><Student code={code} /></div>;
}
