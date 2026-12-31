// 「에이전트의 도구와 기억」 공통 조각(PRAC-46): 단원 이름과 문제 틀.
// 이야기: 유리 온실 식물원의 식물 상담소(새로 만든 이야기, 실제 지명과 인물 없음). 화분 번호는 P-숫자 세 자리.
//   나래 — 26살쯤, 새 상담원. 어깨까지 오는 구불구불한 붉은 갈색 머리, 연두색 앞치마, 물뿌리개를 들고 다닌다.
//   곽 원장 — 64살쯤, 식물원장. 긴 흰 눈썹, 베이지색 사파리 모자와 조끼, 늘 돋보기를 들고 있다.
//   초록이 — 화면 속 AI 상담원(사람 모습으로 그리지 않는다. 화면이나 태블릿의 잎사귀 모양 빛으로 나타낸다).
import { kit } from './kit.mjs';

export const U0 = '⓪ 온실에 온 AI 상담원';
export const U1 = '① 바깥 도구 붙이기';
export const U2 = '② 도구를 알려 주는 글';
export const U3 = '③ 틀린 값 걸러 내기';
export const U4 = '④ 스스로 찾아보기';
export const U5 = '⑤ 대화 안에서 기억하기';
export const U6 = '⑥ 대화를 넘어 기억하기';
export const U7 = '⑦ 코드로 해 보기';

export const { pick, fill, order, pair, group, ox, spot, steps } = kit('am', 'agent-memory');
