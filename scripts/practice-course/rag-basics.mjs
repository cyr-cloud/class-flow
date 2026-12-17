// 과목 「RAG 기초」(PRAC-35, 2026-12-18). 범위: 3주차 3일 — 바깥 문서를 찾아 근거로 답하게 하기.
// 사용자 「3주차 내용 전부 배움오솔길에 만들어줘, 각 교안 마지막에 해당 링크 걸어주고」(2026-12-17).
// 이야기는 장기 미제 사건 기록실 포맷을 새로 각색(은재 · 백 반장, 기록실 AI). 교안의 장면·인물·문장·예제·실습 코드는 쓰지 않았다.
// 단원: ⓪ 왜 RAG인가 → ① 뜻을 숫자로 바꾸기 → ② 조각내고 찾기 → ③ 더 잘 찾기 → ④ 찾은 근거로 답하기
//      → ⑤ 기록이 엇갈릴 때 → ⑥ 기록에 없는 질문 → ⑦ 코드로 해 보기
import { PART_A } from './rag-basics.a.mjs';
import { PART_B } from './rag-basics.b.mjs';
import { PART_C } from './rag-basics.c.mjs';

export const COURSE = { subject: 'rag-basics', key: 'rag-basics', tags: ['새싹 2기 3주차 3일'] };
export const ITEMS = [...PART_A, ...PART_B, ...PART_C];
