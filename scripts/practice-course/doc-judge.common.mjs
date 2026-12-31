// 「문서 대조와 판정」 공통 조각(PRAC-46): 단원 이름과 문제 틀.
// 이야기: 산꼭대기 작은 천문대 「별마루」의 장비실(새로 만든 이야기, 실제 기관과 인물 없음).
//   세훈 — 26살쯤 남자, 신입 장비 담당. 부스스한 짧은 검은 머리, 남색 후드 집업, 목에 건 헤드램프.
//   하 박사 — 55살쯤 여자, 침착한 천문대장. 은빛 단발, 둥근 안경, 올리브색 누빔 조끼.
// 서류 세 가지: 주문서(천문대가 보냄) / 검수 기록(장비실이 상자를 열어 센 수) / 청구서(가게가 보냄). 결정: 결제 / 보류 / 거절
// 주문: BM-417 달무리 렌즈, BM-422 도토리 공구, BM-430 달무리 렌즈(모두 지어낸 이름)
import { kit } from './kit.mjs';

export const U0 = '⓪ 서류를 맞춰 보는 일';
export const U1 = '① 나누기: Classify';
export const U2 = '② 뽑아서 모으기: Extract와 Merge';
export const U3 = '③ 같은 주문인가: 키';
export const U4 = '④ 규칙으로 검사하기: Validate';
export const U5 = '⑤ 결론 내리기: Instruct';
export const U6 = '⑥ 장부와 맞추고 다듬기: Match';
export const U7 = '⑦ 코드로 해 보기';

export const { pick, fill, order, pair, group, ox, spot, steps } = kit('dj', 'doc-judge');
