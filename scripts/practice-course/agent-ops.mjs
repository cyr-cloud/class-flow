// 과목 「에이전트 점검과 운영」(PRAC-46, 2026-12-31). 범위: 5주차 4일 — 평가 데이터셋, 평가기, 결과표, AgentOps, 토큰 비용, pytest, 하네스, 에이전트 명세서.
// 이야기는 새로 만든 로봇 축구단 정비실(하율 · 노 감독 · AI 정비 도우미 태엽). 교안의 회사·인물·장부·문장·예제는 쓰지 않았다.
import { PART_A } from './agent-ops.a.mjs';
import { PART_B } from './agent-ops.b.mjs';
import { PART_C } from './agent-ops.c.mjs';

export const COURSE = { subject: 'agent-ops', key: 'agent-ops', tags: ['새싹 2기 5주차 4일'] };
export const ITEMS = [...PART_A, ...PART_B, ...PART_C];
