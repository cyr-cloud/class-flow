import { redirect } from 'next/navigation';

// CLS-102 (2026-12-22 사용자 「/ops 없애기」): 수업 참여 현황은 수업 관리 페이지의 「참여 현황」 탭으로 옮겼다.
// 예전 주소로 오면 마이페이지(내 수업 · 함께하는 수업)로 보낸다.
export default function OpsPage() {
  redirect('/me');
}
