// 과목 「검증과 구조화 출력」(PRAC-34, 2026-12-18). 새싹 2기 3주차 2일차 복습으로 만들었다.
// 사용자: 「그리고 3주차 내용 전부 배움오솔길에 만들어줘, 각 교안 마지막에 해당 링크 걸어주고」(2026-12-17).
// 제작 기준은 docs/practice-categories.md 「과정 복습 문제 제작 기준」 1~16번과 같다.
//   - 과목·단원·본문에는 과정명·주차·일자·「수업」「교안」을 쓰지 않는다. 과정 연결은 COURSE.tags에만.
//   - 스토리는 과목마다 하나(13번): 이 과목은 두뇌 서바이벌 예능 형식만 빌린 창작 「마지막 방」. 실제 프로그램 제목·출연자·대사·장면은 쓰지 않는다.
//   - 교안은 범위 확인용(14번): 교안의 문장·예제·데이터·예시 프롬프트·실습 코드(변수명 포함)·고유 이름표·비유는 쓰지 않고 새로 썼다.
//     공용어(Self-consistency, Self-verification, Self-refine, Tree-of-Thoughts, JSON, 스키마, enum, 파싱 등)와
//     업스테이지·Solar 이름, 공식 문서의 사용법(response_format 등)은 쓸 수 있다.
//   - 객관식은 4지 이상, 보기 길이 비슷하게, 정답 번호 고르게(15번). 이야기 칸은 서술·대사 줄마다(16번).
// AI 답은 고정 문자열이라 키 없이 브라우저(Pyodide)에서 돈다. 정답이 들어 있으므로 이 파일과 만든 JSON은 서버 전용이다.
//
// 필드와 코드 표기는 prompt-design.mjs 머리말과 같다.

import { PART_A } from './verify-output.a.mjs';
import { PART_B } from './verify-output.b.mjs';
import { PART_C } from './verify-output.c.mjs';

export const COURSE = { subject: 'verify-output', key: 'verify-output', tags: ['새싹 2기 3주차 2일'] };

export const ITEMS = [...PART_A, ...PART_B, ...PART_C];
