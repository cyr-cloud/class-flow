// 과목 「테스트 데이터셋 만들기」. 문제는 단원 묶음별 파일에 나눠 두고 여기서 순서대로 모은다.
import { PART_A } from './test-data.a.mjs';
import { PART_B } from './test-data.b.mjs';
import { PART_C } from './test-data.c.mjs';

export const COURSE = { subject: 'test-data', key: 'test-data', tags: ['새싹 2기 4주차 4일'] };
export const ITEMS = [...PART_A, ...PART_B, ...PART_C];
