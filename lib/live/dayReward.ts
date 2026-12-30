import 'server-only';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { dayCode } from './dayLive';
import { idsNamed, participantIds, participantNames, payable, topOf, type Participant } from './participants';
import { readPeriods } from './server';

// 수업이 끝난 뒤 참여 보상 (CLS-139). DB: docs/sql/20261230_class_day_rewards.sql
// 표와 함수는 service_role만 쓴다 — 강사 권한과 로그인은 부르는 쪽(dayActions, 학생 차시 페이지)이 먼저 확인한다.

export const REWARD_AMOUNTS = [10, 30, 50, 100] as const;

function service(): SupabaseClient | null {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL, key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  return url && key ? createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } }) : null;
}

const statesOf = async (code: string) => ((await readPeriods(code)) ?? []).map((p) => p.state);

/** 보상을 받을 수 있는 탭. 순위를 정한 보상(CLS-139b)이면 그 안에 든 이름의 탭만 */
async function idsFor({ code, top }: { code: string; top: number | null }) {
  const states = await statesOf(code), all = participantIds(states);
  return { all, ids: top ? idsNamed(states, all, new Set(topOf(participantNames(states), top).map((p) => p.name))) : all };
}

export interface GivenReward { code: string; amount: number; top: number | null }
export async function givenReward(dayId: string): Promise<GivenReward | null> {
  const { data } = (await service()?.from('class_day_rewards').select('code, amount, top').eq('day_id', dayId).maybeSingle()) ?? {};
  return (data as GivenReward | null) ?? null;
}

/** 강사 차시 화면: 끝낸 수업의 참여자와 이미 준 보상 */
export async function dayRewardView(dayId: string): Promise<{ people: Participant[]; given: GivenReward | null; claimed: number } | null> {
  const db = service(), found = await dayCode(dayId);
  if (!db || !found || found.live) return null;
  const [states, given, claims] = await Promise.all([
    statesOf(found.code), givenReward(dayId),
    db.from('class_day_reward_claims').select('user_id', { count: 'exact', head: true }).eq('day_id', dayId),
  ]);
  return { people: participantNames(states), given, claimed: claims.count ?? 0 };
}

/** 발자국 보상 열기 — 차시마다 한 번. 로그인하고 참여한 학생에게는 바로 준다 */
export async function giveDayReward(dayId: string, amount: number, top: number | null, teacherId: string): Promise<void> {
  const db = service(), found = await dayCode(dayId);
  if (!db || !found) throw new Error('끝낸 실시간 수업이 없어요.');
  if (found.live) throw new Error('실시간 수업을 끝낸 뒤에 줄 수 있어요.');
  if (!(REWARD_AMOUNTS as readonly number[]).includes(amount)) throw new Error('발자국 수를 다시 골라 주세요.');
  if (top !== null && top !== 1 && top !== 3) throw new Error('받을 사람을 다시 골라 주세요.');
  const { error } = await db.from('class_day_rewards').insert({ day_id: dayId, code: found.code, amount, top, given_by: teacherId });
  // 이미 준 차시(23505)면 금액은 그대로 두고, 못 받은 사람만 마저 준다
  if (error && error.code !== '23505') throw new Error('보상을 저장하지 못했어요. 잠시 뒤 다시 눌러 주세요.');
  const given = await givenReward(dayId);
  if (!given) throw new Error('보상을 저장하지 못했어요. 잠시 뒤 다시 눌러 주세요.');
  const { code } = given, { ids } = await idsFor(given);
  const { data: joins, error: joinError } = await db.from('class_joins').select('user_id, responder_ids').eq('code', code).limit(2000);
  const paid = joinError ? joinError : (await db.rpc('pay_day_reward', { p_day: dayId, p_people: payable(joins ?? [], ids, teacherId) })).error;
  if (paid) throw new Error('발자국을 다 주지 못했어요. 한 번 더 눌러 주세요. 이미 받은 학생에게 또 가지는 않아요.');
}

export type RewardState = 'none' | 'login' | 'open' | 'done';
/** 학생 차시 페이지: 받을 보상이 있는지 */
export async function myDayReward(dayId: string, userId: string | null): Promise<{ state: RewardState; amount: number; code: string; top: number | null }> {
  const given = await givenReward(dayId);
  if (!given) return { state: 'none', amount: 0, code: '', top: null };
  if (!userId) return { state: 'login', ...given };
  const { data } = (await service()?.from('class_day_reward_claims').select('user_id').eq('day_id', dayId).eq('user_id', userId).maybeSingle()) ?? {};
  return { state: data ? 'done' : 'open', ...given };
}

/** 로그인한 학생이 직접 받기. 계정에 저장된 참여 기록(class_joins)에 실제로 참여한 탭이 있어야 한다 */
export async function claimDayReward(dayId: string, userId: string): Promise<'paid' | 'done' | 'not_joined' | 'not_ranked' | 'error'> {
  const db = service(), given = await givenReward(dayId);
  if (!db || !given) return 'error';
  const { data: joins, error } = await db.from('class_joins').select('user_id, responder_ids').eq('code', given.code).eq('user_id', userId);
  if (error) return 'error';
  const { all, ids } = await idsFor(given), people = payable(joins ?? [], ids);
  if (!people.length) return payable(joins ?? [], all).length ? 'not_ranked' : 'not_joined';
  const { data, error: failed } = await db.rpc('pay_day_reward', { p_day: dayId, p_people: people });
  return failed ? 'error' : Number(data) > 0 ? 'paid' : 'done';
}
