// 「에이전트 안전장치」 단원 이름과 문제 틀
import { kit } from './kit.mjs';

export const U0 = '⓪ 에이전트가 읽는 글';
export const U1 = '① 할 일 목록';
export const U2 = '② 속이는 글과 넓은 권한';
export const U3 = '③ 가드레일과 개인정보';
export const U4 = '④ 실행 전에 멈추기';
export const U5 = '⑤ 과정까지 채점하기';
export const U6 = '⑥ 시작 전에 구분하기';
export const U7 = '⑦ 코드로 해 보기';

export const { pick, fill, order, pair, group, ox, spot, steps } = kit('as', 'agent-safety');
