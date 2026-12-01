'use server';
import { revalidatePath } from 'next/cache';
import { checkAdmin } from '@/lib/auth/admin';
import { QUIZ_STATUS, quizRows } from '@/lib/quiz/model';
import { createUserClient } from '@/lib/supabase/server';

// 강아지 퀴즈 문제 관리 (GAME-49). 권한은 DB 함수가 다시 확인한다.
type Done = { ok: boolean; message: string };
const admin = async () => (await checkAdmin({ readOnly: false })).access === 'admin';

export async function importQuiz(text: string): Promise<Done> {
  if (!(await admin())) return { ok: false, message: '관리자만 할 수 있어요.' };
  if (typeof text !== 'string' || text.length > 400_000) return { ok: false, message: '파일이 너무 커요.' };
  const { rows, error } = quizRows(text);
  if (error) return { ok: false, message: error };
  const { data, error: e } = await (await createUserClient()).rpc('admin_quiz_import', { p_rows: rows });
  if (e) return { ok: false, message: '넣지 못했어요. 파일 내용을 확인하고 다시 해 주세요.' };
  revalidatePath('/admin/quiz');
  return { ok: true, message: `${data}문제를 넣었어요. 확인하고 켜면 마을에 나와요.` };
}

export async function setQuiz(ids: string[], status: string): Promise<Done> {
  if (!(await admin())) return { ok: false, message: '관리자만 할 수 있어요.' };
  if (!Array.isArray(ids) || ids.length < 1 || ids.length > 500 || !ids.every((i) => typeof i === 'string') || !Object.hasOwn(QUIZ_STATUS, status)) return { ok: false, message: '문제를 골라 주세요.' };
  const { data, error } = await (await createUserClient()).rpc('admin_quiz_set', { p_ids: ids, p_status: status });
  if (error) return { ok: false, message: '바꾸지 못했어요. 잠시 뒤 다시 해 주세요.' };
  revalidatePath('/admin/quiz');
  return { ok: true, message: `${data}문제를 「${QUIZ_STATUS[status as keyof typeof QUIZ_STATUS]}」으로 바꿨어요.` };
}

export async function quizAgain(): Promise<Done> {
  if (!(await admin())) return { ok: false, message: '관리자만 할 수 있어요.' };
  const { error } = await (await createUserClient()).rpc('admin_quiz_again');
  return error ? { ok: false, message: '되돌리지 못했어요.' } : { ok: true, message: '내 오늘 퀴즈를 다시 풀 수 있어요. 이미 맞힌 문제와 발자국은 그대로예요.' };
}
