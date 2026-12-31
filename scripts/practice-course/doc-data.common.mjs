// 「문서를 데이터로」 공통 조각(PRAC-46): 단원 이름과 문제 틀.
// 이야기: 바람섬 선착장의 화물 접수소(새로 만든 이야기, 실제 지명·인물 없음).
//   해인 — 27살쯤, 새로 온 접수 담당. 옆으로 땋은 긴 머리, 세이지색 방수 조끼, 노트북 담당.
//   구 소장 — 58살쯤, 30년째 접수소를 지킨 소장. 짧은 회색 수염, 남색 비니, 모카색 두꺼운 카디건, 늘 도장을 쥐고 있다.
import { kit } from './kit.mjs';

export const U0 = '⓪ 문서로 들어오는 일';
export const U1 = '① 문서의 생김새';
export const U2 = '② 읽기: Parse와 OCR';
export const U3 = '③ 잘못 읽었을 때';
export const U4 = '④ 골라내기: Extract와 스키마';
export const U5 = '⑤ 맞았는지 재기';
export const U6 = '⑥ 보내기 전에 가리기';
export const U7 = '⑦ 코드로 해 보기';

export const { pick, fill, order, pair, group, ox, spot, steps } = kit('dd', 'doc-data');
