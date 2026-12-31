# 강의자료 끝 「복습 문제」 링크 (PRAC-22, 2026-12-15)

사용자 「새싹 2기 강의자료에 각 일자별로 맨 끝에 해당 내용 관련된 문제 링크 연결하면 좋을 것 같아」.

## 새싹 2기 강의자료가 있는 곳

| 자료 | 원본(로컬) | 수강생이 보는 곳 | 맨 끝 |
|---|---|---|---|
| 움직이는 교안(웹교안) | `class-flow-merged/content/lectures/sesac2-w3dN/index.html`(생성 코드 `src/`, git 밖) | 클래스플로우 차시 페이지·실시간 수업 화면. 운영은 비공개 저장소 `lecture-decks`에서 통과증 있는 사람에게만 | 마지막 장 「마무리」(로고 장, 1일차 86장) |
| 교안 PPT | `lecture-harness/projects/20270107-upstage-sesac-ax-planner/02-slides/w03-d1-golden-bell/*.pptx` | 업스테이지 구글 드라이브(검수 후 배포) | 마지막 슬라이드 |
| 실습 노트북(코랩) | 같은 프로젝트 `03-guides/…/*.ipynb` | 드라이브·LMS | 마지막 셀 |
| 형성평가·읽기자료(docx) | 같은 프로젝트 `04-handout/…` | 드라이브 | 문서 끝 |

웹교안만 우리 사이트(클래스플로우) 안에 있어 바로 넣을 수 있다. PPT·노트북·문서는 업스테이지 검수 자료라 넣기 전에 운영진에게 묻는다.

## 일자 ↔ 과목 매핑

코드: `lib/practice/lectureLinks.ts`. 과목 문제의 꼬리표(`COURSE.tags`)와 같은 문자열을 쓰고 테스트(`tests/practice-lecture-links.test.mjs`)가 맞는지 본다.

| 꼬리표 | 웹교안 | 주제 | 과목 | 링크 |
|---|---|---|---|---|
| 새싹 2기 3주차 1일 | sesac2-w3d1 | AI 골든벨 출전 — 프롬프트 설계 | 프롬프트 설계 기초 `prompt-design` | https://class.yuniq-coding.shop/practice/bank/prompt-design |
| 새싹 2기 3주차 2일 | sesac2-w3d2 | AI 심판 VAR 판정실 — 검증과 구조화 출력 | 검증과 구조화 출력 `verify-output`(PRAC-34, 개발 · 운영 숨김) | https://class.yuniq-coding.shop/practice/bank/verify-output |
| 새싹 2기 3주차 3일 | sesac2-w3d3 | 놀이공원 AI 안내 데스크 — RAG 기초 | RAG 기초 `rag-basics`(PRAC-35, 개발 · 운영 숨김) | https://class.yuniq-coding.shop/practice/bank/rag-basics |
| 새싹 2기 3주차 4일 | sesac2-w3d4 | 방탈출 카페 AI 게임마스터 — 보안과 명세 | 보안과 명세 `secure-spec`(PRAC-36, 개발 · 운영 숨김) | https://class.yuniq-coding.shop/practice/bank/secure-spec |

링크는 강의별 묶음 입구(`/practice/set/<묶음>`)로 건다(2026-12-18 PRAC-40부터, 아래 「강의별 문제 묶음」). 들어가면 이어 풀 곳으로 보내 준다. 로그인하지 않았으면 로그인 뒤 돌아온다.

## 블록 문구(이모지 없음)

- 작은 제목: 복습 문제
- 제목: 오늘 배운 다섯 가지, 문제로 다시 풀어 보기
- 한 줄: 역할 · 형식 · 풀이 전략 · 예시 · Temperature — 18문제, 단원마다 이론 정리 한 쪽
- 버튼: 배움 오솔길 「프롬프트 설계 기초」 열기 →
- 작은 글: class.yuniq-coding.shop/practice/bank/prompt-design · 클래스플로우 로그인 후 풀 수 있어요 · 진도는 계정에 저장돼요

다른 일자는 「제목·한 줄」만 그날 주제로 바꾼다. PPT·노트북용은 같은 문구를 글로(노트북은 마지막 마크다운 셀).

## 지금 상태

- 1일차 웹교안 로컬 원본에만 넣었다: `index.html`의 86장 「마무리」 위쪽 카드 + 생성 코드 `src/slides_b.py`의 86장. 넣기 전 파일은 `_backup-lectures/sesac2-w3d1-before-review-link-20261215/`.
  - `index.html`은 생성 뒤 손으로 고친 곳(모델 이름 `solar-mini-4-5`)이 있어 다시 생성하지 않고 같은 블록을 직접 넣었다. 다시 생성하면 그 고침이 사라진다.
- 운영 `lecture-decks`에는 올리지 않았다. 과목 「프롬프트 설계 기초」가 운영에서 아직 숨김이라 지금 올리면 링크가 404다.

## 켜는 순서

1. 배움 오솔길 운영 배포 + 「프롬프트 설계 기초」 공개(초안 과목 해제) + 운영 DB SQL 두 개(오답 노트·발자국 표시).
2. 운영에서 링크 주소가 열리는지 로그인 회원·비회원으로 확인.
3. 1일차 웹교안 `index.html`을 `lecture-decks`(개발·운영)에 다시 올린다.
4. 운영진에게 PPT·노트북·문서 끝에도 같은 문구를 넣어도 되는지 묻고, 되면 넣어 드라이브에 덮어쓴다(링크 유지).
5. 2~4일차 과목이 생기면 매핑 표의 `subject`를 채우고 같은 블록을 넣는다.

## 강의별 문제 묶음 (PRAC-40, 2026-12-18)

사용자 「한 모듈을 강의1에도 강의2에도 쓰거나 일부만 필요한 경우가 있을 것 같은데, 필요한 것만 빼와서 강의안에 연결하는 게 나으려나?」 → 「응 그렇게해줘」 「나중에 재사용하기 편하게」.

- 문제 원본은 과목에 그대로 둔다. 묶음은 `content/practice/sets.json`에 「어느 과목의 어느 단원·문제」만 적는다.
- 같은 문제를 여러 묶음에 넣어도 되고, 한 묶음이 여러 과목에서 가져와도 된다.
- 진도·발자국·오답 노트·정답 키는 원본 문제 id 그대로다. 묶음을 만들거나 고쳐도 DB 작업은 없다.
- 주소: 입구 `/practice/set/<묶음 id>`. 안에서는 원래 문제 주소 끝에 `?set=<묶음 id>`가 붙고, 왼쪽 목차·앞뒤 링크가 묶음 안에서만 돈다. 목차 맨 위 「과목 전체 보기」로 원래 과목 전체로 나간다.
- 묶음에서도 시작 안 한 단원은 이론 쪽부터 연다(묶음에 든 단원의 이론 쪽만 보인다).

### 새 강의 묶음 만들기 (한 줄)

`content/practice/sets.json`의 `sets`에 한 줄을 더한다.

```json
{ "id": "w4d1-json", "title": "JSON 다루기 복습", "lecture": "sesac2-w4d1", "include": [
  { "subject": "verify-output", "units": ["④ 칸에 맞춰 받기", "⑤ 읽고 검사하고 다시 받기"] },
  { "subject": "rag-basics", "ids": ["LB-8664888f93"] }
] }
```

- `include` 한 칸 = 과목 하나. `units`(단원 이름)·`ids`(문제 id)를 안 쓰면 과목 전체, 쓰면 그것만(둘 다 쓰면 합친다). 이론 쪽을 빼려면 `"theory": false`.
- `id`는 영문 소문자·숫자·하이픈. 과정명(새싹 등)은 제목에 쓰지 않는다.
- 검사: `node scripts/check-practice-sets.mjs` — 없는 과목·단원·문제면 오류, 숨김·준비 중 과목이면 경고(그 과목 문제는 묶음에서도 안 보인다). 테스트도 같은 검사를 돌린다.
- 웹교안에 걸 때는 `lib/practice/lectureLinks.ts`의 그 일자 줄에 `set: '<묶음 id>'`를 적고, 교안 「복습 문제」 카드 주소를 `/practice/set/<묶음 id>`로.

### 지금 묶음

| 묶음 | 웹교안 | 담은 것 |
|---|---|---|
| `w3d1-prompt` | sesac2-w3d1 | 프롬프트 설계 기초 전체 |
| `w3d2-verify` | sesac2-w3d2 | 검증과 구조화 출력 전체 |
| `w3d3-rag` | sesac2-w3d3 | RAG 기초 전체 |
| `w3d4-secure` | sesac2-w3d4 | 보안과 명세 전체 |
| `w4d1-doc` | sesac2-w4d1 | 문서를 데이터로 전체(운영 숨김) |
| `w4d2-judge` | sesac2-w4d2 | 문서 대조와 판정 전체(운영 숨김) |
| `w4d3-errors` | sesac2-w4d3 | 추출 오류 진단 전체(운영 숨김) |
| `w4d4-testset` | sesac2-w4d4 | 테스트 데이터셋 만들기 전체(운영 숨김) |
| `w5d1-agent` | sesac2-w5d1 | 에이전트 기초 전체(운영 숨김) |
| `w5d2-memory` | sesac2-w5d2 | 에이전트의 도구와 기억 전체(운영 숨김) |
| `w5d3-safety` | sesac2-w5d3 | 에이전트 안전장치 전체(운영 숨김) |
| `w5d4-ops` | sesac2-w5d4 | 에이전트 점검과 운영 전체(운영 숨김) |

일부만 고르려면 위처럼 `units`·`ids`를 적으면 된다. 웹교안 주소는 그대로라 다시 올릴 필요가 없다(묶음 내용만 바뀌므로 코드 배포만).

## 선택 미션 표시 (2026-12-24, 사용자 「응 선택 미션 표시 넣어줘」)

- 1~4일차 웹교안 마지막 장 카드의 작은 제목을 「복습 문제」 → 「선택 미션 · 복습」으로, 작은 글에 「하고 싶은 만큼만 풀어도 돼요」를 넣었다. 새 일자를 만들 때도 이 문구를 쓴다. 사건 파일을 붙이면 「선택 미션 · 도전」으로 부른다.
- 로컬 원본과 1일차 `src/slides_b.py`까지 고침. 넣기 전 파일은 `_backup-lectures/w3-before-optional-20261224/`, 그때 운영 파일은 `w3-live-20261224/`(둘이 같음을 확인). 운영 `lecture-decks` 네 파일도 교체하고 되받아 같은 것을 확인(사용자 「올려」).
