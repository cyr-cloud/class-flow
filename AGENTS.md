<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

# ClassFlow 작업 규칙

- 작업 시작 전 `docs/development-checklist.md`(완료 상태 기준)와 `docs/functional-spec.md`(요구사항)를 읽는다. TASKS.md는 따로 만들지 않는다.
- 작업 하나가 끝날 때마다 검증하고 체크리스트 항목을 `- [x]`로 바꾼다. 미완료·미검증·외부 설정 대기는 체크하지 않는다.
- 완료한 항목 ID·변경 내용·검증 결과를 `WORKLOG.md`에 짧게 남긴다.
- 최종 답변에는 완료한 항목과 다음 우선 작업 한 개를 제안한다. 제안만으로 착수하지 않는다.

## 노션 개발 기록

- `project-workflow-log` 스킬을 따른다. `PROJECT.md`의 노션 프로젝트 페이지를 재사용한다.
- 기획·아이디어·개발 기록을 모두 프로젝트 페이지 아래에 둔다. **기능 하나 = 페이지 하나**, 제목 `<ID> 기능 이름 (날짜)`. 여러 기능을 한 페이지에 덧붙이지 않는다(2026-12-01 사용자 요청).
- 노션 「클래스플로우 백로그」(https://app.notion.com/p/429abd06af53812cbdf1d90025875021) 표의 상태를 체크리스트와 함께 고친다. 새 기능은 표에도 한 줄 넣고 기능 페이지를 연결한다.
- 양식: 처리한 날짜 · 상태 → 무엇을·왜 → 정한 것 → 만든 것·자료(번호순 따라 하기 · 실제 캡처) → 확인 → 남은 일.
- 캡처 원본은 `generated/worklog/YYYY-MM-DD/<작업ID>/`(git 제외). 비밀 키·개인정보는 가린다. 기능 완료와 기록 미완료를 구별한다.

## 캐릭터·의상

- 캐릭터나 커스텀 의상을 새로 만들 때는 앉기, 걷기(옆·앞·뒤), 집기를 항상 함께 만들고 옷장·마을·강의 화면에 연결한다(2026-12-01 사용자 요청). 하나라도 빠지면 완료가 아니다.

- 기능 하나를 시작할 때 해당 체크리스트 ID를 .codex/feature-records.json에 pending으로 등록한다. 각 기능의 실제 캡처를 generated/worklog 아래에 저장하고 기능별 노션 페이지에 삽입한 뒤, 되읽은 notion-file-block 참조를 기록한다. 외부 접근이 막히면 blockedReason에 실제 사유를 쓰고 체크리스트 완료 처리를 보류한다. Codex Stop 훅은 이 기록을 점검한다.
