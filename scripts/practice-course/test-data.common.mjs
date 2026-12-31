// 「테스트 데이터셋 만들기」 공용: 단원 이름과 문제 틀.
// 이야기: 골목 안 「장난감 병원」. 고장 난 장난감의 접수표를 AI가 읽고 수리 방법을 정한다. 그 AI를 시험할 문제지를 만든다.
// 인물: 소이(25살쯤 여자, 양쪽으로 낮게 묶은 짙은 갈색 머리, 산호색 멜빵바지, 새로 온 접수 담당)
//       배 선생(62살쯤 남자, 벗겨진 이마에 확대경을 올려 씀, 연두색 가운, 다정한 수리 장인)
// 판정 기준(과목 전체에서 같게): 1) 접수표에 빈칸이 있으면 다시 묻기(빨강) 2) 산 지 10년이 넘으면 부품 주문(노랑) 3) 나머지는 바로 수리(초록)
// 출력 키: 방법, 이유, 빠진 칸, 신호등
import { kit } from './kit.mjs';

export const U0 = '⓪ 시험할 문제지가 필요해';
export const U1 = '① 문제의 네 유형';
export const U2 = '② 하나씩 바꿔 늘리기';
export const U3 = '③ 실제 자료와 가상 문서';
export const U4 = '④ 정답표 만들기';
export const U5 = '⑤ 칸마다 채점하기';
export const U6 = '⑥ 설명서와 코드로 부르기';
export const U7 = '⑦ 코드로 해 보기';
export const { pick, fill, order, pair, group, ox, spot, steps } = kit('td', 'test-data');
