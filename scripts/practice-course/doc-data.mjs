// 과목 「문서를 데이터로」(PRAC-46, 2026-12-31). 범위: 4주차 1일 — 문서 업무, 읽기(Parse · OCR), 추출(Extract · 스키마), 일치율, 가리기.
// 사용자 「배움오솔길부터」 「모든 내용 단계적으로 효율적으로 복습할수있게 최대한 다 넣어주면」.
// 이야기는 새로 만든 바람섬 화물 접수소(해인 · 구 소장). 교안의 회사·인물·문서·문장·예제는 쓰지 않았다.
// 고르기만 이어지지 않게 처음부터 여러 형식으로 썼다(formats.mjs로 바꾸지 않음).
import { PART_A } from './doc-data.a.mjs';
import { PART_B } from './doc-data.b.mjs';
import { PART_C } from './doc-data.c.mjs';

export const COURSE = { subject: 'doc-data', key: 'doc-data', tags: ['새싹 2기 4주차 1일'] };
export const ITEMS = [...PART_A, ...PART_B, ...PART_C];
