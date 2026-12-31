// 과목 「에이전트의 도구와 기억」(PRAC-46, 2026-12-31). 범위: 5주차 2일 — MCP, 도구 스키마, 입력 검증, Agentic RAG, 단기와 장기 메모리, Reflexion, Trim.
// 이야기는 새로 만든 유리 온실 식물 상담소(나래와 곽 원장, AI 상담원 초록이). 교안의 회사, 인물, 문서, 문장, 예제는 쓰지 않았다.
import { PART_A } from './agent-memory.a.mjs';
import { PART_B } from './agent-memory.b.mjs';
import { PART_C } from './agent-memory.c.mjs';

export const COURSE = { subject: 'agent-memory', key: 'agent-memory', tags: ['새싹 2기 5주차 2일'] };
export const ITEMS = [...PART_A, ...PART_B, ...PART_C];
