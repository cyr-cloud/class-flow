// 「추출 오류 진단」 단원 이름과 문제 틀
import { kit } from './kit.mjs';

export const U0 = '⓪ 성공인데 틀렸다';
export const U1 = '① 처음 틀린 곳 찾기';
export const U2 = '② 정답 데이터와 채점';
export const U3 = '③ 오류 유형 나누기';
export const U4 = '④ 원인에 맞게 고치기';
export const U5 = '⑤ 다시 재기';
export const U6 = '⑥ 남는 오류와 경고';
export const U7 = '⑦ 코드로 해 보기';
export const { pick, fill, order, pair, group, ox, spot, steps } = kit('de', 'doc-errors');
