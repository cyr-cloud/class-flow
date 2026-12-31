// 서비스 발사대(GAL-18, 2026-12-31 사용자 「학생들 서비스를 자랑할수있는 곳」 「서로 서비스 유저 품앗이해주고」 「누구나 접근 가능하도록 사이트쪽에도 따로 코너」)
// 서버와 화면이 함께 쓰는 모양과 규칙. 숫자는 DB 202612310800_launch_pad와 같게 둔다
import { isOwnImagePath, MAX_IMAGES, parseLink } from '../gallery/model.ts';

export type LaunchStage = 'build' | 'fueled' | 'ready' | 'launched' | 'orbit';
export type LaunchSignup = 'none' | 'need' | 'demo';
export type LaunchResult = 'done' | 'stuck' | 'lost';
export type LaunchTab = 'need' | 'new' | 'done';
export interface LaunchCard {
  id: number; title: string; tagline: string; image: string; maker: string; signup: LaunchSignup; want: number; people: number; fixes: number;
  stage: LaunchStage; status: 'visible' | 'hidden'; at: string;
}
export interface LaunchReview { id: number; by: string; result: LaunchResult; stuck: string; good: string; helped: boolean; round: number; mine: boolean; at: string }
export interface LaunchDetail extends LaunchCard {
  problem: string; mission: string; questions: string[]; url: string; images: string[]; credit: string; mine: boolean; visits: number | null; canReview: boolean;
  updates: { id: number; body: string; at: string }[]; reviews: LaunchReview[];
}
export interface LaunchMe { fuel: number; today: number; mine: LaunchCard[] }
export interface LaunchInput { title: string; tagline: string; problem: string; mission: string; questions: string[]; url: string; images: string[]; credit: string; signup: LaunchSignup; agree: boolean }

export const LAUNCH = { TITLE: 30, TAGLINE: 60, PROBLEM: 400, MISSION: 120, QUESTION: 80, CREDIT: 80, STUCK_MIN: 20, STUCK: 500, GOOD: 300, FIX_MIN: 10, FIX: 300, START: 3, DAILY: 3 } as const;
export const LAUNCH_TABS: { id: LaunchTab; label: string; empty: string }[] = [
  { id: 'need', label: '후기가 필요해요', empty: '지금은 후기를 기다리는 서비스가 없어요.' },
  { id: 'new', label: '새로 올라왔어요', empty: '아직 올라온 서비스가 없어요. 첫 번째로 올려 보세요!' },
  { id: 'done', label: '발사했어요', empty: '아직 발사한 서비스가 없어요. 후기 다섯 개와 고친 기록 하나가 모이면 발사돼요.' },
];
export const isLaunchTab = (v: unknown): v is LaunchTab => LAUNCH_TABS.some((t) => t.id === v);
/** 단계마다 이름과, 다음 단계까지 남은 것 */
export const LAUNCH_STAGE: Record<LaunchStage, { icon: string; label: string; next: string }> = {
  build: { icon: '🔧', label: '조립 중', next: '세 명의 후기를 받으면 연료가 차요.' },
  fueled: { icon: '⛽', label: '연료 충전 완료', next: '후기를 보고 고친 것을 하나 적으면 발사 준비가 끝나요.' },
  ready: { icon: '🛰️', label: '발사 준비', next: '다섯 명의 후기를 받으면 발사해요.' },
  launched: { icon: '🚀', label: '발사', next: '열 명의 후기와 고친 기록 세 개가 모이면 궤도에 올라요.' },
  orbit: { icon: '🌍', label: '궤도 진입', next: '가장 높은 단계예요.' },
};
export const LAUNCH_ORDER: LaunchStage[] = ['build', 'fueled', 'ready', 'launched', 'orbit'];
export const LAUNCH_SIGNUP: Record<LaunchSignup, string> = { none: '가입 없이 바로 써요', need: '가입해야 써요', demo: '체험 계정이 있어요' };
export const LAUNCH_RESULT: Record<LaunchResult, string> = { done: '끝까지 됐어요', stuck: '중간에 막혔어요', lost: '어디서 하는지 못 찾았어요' };
export const LAUNCH_REASONS = [
  { value: 'danger', label: '위험한 주소, 속이는 사이트' }, { value: 'spam', label: '스팸과 광고' }, { value: 'abuse', label: '욕설과 괴롭힘' },
  { value: 'privacy', label: '개인정보 노출' }, { value: 'copyright', label: '저작권 침해' }, { value: 'other', label: '기타' },
] as const;
export const launchReason = (v: string) => LAUNCH_REASONS.find((r) => r.value === v)?.label ?? v;
export const launchPath = (id: number) => `/launch/${id}`;
export const parseLaunchId = (v: unknown): number | null => (/^[1-9]\d{0,11}$/.test(String(v)) ? Number(v) : null);

// 어디로 가는지 알 수 없는 줄인 주소와, 이름 없는 숫자 주소는 받지 않는다
const SHORT = new Set(['bit.ly', 'tinyurl.com', 't.co', 'goo.gl', 'is.gd', 'buly.kr', 'url.kr', 'han.gl', 'vo.la', 'me2.do', 'zrr.kr', 'c11.kr', 'ow.ly', 'rebrand.ly', 'cutt.ly', 'shorturl.at', 't.ly', 'naver.me', 'abit.ly', 'lnkd.in', 'forms.gle']);
export function parseServiceUrl(raw: unknown): { ok: true; value: string } | { ok: false; message: string } {
  const link = parseLink(raw);
  if (!link.ok) return link;
  const host = new URL(link.value).hostname.replace(/^www\./, '').toLowerCase();
  if (SHORT.has(host)) return { ok: false, message: '줄인 주소 대신 서비스의 원래 주소를 넣어 주세요.' };
  if (/^[\d.]+$/.test(host) || host.startsWith('[') || /(^|\.)(localhost|local|internal|test)$/.test(host)) return { ok: false, message: '다른 사람도 열 수 있는 주소를 넣어 주세요.' };
  return link;
}

const line = (v: unknown) => (typeof v === 'string' ? v.replace(/\s+/g, ' ').trim() : '');
export function parseLaunch(raw: unknown, userId: string): { ok: true; value: LaunchInput } | { ok: false; field: string; message: string } {
  const v = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>, no = (field: string, message: string) => ({ ok: false as const, field, message });
  const title = line(v.title), tagline = line(v.tagline), mission = line(v.mission), credit = line(v.credit), problem = typeof v.problem === 'string' ? v.problem.trim() : '';
  const questions = (Array.isArray(v.questions) ? v.questions : []).map(line).filter(Boolean), images = Array.isArray(v.images) ? v.images : [];
  if (!title || title.length > LAUNCH.TITLE) return no('title', `서비스 이름을 1~${LAUNCH.TITLE}자로 적어 주세요.`);
  if (tagline.length < 5 || tagline.length > LAUNCH.TAGLINE) return no('tagline', `한 줄 소개를 5~${LAUNCH.TAGLINE}자로 적어 주세요.`);
  const url = parseServiceUrl(v.url);
  if (!url.ok) return no('url', url.message);
  if (!images.length || images.length > MAX_IMAGES || images.some((p) => typeof p !== 'string' || !isOwnImagePath(p, userId))) return no('images', `서비스 화면을 1~${MAX_IMAGES}장 올려 주세요.`);
  if (problem.length < 10 || problem.length > LAUNCH.PROBLEM) return no('problem', `누구의 어떤 불편을 푸는지 10~${LAUNCH.PROBLEM}자로 적어 주세요.`);
  if (mission.length < 5 || mission.length > LAUNCH.MISSION) return no('mission', `해 볼 일을 5~${LAUNCH.MISSION}자로 적어 주세요.`);
  if (questions.length > 2 || questions.some((q) => q.length > LAUNCH.QUESTION)) return no('questions', `궁금한 것은 두 개까지, ${LAUNCH.QUESTION}자까지 적을 수 있어요.`);
  if (credit.length > LAUNCH.CREDIT) return no('credit', `함께 만든 사람은 ${LAUNCH.CREDIT}자까지 적을 수 있어요.`);
  if (v.signup !== 'none' && v.signup !== 'need' && v.signup !== 'demo') return no('signup', '가입이 필요한지 골라 주세요.');
  if (v.agree !== true) return no('agree', '세 가지 약속을 모두 확인해 주세요.');
  return { ok: true, value: { title, tagline, problem, mission, questions, url: url.value, images: images as string[], credit, signup: v.signup, agree: true } };
}
export function parseLaunchReview(raw: unknown): { ok: true; value: { result: LaunchResult; stuck: string; good: string } } | { ok: false; message: string } {
  const v = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>, stuck = typeof v.stuck === 'string' ? v.stuck.trim() : '', good = typeof v.good === 'string' ? v.good.trim() : '';
  if (v.result !== 'done' && v.result !== 'stuck' && v.result !== 'lost') return { ok: false, message: '해 볼 일이 됐는지 골라 주세요.' };
  if (stuck.length < LAUNCH.STUCK_MIN || stuck.length > LAUNCH.STUCK) return { ok: false, message: `어디서 멈칫했는지 ${LAUNCH.STUCK_MIN}자 이상 적어 주세요.` };
  if (good.length > LAUNCH.GOOD) return { ok: false, message: `좋았던 점은 ${LAUNCH.GOOD}자까지 적을 수 있어요.` };
  return { ok: true, value: { result: v.result, stuck, good } };
}
