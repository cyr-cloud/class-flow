// 과목 「보안과 명세」. 새싹 2기 3주차 4일차 복습으로 만들었다.
// 제작 기준은 docs/practice-categories.md 「과정 복습 문제 제작 기준」 1~16번과 같다.
//   - 과목·단원·본문에는 과정명·주차·일자·「수업」「교안」을 쓰지 않는다. 과정 연결은 COURSE.tags에만.
//   - 스토리는 과목마다 하나(13번): 이 과목은 사내 오피스 일상 코미디 형식만 빌린 창작 「모서리상사 7층」
//     (총무팀 도하람 · 영업지원팀 석진표 · 사내 AI 비서 보리 · 엄 본부장, 인물 설정은 secure-spec.common.mjs 머리말).
//     실제 방송·드라마·회사·인물·상표는 쓰지 않는다.
//   - 교안은 범위 확인용(14번): 교안의 문장·예제·데이터·예시 프롬프트·실습 코드(변수·함수 이름 포함)·고유 이름표·비유는 쓰지 않고 새로 썼다.
//     공용어(프롬프트 인젝션, 탈옥, 레드 팀, 가드레일, 멀티모달, Stateless, 컨텍스트 창, 테스트셋, Golden Set, Latency 등)와
//     업스테이지·Solar 이름은 쓸 수 있다. 단가는 연습용 숫자이고 실제 요금은 공식 가격표를 보라고 적었다.
//   - 객관식은 4지 이상, 보기 길이 비슷하게, 정답 번호 고르게(15번). 이야기 칸은 서술·대사 줄마다(16번).
// AI 답은 고정 문자열이라 키 없이 브라우저(Pyodide)에서 돈다. 정답이 들어 있으므로 이 파일과 만든 JSON은 서버 전용이다.
//
// 필드와 코드 표기는 prompt-design.mjs 머리말과 같다.

import { PART_A } from './secure-spec.a.mjs';
import { PART_B } from './secure-spec.b.mjs';
import { PART_C } from './secure-spec.c.mjs';

export const COURSE = { subject: 'secure-spec', key: 'secure-spec', tags: ['새싹 2기 3주차 4일'] };

export const ITEMS = [...PART_A, ...PART_B, ...PART_C];
