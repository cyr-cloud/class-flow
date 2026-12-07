# 노션식 과정 운영 설계 (CLS-00 · CLS-00b, 2026-12-06)

체크리스트: `docs/development-checklist.md` 「3-4 노션식 과정 운영」

## 왜

강사는 지금 과정마다 노션에 「학생 공유자료」 페이지를 만들고, 그 아래 수업 날짜마다 페이지를 하나씩 만들어 수업한다.
클래스플로우에는 강의 > 차시만 있고, **과정 홈 · 일자 · 강사 마이페이지**가 없다.

기준 노션: 시넥스 「AI 프로덕트 매니저 1회차」 → 「AI PM 학생 공유자료」
https://app.notion.com/p/3d5abd06af53800598a9cebedbe84f48

## 노션 → 클래스플로우 대응

| 노션 | 클래스플로우 | 지금 있나 |
|---|---|---|
| 과정 페이지(AI 프로덕트 매니저 1회차) | `courses` 한 줄 | 있음 (날짜·기관 없음) |
| 「학생 공유자료」 페이지 | **과정 홈** `/courses/[과정]` | 차시 목록만 |
| 강사 연락처 · 참고 링크 · 수업자료 · 과정 공지 칸 | 과정 홈 **블록**(`course_blocks`) | 없음 |
| 「AI-PM 과정 일정」 표(날짜·시간·태그) | **일자**(`class_days`)의 날짜·시간·종류 | 없음 |
| 일자 페이지 `26.11.03.Tue` | **일자 페이지** `/courses/[과정]/d/2026-11-03` | 없음 |
| 일자 맨 위 교안 PDF | 일자의 교안 파일 | 없음 |
| 실습가이드 M41 | 차시(`lessons`)에 `day_id`·`code`(M41) | 차시는 있음 |
| 실습갤러리 M41 (인증샷 DB) | 그 차시의 갤러리 | 있음 |
| 도전 미션 갤러리 | 결과물에 `kind`(본미션/도전) | 없음 |
| 강사 메모 · 강의 설계 | 일자·과정의 강사 전용 메모 | 없음 |
| 팀 페이지 | 뒤로 (CLS-21) | 없음 |

## 데이터 (개발 DB `yuco-store-dev`부터, migration은 `yuco-store/server/supabase/migrations`)

```
courses            + org text, starts_on date, ends_on date, notice_md text, teacher_note text(강사만)
course_blocks      id, course_id, kind(contact|links|notice|materials|curriculum|extra), title, body_md, links jsonb, position, visible
class_days         id, course_id, day date, title(자동 26.11.03.Tue), time_text, kind(수업|프로젝트|발표|멘토링|특강|휴강),
                   deck_url(PDF), deck_public bool, html_url(웹교안), extras jsonb(복습·심화·링크), teacher_note text(강사만), visible, position
lessons            + day_id uuid null(일자 없는 기존 강의는 null), code text(M41 같은 표시 번호)
posts              + kind text default 'main' check (main|challenge)
```

- 쓰기: 관리자 또는 과정 주인(`courses.owner_id`) — 기존 COURSE-ACCESS 규칙 그대로
- 읽기: 기존 `course_for_viewer` 규칙(공개 · 열쇠 링크 · 주인 미리보기). **`teacher_note`는 학생 조회 함수에서 빼고**, 강사용 함수에서만 돌려준다
- 기존 차시 주소 `/courses/[과정]/[번호]`와 갤러리는 그대로 둔다 → 도파민 Python 같은 일자 없는 강의도 그대로 동작

## 화면 주소 (CLS-00b)

| 누가 | 주소 | 내용 |
|---|---|---|
| 강사 | `/me` | 「내 과정」 카드 (강사·관리자만) |
| 강사 | `/me/courses/[과정]` | 과정 홈 편집 · 일정 표 · 일자 목록 · 새 일자 |
| 강사 | `/me/courses/[과정]/d/[날짜]` | 일자 편집 · 교안 · 실습 추가 · 강사 메모 · 「이 교안으로 실시간 수업 시작」 |
| 학생 | `/courses/[과정]` | 과정 홈 — 오늘 수업 맨 위 · 공지 · 링크 · 일정 · 이전 수업자료(접힘) |
| 학생 | `/courses/[과정]/d/[날짜]` | 교안 · 두 칸(실습가이드 | 실습갤러리) · 추가 자료 |
| 학생 | `/courses/[과정]/[번호]` | 지금 그대로 — 실습 안내 + 갤러리 |

## 순서

1. CLS-00 migration(개발 DB) → CLS-01 `/me` 내 과정 → CLS-02 과정 만들기
2. CLS-10·11·12·13 일자 페이지(교안 · 실습 · 두 칸)
3. CLS-03~07 과정 홈 블록 · 일정 표
4. CLS-30 새싹 AX 플래너 세팅 · CLS-31 AI PM 하루 비교
5. CLS-14 도전 갤러리 · CLS-16 HTML 웹교안 · CLS-17 실시간 수업 연결 · CLS-18 강사 메모
