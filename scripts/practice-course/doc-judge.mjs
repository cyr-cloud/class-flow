// 과목 「문서 대조와 판정」(PRAC-46, 2026-12-31). 범위: 4주차 2일 — 분류(Classify), 분기와 병합(Merge), 키, 규칙 검사(Validate), 판정(Instruct), 장부 대조(Match), 경계값.
// 이야기는 새로 만든 산꼭대기 천문대 「별마루」 장비실(세훈, 하 박사). 교안의 회사, 문서 묶음, 숫자, 문장, 예제는 쓰지 않았다.
import { PART_A } from './doc-judge.a.mjs';
import { PART_B } from './doc-judge.b.mjs';
import { PART_C } from './doc-judge.c.mjs';

export const COURSE = { subject: 'doc-judge', key: 'doc-judge', tags: ['새싹 2기 4주차 2일'] };
export const ITEMS = [...PART_A, ...PART_B, ...PART_C];
