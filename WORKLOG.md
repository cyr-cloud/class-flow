# WORKLOG

## 2026-11-15 · 노션: https://www.notion.so/419abd06af5381f6a785ed349ffda58e

- REPO-01~03: Desktop·OneDrive로 쪼개진 저장소를 `class-flow-merged`로 합침. npm ci·tsc·테스트 45개·로컬 화면·test-insert-slides 통과. 커밋 d7f3756 96569a0 8140b5b
- DECIDE-01: 갤러리 이미지 = Supabase Storage
- AUTH-01: 스토어 공용 Supabase 이메일 로그인(/login·/api/auth·/auth/callback·/me). 커밋 ebd4396. 실제 메일 로그인 미확인
- AUTH-05: 구글·네이버(custom:naver + naver-userinfo 함수) 코드. 테스트 54개. 커밋 0d0fa93. 설정 플래그 0
- SUPA-01: yuco-store-dev 일시정지 → 재개 후 연결 확인. 연결 실패 503 구분. 커밋 5c6a769
- SUPA-02: 기본 메일 한도 시간당 2통 → Custom SMTP 대기
- GOOGLE-01: Google Cloud `yuniqcoding-auth`, 동의 화면(유니크코딩·외부) 입력. 약관 동의는 사용자 대기
- 캡처: generated/worklog/2026-11-15/{AUTH-01,AUTH-05,SUPA-01,GOOGLE-01} → 노션 업로드·되읽기 확인(이미지 6개)
- GOOGLE-01 완료: OAuth 웹 클라이언트·Supabase Google 공급자·Redirect URL(127.0.0.1:3311/**) 설정, AUTH_GOOGLE_ENABLED=1, 사용자 실제 구글 로그인 → /me 확인. 동의 화면은 "테스트 중"(게시는 공개 도메인 후). 캡처 3장 추가(이메일 가림) → 노션 업로드

## 2026-11-16 · 노션: https://www.notion.so/41aabd06af5381b9a893e6eb514d35c9

- NAVER-01(AUTH-05n): 네이버 개발자센터 앱(이메일 필수·별명/사진 추가, 콜백=Supabase) + Supabase `custom:naver`(수동 구성, userinfo=naver-userinfo) + AUTH_NAVER_ENABLED=1
- 첫 로그인 422 Unverified email → naver-userinfo가 메일 있으면 email_verified=true(사용자 결정, 같은 메일 계정과 연결) → 테스트 54개 통과·재배포
- 실패 때 생긴 이메일 없는 네이버 계정 삭제(사용자 승인) → 재로그인 시 기존 이메일 계정에 네이버 연결(Providers: Naver, Email)
- /me: 이메일 대체 표시 + 로그인 방법 표시. tsc·eslint 통과
- 캡처: generated/worklog/2026-11-16/NAVER-01 (이메일·UID 가림) → 노션 업로드·되읽기 확인(이미지 4개)
- 남은 제약: 네이버 앱 "개발 중"(검수 전 본인 계정만), 구글 동의 화면 "테스트 중" → 운영 도메인 후 AUTH-05g-pub·AUTH-05n-pub
- AUTH-03: 첫 로그인 닉네임(/me/nickname, POST /api/profile/nickname, 로그인 직후 이동). 공용 profiles에 본인 닉네임 쓰기 권한 migration(yuco-store/server/supabase/migrations/202611160001) → 실제 DB 적용·정책/권한 확인. 테스트 63개 + 스토어 DB 28개 통과. 사용자 실제 저장 → /me "리베타님". 캡처 2장 → 노션 같은 날짜 페이지
- AUTH-04: profiles.roles(student 기본, 사용자 수정 불가) + has_role() migration(yuco-store/.../202611160002) 실제 적용. /admin 보호(레이아웃+page), /api/admin/check 가드, /me 관리자 버튼. 비로그인 307/401, 비관리자 안내/403, 관리자 200 확인. 본인 두 계정 admin 부여. 테스트 67개 + 스토어 DB 33개. 캡처 2장 → 노션
- COURSE-01a/01b/02/검증: courses·lessons migration(yuco-store/.../202611160003, 스토어 DB 39개) 실제 적용. /admin/courses 목록·새 강의·수정·삭제, 차시 추가·↑↓·실습 안내 마크다운 미리보기. 샘플 "도파민 Python"(준비 중)+차시 3개 등록. 테스트 74개·tsc·eslint. 캡처 3장 → 노션. 남은 것: 공개 페이지 HOME-02/03, 이미지 업로드, 비로그인 /admin/courses → 로그인 후 /admin으로 돌아옴
- COURSE-OWNER: courses.owner_id(기본 auth.uid(), on delete set null) migration 202611160004 실제 적용, 샘플 강의 주인 = 리베타 계정. 스토어 DB 41개·테스트 74개·tsc 통과
- COURSE-ACCESS: 관리자 또는 강의 주인(강사) 권한 + 링크 공개(열쇠) migration 202611160005 실제 적용, 열쇠 검증·새 링크 만들기 확인 후 샘플 강의는 준비 중으로 되돌림. FIX-FORM-RESET: 저장 후 폼이 옛 값으로 돌아가던 버그 수정. 테스트 76개·스토어 DB 48개

## HOME-02·03 강의·차시 공개 페이지 · 2026-11-20 · 노션: https://www.notion.so/41eabd06af5381b4ae5af38243612495

- (2026-11-20부터 노션 기록은 날짜 페이지 대신 기능 단위 페이지 + 처리 날짜로 남김 — 사용자 요청)
- /courses/[slug] 강의 소개·차시 목록, /courses/[slug]/[번호] 실습 안내 → 올리기(자리만) → 결과물(자리만) → 이전·다음
- 조회는 course_for_viewer·lessons_for_viewer, 볼 수 없으면 404. 링크 공개 열쇠를 차시 링크까지 유지, 공개 외 noindex. proxy matcher에 /courses 추가(세션 갱신)
- 관리 화면에 "학생 화면 미리보기" 링크
- 검증: 비회원 열쇠 없음/틀림 404·맞음 200, 없는 차시·01 404, 375px 넘침 없음, 관리자 준비 중 미리보기. 테스트 78개·tsc·eslint 통과. 샘플 강의 준비 중으로 복구
- 캡처: generated/worklog/HOME-02-03/ (3장, 노션 업로드)

## GAL-01a 결과물 갤러리 테이블·권한 · 2026-11-20 · 노션: https://www.notion.so/41eabd06af53819f9e12f6d8043b0aad

- migration 202611200001_gallery.sql: posts·post_likes·comments·reports + RLS + 함수(create_post·delete_post·set_post_status·report_content·posts_for_viewer·comments_for_viewer·lesson_post_counts·purge_deleted_posts)
- 첫 테스트에서 좋아요 정책이 남의 글을 못 찾음(posts RLS) → post_is_visible 함수로 확인하도록 수정
- 스토어 DB 테스트 67개 통과, 실제 DB 적용. 비회원 REST: posts 표 42501, create_post 42501, purge 42501, 준비 중 강의 목록 []

## GAL-01b 결과물 이미지 올리기 · 2026-11-20 · 노션: https://www.notion.so/41eabd06af5381a28b30c38e16600c77

- 버킷 gallery(202611200002) + 자기 폴더 읽기 정책(202611200003: 빼 버린 이미지가 안 지워지던 문제 수정)
- /api/gallery/images POST·DELETE, ImagePicker(Ctrl+V), /courses/[slug]/[n]/new, 차시 카드 기본형, 차시별 결과물 수
- 검증: 스토어 DB 73개, 앱 테스트 82개, tsc·eslint. 실제 업로드·차단(415·413·400·401·403) 확인. 샘플 결과물 1개 남김
- 캡처: generated/worklog/GAL-01b/ (3장, 노션 업로드)

## GAL-01c·08 링크 입력·미리보기·개인정보 안내 · 2026-11-20 · 노션: https://www.notion.so/41eabd06af538121ad5dd93a3a507531

- 링크 0~3개(parseLink), 이미지·링크 중 하나 필수, 미리보기 카드, 개인정보 안내, 링크만 있는 결과물 카드
- 테스트 84개·tsc·eslint, 실제 저장(링크 2개) 확인, 375px 넘침 없음. 샘플 결과물 2차시에 1개 남김
- 노션 기능 페이지 제목에 날짜를 붙이기로 함(사용자 요청) → HOME-02·03, GAL-01a, GAL-01b 제목도 변경


## GAL-02 결과물 목록 정렬·더 보기 + 글만 올리기 · 2026-11-20 · 노션: https://www.notion.so/41eabd06af5381f0925ce2f5fbd92407

- 차시 페이지 카드 목록: 최신순/인기순 탭, 24개씩 더 보기(주소 ?sort=&page=), 좋아요·댓글 수 표시
- 사용자 요청으로 글만 올리기 허용: 이미지·링크가 없으면 소개 필수(앱 parsePostInput + DB 202611200004, 실제 DB 적용)
- 검증: 앱 테스트 87개, 스토어 DB 74개, tsc·eslint. 실제 화면에서 글만 올리기 저장, 더 보기(쪽 크기 1로 임시 확인 후 24로 되돌림), 정렬 전환, 잘못된 주소값 기본값 처리, 375px 넘침 없음
- 샘플 결과물 2차시에 "구구단 출력기"(글만) 추가
- 캡처: generated/worklog/GAL-02/ (3장)

## GAL-상세 결과물 상세 페이지 · 2026-11-20 · 노션: https://www.notion.so/41eabd06af53817cbaace3dae62f7213

- /courses/[slug]/[n]/posts/[id]: 이미지 크게(누르면 원본), 소개 전문, 링크 목록, 날짜, 좋아요·댓글 수, 숨긴 내 글 안내
- 목록 카드 전체를 상세 링크로(링크만 있는 카드의 바깥 링크는 상세에서 열기)
- 검증: 앱 테스트 88개, tsc·eslint. 이미지·링크·글만 결과물 상세 화면 확인, 다른 차시·잘못된 id·대문자 id·없는 글·없는 강의 404, 375px 넘침 없음
- 캡처: generated/worklog/GAL-detail/ (3장)

## GAL-03 좋아요 · 2026-11-20 · 노션: https://www.notion.so/41eabd06af5381f1b00dd77ee78e84a3

- app/courses/actions.ts setLike, components/gallery/LikeButton.tsx, 상세 페이지 연결, 목록 카드 ♥/♡ 표시
- 검증: 앱 테스트 88개, tsc·eslint. 실제 화면: 누르기(0→1) → 새로고침 유지 → 인기순 맨 위 → 취소(1→0) → 새로고침 유지
- 남은 것: 로그아웃 상태 로그인 안내는 샘플 강의가 준비 중이라 화면 확인 못 함(코드상 /login?next=상세주소). DB의 post_is_visible은 강의 공개 여부까지는 보지 않음 — 앱은 setLike에서 확인하지만 REST로 직접 넣으면 글 id를 알 때 좋아요가 가능(숫자만 바뀜)
- 캡처: generated/worklog/GAL-03/ (1장)

## GAL-04 댓글 · 2026-11-20 · 노션: https://www.notion.so/41eabd06af53813199b2e62abe29169e

- 첫 공개에 댓글 포함(사용자 결정). components/gallery/Comments.tsx, addComment·deleteComment, commentsForViewer, parseComment
- DB 202611200005: 댓글 닉네임 필수(정책), 하루 50개(BEFORE INSERT 트리거 + 사람별 잠금). 스토어 DB 테스트 77개, 실제 DB 적용
- 검증: 앱 테스트 89개, tsc·eslint. 실제 화면: 쓰기 → 목록·수 반영, 지우기, 301자 버튼 꺼짐, 목록 카드 💬 1, 375px 넘침 없음
- 샘플 댓글 1개 남김(2차시 구구단 출력기)
- 캡처: generated/worklog/GAL-04/ (1장)

## GAL-05 본인 수정·삭제 + 정리 작업 · 2026-11-20 · 노션: https://www.notion.so/41eabd06af5381058020f73eb6916097

- 고치기: app/courses/[slug]/[lesson]/posts/[postId]/edit, NewPostForm edit 모드, ImagePicker initial(기존 이미지는 빼도 바로 안 지움), lib/gallery/store updatePost
- 지우기: DeletePostButton → deletePost(delete_post RPC) → 차시 페이지 deleted=1 안내
- 정리 작업: lib/gallery/cleanup.ts, lib/gallery/cron.ts, app/api/cron/gallery-cleanup, vercel.json(매일 18:00 UTC), DB 202611200006(gallery_orphan_images, images GIN 색인) 실제 적용, 스토어 DB 테스트 79개
- 검증: 앱 테스트 90개, tsc·eslint. 실제 화면: 고치기(제목·링크 추가 저장) → 저장 안내, 테스트 결과물 올리고 지우기 → 안내·목록에서 사라짐, 지운 글 상세·고치기 404, 수정 중 이미지 빼고 취소해도 파일 그대로(200), 정리 주소 비밀값 없거나 틀리면 401
- 남은 것: SUPABASE_SERVICE_ROLE_KEY·CRON_SECRET이 아직 없어서 정리 작업 실제 실행은 못 함. Vercel 환경 변수 등록 후 1회 실행 확인 필요
- 캡처: generated/worklog/GAL-05/ (1장)

## GAL-07 한 차시 하루 3개 제한 · 2026-11-20 · 노션: https://www.notion.so/41eabd06af538176bab6f06f5e865eb7

- DB 202611200007 my_posts_today(실제 적용, 스토어 DB 테스트 81개). 앱: DAILY_POST_LIMIT·postsLeftToday, myPostsToday, 올리기 화면 남은 개수·다 쓰면 안내, 막혔을 때 메시지에 "지운 결과물도 세요"
- 검증: 앱 테스트 91개, tsc·eslint. 실제 화면: 2차시 "오늘 1개 더" → 3개째 올림 → 폼 대신 안내 → 테스트 결과물 지워도 계속 막힘
- 함께 처리(GAL-05 보완): 다른 계정 소유 테스트 결과물을 실제 DB에 넣고 관리자 화면에서 고치기·결과물 지우기 버튼 없음, 고치기 주소 404 확인 후 그 결과물 삭제
- 캡처: generated/worklog/GAL-07/ (1장), generated/worklog/GAL-05/02-other-user-post.jpg

## GAL-06 신고 → 자동 숨김 → 관리자 알림 · 2026-11-20 · 노션: https://www.notion.so/41eabd06af53810ca94ce6e6e7e9171a

- components/gallery/ReportButton.tsx(결과물·댓글), reportContent, parseReport·REPORT_REASONS, 관리자 첫 화면 신고 알림 패널(adminReportAlerts)
- DB 202611200008 admin_report_alerts(관리자 전용, 실제 적용, 스토어 DB 테스트 83개)
- 검증: 앱 테스트 92개, tsc·eslint. 실제 화면: 다른 계정 소유 테스트 결과물·댓글을 넣고 신고(개인정보 노출+내용, 스팸) → 접수 안내 → 관리자 패널 2건(1/3) → 결과물을 숨김 상태로 바꿔 "자동 숨김" 표시·맨 위 정렬 확인 → 테스트 데이터(신고 2·댓글 1·결과물 1) 삭제
- 3명 자동 숨김 자체는 계정이 2개뿐이라 DB 테스트로 확인
- 캡처: generated/worklog/GAL-06/ (2장)

## ADM-02 신고 처리 · 업로드 정지 · 2026-11-20 · 노션: https://www.notion.so/41eabd06af5381c4b4f7fa4e1b8ff9dd

- /admin/reports(app/admin/reports/page.tsx·ui.tsx·actions.ts), 관리자 첫 화면 "신고 처리하러 가기", 학생 화면 정지 안내(올리기·고치기·댓글), 이미지 올리기 403
- DB 202611200009 실제 적용, 스토어 DB 테스트 90개
- 검증: 앱 테스트 92개, tsc·eslint. 실제 화면: 테스트 신고 4건(숨겨진 결과물·댓글·결과물 2) → 다시 보이기·댓글 숨기기·문제없음·지우기 → DB 상태 확인(visible·hidden·visible·deleted, 열린 신고 0) → 글쓴이 7일 정지 → 정지 목록 → 풀기. 관리자 계정을 DB에서 잠깐 정지해 학생 화면 안내·이미지 403·좋아요는 됨 확인 후 해제. 테스트 데이터(신고 4·댓글 1·결과물 3) 삭제
- 캡처: generated/worklog/ADM-02/ (3장)

## GAL-검증 갤러리 권한 점검 · 2026-11-20 · 노션: https://www.notion.so/41eabd06af538198a5a6f47c4046f3c0

- 실제 DB(yuco-store-dev)에서 DO 블록 하나로 비회원·일반 학생·신고 3명을 흉내 내 21개 항목 확인, 마지막 예외로 전부 되돌림. 이후 강의 draft·결과물 visible/0·신고 0·사용자 2명 그대로인 것 확인
- 발견: 지금 있는 두 계정이 모두 admin 역할 → "다른 계정"으로 시험하면 관리자 권한이라 지우기·숨기기가 됨(정상). 일반 학생 확인은 임시 사용자로 함
- 로그아웃 HTTP 확인: 준비 중 강의 페이지 404, 이미지 올리기 401, 정리 작업 401, /admin/reports는 로그인으로
- 남은 것: GAL-검증b(공개 강의가 생기면 로그아웃 화면 눈으로 확인)
- 점검 스크립트: yuco-store/server/supabase/checks/gal_verify.sql

## LEGAL 법적 점검 태스크 추가 · 2026-11-20 · 노션: https://www.notion.so/41eabd06af538195b93cc42271e897fb

- 공통 점검표 ~/.claude/skills/project-workflow-log/references/legal-checklist.md (개인정보·약관·사용자 콘텐츠·판매·외부 자료·기타, 강의 판매 시 환불 안내 필수)
- ClassFlow docs/development-checklist.md 1-7 LEGAL-01~09, yuco-store TASKS.md LEGAL-03~05, ai-trend-researcher TASKS.md LEGAL-01
- 공통 규칙: ~/.claude/CLAUDE.md "프로덕트마다 법적 점검(LEGAL) 태스크를 넣는다", project-workflow-log SKILL.md 2-1단계

## LEGAL-04·05 가입 동의 · 만 14세 이상 · 약관·처리방침 초안 · 2026-11-20 · 노션: https://www.notion.so/41eabd06af5381f0a484d85145811ca7

- 만 14세 이상만 가입(사용자 결정). 닉네임 화면 필수 체크 3개 + /api/profile/nickname이 지금 판 동의가 없으면 세 가지 모두 받아야 저장
- DB 202611200010 user_consents·record_consents·has_consented·require_classflow_consent 트리거(P0005), 실제 적용, 스토어 DB 테스트 94개
- /terms·/privacy 초안(초안 표시, [확인 필요] 부분 남김), 푸터 링크, lib/legal/documents.ts 판 번호
- 가입 확인 게이트: 로그인 콜백·올리기·고치기·댓글 → signupState(닉네임+지금 판 동의)
- 검증: 앱 테스트 94개, tsc·eslint. 실제 화면: 동의 없는 관리자 계정이 올리기 → 동의 화면(체크 0, 버튼 꺼짐) → API 직접 호출(동의 없음·일부·문자열 true) 모두 400 → 모두 동의 후 저장 → 올리기 화면으로 복귀 → DB 3줄 기록, 375px 넘침 없음
- 캡처: generated/worklog/LEGAL-04-05/ (3장)

## LEGAL-07 탈퇴 · 2026-11-20 · 노션: https://www.notion.so/41eabd06af5381caacece88432f4c280

- DB 202611200011 delete_my_account(구매 기록 없으면 auth.users 삭제 → 연결 데이터 cascade, 있으면 ClassFlow 정보만), 스토어 DB 테스트 99개, 실제 적용
- /me/delete(설명 + "탈퇴합니다" 입력), /api/profile/delete(Origin·문구·로그인 → 내 이미지 삭제 → 함수 → 로그아웃), 마이페이지 링크, 약관·처리방침 탈퇴 문구
- 검증: 앱 테스트 95개, tsc·eslint. 실제 DB에서 임시 사용자 탈퇴 → auth.users·profiles·동의 0줄 확인 후 되돌림(사용자 2명 그대로). 로그아웃 상태 HTTP: 탈퇴 화면 → 로그인, 다른 Origin 403, 문구 틀림 400, 문구 맞음·로그인 없음 401
- 못 한 것: 브라우저 로그인 세션이 끝나 있어서 탈퇴 화면을 눈으로 확인하지 못함(LEGAL-07b)
- (보완) 다시 로그인한 뒤 탈퇴 화면 확인: 마이페이지 링크, 문구 비면·일부면 버튼 꺼짐·정확하면 켜짐, 로그인 상태 문구 틀림 400, 375px 넘침 없음. 실제 탈퇴는 누르지 않음. 캡처 generated/worklog/LEGAL-07/

## SHARE-01·02 차시 짧은 링크·QR · 2026-11-22 · 노션: https://www.notion.so/420abd06af5381c6a9b0f5939c9171da

- DB 202611220001 resolve_short_code(강의 볼 권한 그대로, 대소문자 무시), 실제 적용, 스토어 DB 테스트 102개
- /p/[코드] → 차시 갤러리 이동(없으면 404), /admin/share(강의·차시 QR 1024px PNG, 복사, 열어 보기, 짧은 코드 한 번에 만들기), 관리자 로그인 후 원래 화면으로 돌아오기
- 검증: 앱 테스트 97개, tsc·eslint. 화면: 앞글자 dp로 dp01~03 생성, /p/DP02 → 2차시 이동, 375px 넘침 없음. 로그아웃 /p/nope99·/p/BAD!!·/p/ab 404
- 못 한 것: 샘플 강의가 준비 중이라 QR 이미지·PNG 내려받기는 화면으로 못 봄(SHARE-02b)
- 캡처: generated/worklog/SHARE-01-02/ (3장)

## SHARE-03 공유 미리보기 OG 메타 · 2026-11-22 · 노션: https://www.notion.so/420abd06af5381048a6dee46b9884c0b

- lib/share/meta.ts(shareMetadata·plainSummary·pickShareImage·siteBase), 강의·차시·결과물 generateMetadata, 루트 metadataBase를 NEXT_PUBLIC_SITE_URL로
- 대표 이미지: 차시는 인기 결과물 첫 이미지 → 예시 이미지 → 표지 → 기본. 숨긴 글은 내용 안 실음. og:url에 ?key= 유지, 비공개는 noindex 유지
- 검증: 앱 테스트 101개(tests/share.test.mjs), tsc·eslint. 개발 서버 HTML에서 강의·1~3차시·결과물 og 메타 확인
- 못 한 것: 카카오 실제 미리보기(배포 필요, SHARE-03b). 결과물 이미지가 webp라 카카오 표시 여부 확인 필요
- 캡처: generated/worklog/SHARE-03/

## ADM-03 현황(가입자·차시별 결과물) · 2026-11-22 · 노션: https://www.notion.so/420abd06af5381e097fbca5e9dab709b

- DB 202611220002 admin_lesson_stats·admin_signup_stats·admin_signup_totals(관리자만, 42501), 실제 적용, 스토어 DB 테스트 106개
- 앱: lib/admin/stats.ts(groupByCourse·sumRecent·barPercent), adminStats(), /admin/stats, 관리자 첫 화면 ADM-03 카드 연결
- 검증: 앱 테스트 105개(tests/admin-stats.test.mjs), tsc·eslint. 화면 숫자 = DB 원본(지운 결과물 2개 제외), 375px 넘침 없음, 로그아웃 307 → 로그인
- 못 한 것: 유입 경로(SHARE-04)
- 375px 다시 확인(같은 날): 처음 캡처 실패는 크롬 창이 가려져 화면을 안 그리던 탓. 보이는 창에서 375px iframe으로 3장 캡처. 표 머리글이 "결과/물"처럼 끊겨서 whitespace-nowrap·차시 칸 min-w-[11rem]으로 고침
- 캡처: generated/worklog/ADM-03/

## SHARE-04 유입 경로 집계 · 2026-11-22 · 노션: https://www.notion.so/420abd06af53818b826ccfa8fbb70522

- DB 202611220003 link_visits·record_link_visit·admin_link_stats(차시·출처·시각만, 관리자 방문 제외, 1분 120번 제한), 실제 적용, 스토어 DB 테스트 113개
- 앱: lib/share/source.ts(detectSource·isBotAgent), shortLinkPath/Url에 from, /p/[code]에서 기록 후 이동, 공유 화면 QR from=qr·유튜브용·인프런용 복사, 현황에 유입 경로 칸
- 검증: 앱 테스트 109개, tsc·eslint. 관리자 /p/dp01?from=yt → 이동·기록 0건, 비회원 404. 확인용 기록 16개로 현황 숫자·375px 확인 후 삭제(0개)
- 못 한 것: 공개 강의가 없어 출처별 복사 버튼·실제 학생 방문은 못 봄(SHARE-04b)
- 캡처: generated/worklog/SHARE-04/

## HOME-01 메인 공개 강의·최근 결과물 · 2026-11-22~23 · 노션: https://www.notion.so/420abd06af53811e9cf0f1d8888b0e2f

- DB 202611220004 home_courses·home_recent_posts(공개 강의만, 보이는 결과물만), 실제 적용, 스토어 DB 테스트 118개
- 앱: 기존 메인 → components/home/HomeEntry.tsx, lib/home/store.ts(homeFeed), 새 app/page.tsx
- 검증: 앱 테스트 109개, tsc·eslint. 참여 코드 abc123 → /student/abc123, 공개 강의 없음 안내, 375px 넘침 없음
- 못 한 것: 공개 강의가 없어 카드가 채워진 화면 못 봄(HOME-01b). 레퍼런스 바로가기는 REF 이후
- 캡처: generated/worklog/HOME-01/

## 공개 강의 확인 HOME-01b·SHARE-04b·GAL-검증b · 2026-11-23 · 노션: https://www.notion.so/420abd06af5381159c2ce56d55e489f4

- 사용자 허락으로 dopamine-python을 잠깐 public → 확인 → draft로 되돌림(비회원 404 재확인)
- HOME-01b: 메인 강의 카드·최근 결과물 3개, 375px OK
- SHARE-04b: 로그아웃 방문 3건이 출처별로 기록, 카카오 로봇 제외. 기록 3건은 개발 DB에 남김
- GAL-검증b: 로그아웃 목록·상세 보기, 올리기·좋아요·신고·댓글 → 로그인
- 남은 것: SHARE-02b(크롬 관리자 로그인이 풀려 못 봄)
- 캡처: generated/worklog/PUBLIC-CHECK/
- SHARE-02b(같은 날 이어서): 사용자 재로그인 후 다시 잠깐 공개 → 공유 화면 QR 4개·출처별 주소, 현황 유입 경로 3건 확인 → 준비 중(404). 내려받기 파일·클립보드 내용은 자동화로 확인 못 함. 캡처 generated/worklog/SHARE-02b/

## 버전 계획 확정 · 2026-11-24 · 노션: https://www.notion.so/422abd06af5381cba226d63486c97476

- v0.9 운영 합치기 → v1.0 갤러리 첫 공개 → v1.1 타이머·음악 → v1.2 레퍼런스 → v1.3 목차 → v1.4 전자책 → v2.0 강사 SaaS
- 버전마다 유라님이 직접 확인 체크리스트로 확인하고 "통과"해야 다음 버전(사용자 결정)
- checklist에 "버전 계획" 표, USER_ACTIONS를 버전 순서로 다시 묶음
- v0.9 준비: master에 새 커밋 없음(그대로 합칠 수 있음), 앱 테스트 109개·tsc·next build 통과

## v0.9 운영 DB 준비 · 2026-11-25

- Supabase 무료 자리 확보: 사용자 허락으로 my-service(wsuhvkipovxagvfbfhgj) 정지
- 사용자가 classflow-prod(xytojvrpsksavwjfhwwh, Seoul) 생성(이름·지역은 제가 채움, 비밀번호는 사용자)
- yuco-store/server/supabase/migrations 23개를 순서대로 적용(seed.sql 개발용 상품은 넣지 않음). 0003 한 번 일시 오류 → 재시도 성공
- 개발과 비교: 표 17·RLS 17·정책 28·버킷 gallery(공개)·paid-content(비공개) 같음. 함수는 개발에만 rls_auto_enable(화면 설정이 만든 것) 1개 차이
- Vercel 실제 위치: yuco 팀 class-flow (처음에 다른 계정 팀이라고 잘못 안내했다가 바로잡음)
- 남은 것(사용자): Vercel 환경 변수, 도메인, Supabase URL 설정, 구글·네이버 공급자
- 2026-11-25 이어서: Vercel 환경 변수 7개(사용자 입력, 이름·환경 확인). 도메인 오타 class.yuniq-coding.sho → .shop 수정(사용자). yuniq-coding.shop은 rkdldk37 계정 yuniqcodings-projects 소유라 그 DNS에 CNAME class → cda93576bf3743df.vercel-dns-017.com, TXT _vercel(vc-domain-verify) 추가(사용자 허락). 8.8.8.8 조회 OK, Refresh 후 https://class.yuniq-coding.shop 200(아직 예전 master 버전)
- 2026-11-25: classflow-prod URL Configuration 확인 — Site URL https://class.yuniq-coding.shop, Redirect https://class.yuniq-coding.shop/auth/callback(사용자가 넣음). 앱은 로그인·Origin 검사를 NEXT_PUBLIC_SITE_URL 하나로 하므로 미리보기 주소에서는 로그인 불가 → 미리보기는 실시간 수업 확인용. Google·Naver 공급자는 아직 꺼짐
- 2026-11-25: 구글 — OAuth 클라이언트(Supabase 공용 로그인)에 리디렉션 URI https://xytojvrpsksavwjfhwwh.supabase.co/auth/v1/callback 추가(개발 주소 유지). classflow-prod Google 켜고 클라이언트 ID 입력(제가), secret은 사용자. 확인: Providers에 Google ENABLED, /auth/v1/authorize?provider=google → 302 accounts.google.com(같은 client_id). secret이 맞는지는 운영 배포 뒤 실제 로그인으로 확인(v0.9 체크리스트)
- 2026-11-25: 네이버 — `supabase functions deploy naver-userinfo --no-verify-jwt --remote=xytojvrpsksavwjfhwwh`(사용자가 네이버 진행 승인) → 토큰 없음·틀림 401 확인. 개발 DB custom:naver 설정(수동, authorize/token=nid.naver.com, userinfo=함수, jwks, client_id ymnZAV9mAO_FmPQsZKr0, 이메일 없는 사용자 허용 끔)을 읽기만 하고 운영에 같은 값 입력(저장 전). 브라우저 자동 입력이 Client ID·secret에 들어가 있어 지우고 바꿈. secret·만들기·네이버 콜백 추가는 사용자(developers.naver.com은 크롬 확장 안전 규칙으로 차단)
- 2026-11-25: 네이버 — 네이버 탭이 크롬 확장 안전 규칙에 막혀 사용자가 Callback URL 추가. classflow-prod custom:naver 다시 채움(만들 때는 Issuer URL 필수 → https://nid.naver.com), secret은 사용자, 만들기 클릭. 확인: Providers에 네이버 CUSTOM:NAVER OAUTH2 ENABLED, /auth/v1/authorize?provider=custom:naver → 302 nid.naver.com(client_id ymnZ…, PKCE). 실제 로그인은 운영 배포 뒤 체크리스트에서

## v0.9 운영 배포 · 2026-11-25

- GitHub 권한(YuniqCoding 협업자) 받고 feature/course-gallery 푸시 → 미리보기 Ready. 미리보기에선 실시간 수업이 `ENOENT mkdir /var/task/.classflow` — Upstash Redis 키가 Production 전용이라 파일 저장으로 떨어짐(코드 문제 아님, 브랜치는 lib/live·api/live·강사/학생 화면 변경 0줄)
- 사용자 결정 "운영에 합치기" → master 빨리감기(f9be9f9..5ac3575), Vercel Production Ready
- 운영 class.yuniq-coding.shop 강사·학생 두 탭: 샘플 수업 열기(61장), 학생 입장, 슬라이드 따라가기(2·20장. "3장"은 잘못 적은 것 — "다음"을 두 번 눌렀는데 2장에 있었음), 퀴즈 응답 집계, 판서 동기화, 자동 백업 OK. 처음 11MB PDF 불러올 때 시간 초과·백업 실패 1번 뒤 회복
- 채팅만 연결 실패: Lightsail 채팅 서버 CHAT_ALLOWED_ORIGINS가 옛 주소만 허용(새 주소 403). 사용자 승인 → AWS 로그인(사용자) → 브라우저 SSH로 ~/classflow-chat-source/chat-server/compose.yaml 백업(compose.yaml.bak-20261125) 후 새 주소 추가, chat 컨테이너만 다시 띄움(DB·gateway 그대로). 새·옛 주소 모두 200, 학생 → 강사 메시지 확인
- 저장소 compose.yaml도 같은 줄로 커밋(21d612e), master·브랜치 푸시, 태그 v0.9
- 운영 DB 테스트 흔적: 수업 세션 1uuxkf(샘플)·채팅 메시지 1개
- 남은 것: 유라님 v0.9 직접 확인(운영 구글·네이버 실제 로그인 포함), 첫 로그인 뒤 운영 계정에 관리자 역할 넣기

## MYROOM-00 참여한 수업 브라우저 기록 · 2026-11-25

- 사용자 질문으로 비로그인 범위 정리: 실시간 수업·강의 보기는 로그인 없이, 갤러리 올리기·좋아요·댓글·신고·마이페이지·관리자는 로그인(운영 /me·/admin 307 확인). 마이페이지에는 아직 참여 기록이 없음
- 결정: 로그아웃으로 참여한 학생도 나중에 찾을 수 있게 지금부터 브라우저에 참여 기록을 남김(v1.5 「내 강의실」 제안: 입장 안내·브라우저 기록 가져오기·코드로 자료 추가·수업별 로그인 필수)
- `lib/live/joined.ts`(recordJoin·parseJoined, 200개·식별자 20개 제한), `components/StudentView.tsx`에서 슬라이드가 있는 수업만 기록. 서버 전송 없음
- 검증: 앱 테스트 112개(새 3개)·tsc·eslint·next build 통과. 커밋 a237866 → master 배포 → 운영 학생 화면에서 classflow:joined 저장, 없는 코드 zz1234는 안 남음
- 상단 로그인 버튼은 범위 정리 뒤로 보류 중

## HEADER-LOGIN 상단 바 로그인 버튼 · 2026-11-25 · 노션: https://www.notion.so/423abd06af5381048853c8a04343e62f

- /api/auth/status + components/HeaderAccount.tsx, AppHeader 오른쪽. /teacher·/student·/login·/auth에선 숨김
- 테스트 113·tsc·eslint·build 통과, 커밋 14dded9 → 운영. 로그아웃 상태 status 응답·PC·375px(넘침 없음)·학생 화면 숨김 확인. 캡처 generated/worklog/2026-11-25/HEADER-LOGIN/
- 로그인 뒤 마이페이지·관리자 표시는 사용자 첫 로그인 때 확인
- 2026-11-26 이어서: 사용자 결정으로 모든 화면에 표시(로그인·auth 화면만 제외). 학생 수업 화면에선 마이페이지·관리자 새 탭(rel=noopener), 로그인은 같은 탭 + next로 복귀(새 탭이면 응답자 식별자가 새로 생겨 한 학생이 둘로 셈). 테스트 114·tsc·eslint·build, 커밋 addb3c9 → 운영 강사·학생 화면에 「로그인」(next=/student/1uuxkf, /teacher/1uuxkf) 확인. 새 탭 동작은 로그인 뒤 확인

## 운영 관리자 지정 · 2026-11-27

- 사용자가 운영 상단 「로그인」으로 구글 첫 로그인(닉네임·동의 완료). 운영 DB auth.users 1명(google) 확인(이메일은 가려서 조회)
- `update public.profiles set roles = roles ∪ {admin}` (id 4a43c9fb…) → roles admin·student
- 확인: /api/auth/status {signedIn:true, admin:true}, 상단 「관리자」·「마이페이지」, /admin 열림(최유라님), 학생 수업 화면에서 두 링크 target=_blank rel=noopener
- 구글 운영 로그인 실제 동작 확인됨(v0.9 체크리스트 항목). 네이버는 아직

## 네이버 로그인 서비스 URL 수정 · 2026-11-29

- 증상: 운영에서 네이버 로그인 시 "개발자센터에 등록되지 않은 사이트"(disp_stat=208). 출발 주소(Referer)별 재현: 운영 거절, 127.0.0.1:3311 통과
- 사용자가 네이버 앱 ymnZAV9mAO_FmPQsZKr0 서비스 URL을 https://class.yuniq-coding.shop 로 변경
- 다시 검사: class.yuniq-coding.shop·yuniq-coding.shop 통과, 127.0.0.1:3311은 이제 208(로컬 네이버 로그인 안 됨, 로컬은 구글 사용)
- 사용자 네이버 실제 로그인 성공: 운영 DB 계정 custom:naver 생성, 닉네임·동의 3건, roles student

## LIVE-NEXT 슬라이드 빠르게 넘기기 · 2026-11-29 · 노션 기능 페이지 "LIVE-NEXT"

- 원인: go()가 응답 전 currentSlide에 +1 → 빠른 클릭이 같은 장을 반복 전송(로컬 재현 2,2,2)
- lib/live/pendingSlide.ts + client.targetSlide(), TeacherView go()가 목표 장 기준으로 계산
- 로컬(응답 0.6초 지연) 다음×3, 다음×2+이전, 방향키×3, 전송 실패, 마지막 장, 학생 동기화 확인. 테스트 116·tsc·eslint·build 통과
- 사용자 승인 → master 8b60574 배포(Vercel success). 운영 1uuxkf: 다음×3 20→23장(21·22·23 전송), 발표 모드 다음×3 23→26장, 학생 26장

## v0.9 통과 · 2026-11-29

- 사용자 "통과". 다음은 v1.0(갤러리 첫 공개)
- 운영 DB 강의 1개(test1, 차시 1, 공개 범위 unlisted=링크 공개). 준비 중이 아니라 링크 공개라 열쇠 있는 링크로는 열림 → 사용자에게 알림

## LEGAL 약관·처리방침 빈칸 1차 반영 · 2026-11-29

- 사용자 결정: 유코스토어와 같은 사업자(주소 제외), 새 공개용 이메일, 신고 3일 숨김·7일 답변, 보관 신고 1년·수업 1년
- 코드 대조로 처리방침 누락 보완: 채팅·실습 제출물·브라우저 저장소, Upstash·AWS·Vercel Blob·Anthropic
- 판 2026-11-29-draft(배포하면 다시 동의 받음). 테스트 116·tsc·eslint·build 통과. 운영 배포 전
- 남은 빈칸: 공개용 이메일, 시행일, 국외 이전·저장 위치, 백업 기간, 책임 제한, 만 14세 미만 실시간 참여. 새 작업 LEGAL-10·11
- 2026-11-29 이어서: 공개 이메일을 약관 2곳·처리방침 2곳에 반영(로컬 커밋 3b86e04). 저장소가 공개라서 푸시·배포 전 사용자 확인 대기. 이력의 키 패턴 검사 0건(주요 패턴만)
- 2026-11-30: 사용자 "이대로 배포" → master a7697e6 배포 success. 운영 /terms·/privacy 판 2026-11-29-draft, 이메일·초안 안내 표시 확인(처리방침은 배포 직후 잠깐 옛 판이 보였다가 바뀜). 다시 동의 화면은 로그인 상태에서 아직 확인 안 함

## 게임 요소 버전 계획 · 2026-11-30 · 노션: https://app.notion.com/p/428abd06af5381a58979fcf89d04a356

- 사용자 확정: 참여 중심 점수, 2배·3배 역전, 캐릭터 프로필, 실시간 뽑기권 + 캐릭터 포인트, 온라인 캐릭터 컬렉션
- v1.1에 참여 랭킹, v1.1b 온라인 캐릭터 신설(기존 번호 유지), v1.5에 실시간 포인트. GAME-01~10, LEGAL-12 추가. 코드는 바꾸지 않음
- 2026-11-30 캐릭터 시안: 코덱스 이미지 생성으로 페르소나 6명(소담·하이·이든·코디·루미·데이), 동작 GIF 6개, 걷기 앞·뒤·좌·우 GIF 24개(4프레임, 320px 투명), 오피스 시범 GIF. generated/characters/2026-11-30(git 제외), 만드는 스크립트 mkgif.py·mkwalk.py. 사이트에는 넣지 않음
- 2026-11-30 사용자 확정: 페르소나 6명을 클래스플로우 기본 캐릭터로(GAME-04)
- 2026-11-30 크리스마스 의상: 첫 시안(옷 3벌을 6명에게 공통 적용)은 사용자 지적으로 폐기. 캐릭터별 전용 의상 12벌(xmas-unique-A·B) 새로 생성, 사이트에는 넣지 않음
- 2026-11-30 크리스마스 의상 시밀러룩 v1(xmas-series-v1.png): 사용자 기준 "시리즈처럼 비슷하되 디테일이 다르게". 정지 그림, 사이트 미반영
- 2026-11-30 크리스마스 시밀러룩 사용자 확정. 동작 GIF 6·걷기 GIF 24 제작(generated/characters/2026-11-30/gif/xmas). 기본 걷기 뒷모습도 두 프레임이 같은 발이던 오류를 고쳐 다시 묶음
- 2026-11-30 사용자 결정: 기본 모습은 무지 티셔츠·액세서리 없음, 가입 때 6명 중 랜덤 1명, 등급제, 컬렉션(오피스·중세·판타지 등), 100명 규모 이후 계속 추가, 포인트 상점, 시즌 한정 의상 → GAME-12~15. 100명 명단(48·30·18·4) 작성, 그림은 시작 6명만
- 2026-11-30 사용자 확정: 포인트 하나(학습+결제)로 정해진 값 구매, 랜덤 뽑기는 학습으로만 얻는 알, 마스터는 목표 달성, 하루 한도·중복 적립 방지 → GAME-16~19·LEGAL-13
- 2026-11-30 사용자: "아까 그 기본모습은 좋아" → 최신 base-tee-v2(체형 구분) 확정으로 기록. 캐릭터별 얻는 방법 100명 CSV·노션(GAME-20)
- 2026-11-30 정정: 기본 모습 v2(장신) 확정은 잘못 이해한 것. 2등신 유지, v2 그림은 unused-v2로 옮김. 모든 캐릭터 처음은 기본 의상(GAME-22), 획득 카드 100명 원고(GAME-21)
- 2026-11-30 사용자 확정: 캐릭터 그림체·비율은 base-tee-v2b(코디·루미 그림)를 STYLE.png로 저장하고 그대로만. 앞의 2등신 결정은 이 결정으로 바뀜
- 2026-11-30 사용자: 다리는 크리스마스 시밀러룩 길이로(LEGS.png). STYLE-short.png 제작(그림체 그대로, 다리 짧게), 확인 대기. 유코는 사용자 얼굴을 닮게: 사진은 외부 도구에 올리지 않고 특징을 글로 전달, 시안 yuko-v2 3종
- 2026-11-30 캐릭터 100명 기본 의상 그림 완성(시작 6 + 90 + 마스터 4). 마스터만 다리 27%, 나머지 약 22%(묶음 12는 19%로 짧음). 나이 99명(아르카는 AI라 없음). 사이트 미반영
- 2026-11-30 사용자 "이대로 확정": 캐릭터 100명 기본 의상. 보관 generated/characters/confirmed-base-2026-11-30(SHA256SUMS). 이후 이 그림은 바꾸지 않음

## LEGAL-10a 보관 기간 점검 · 2026-11-30

- 수업을 연 날이 저장돼 있지 않아 마지막으로 바뀐 날 기준. 처리방침 초안의 "수업을 연 날부터 1년"과 달라 문구를 맞춰야 함
- 백업 화면이 "자동 만료 없음"인 점, 채팅·PPT 원본은 아직 안 셈
- 로컬 저장소 55개 수업으로 실행: 만료 0. 개발 DB 적용은 접속 불가로 대기

## AUTH-옛주소 로그인 이동 · 2026-11-30

- 증상: class-flow-fawn.vercel.app 에서 구글 로그인 시 403 "사이트에서 다시 시도해주세요."
- 원인: OAuth 출처 검사가 NEXT_PUBLIC_SITE_URL(class.yuniq-coding.shop)만 허용하는데 옛 주소에도 로그인 버튼이 있음
- 수정: proxy.ts 가 옛 주소의 /login 만 새 주소로 307 이동(next 유지, /teacher 로 돌아가는 next 는 제거). 수업 화면은 강사 권한이 주소별 localStorage 라 옮기지 않음
- LEGAL-10a 운영 배포: 운영 DB 202611300001 적용, 다른 작업의 master 커밋(bbf0d5b) 합침. 첫 배포에서 점검 화면 504(백업을 하나씩 모두 읽음) → 필요할 때만·12개씩 읽기로 고쳐 2b152ee 재배포. 운영 결과: 수업 168, 만료 0, 처리한 신고 0
- GAME 마이페이지 캐릭터 화면 시안: `generated/characters/mypage/my-characters.html`(git 제외, 사이트 코드 아님), 컬렉션 배경 7종 `generated/characters/style/bg`. PC 1180·휴대폰 375 폭 확인. 확정 그림은 정지 그림이라 통통 튀며 이동하는 것으로 걷기를 대신함
- GAME-25 마이페이지 캐릭터 화면 구성과 GAME-24 배경 7종 사용자 확정(2026-11-30), `generated/characters/confirmed-mypage-2026-11-30` 보관
- GAME-25a 내 캐릭터 관리자 미리보기(`app/me/characters`, `components/characters`, `lib/characters`, DB 202611300002): 코드·검증 끝, 운영 적용 전
- GAME-25a 운영 반영: DB 202611300002, characters 버킷 108개(크기 일치), master 06377ea success. 관리자 계정에서 7개 탭 그림 모두 확인, 비로그인 307 로그인 이동, 공개 주소 400. 일반 회원 로그인 화면은 DB 테스트로만 확인
- GAME-26 집어 들기 유코 시안: generated/characters/held(시트·GIF·webp·pickup.html·mkheld.py), 실제 끌기 확인, 사이트 미적용
- GAME-26 집기 100명 시트 25장과 화면 코드(끌면 집기, 누르면 카드), 로컬 동작 확인. 운영 미배포
- GAME-30 카드 영상 재생 코드와 토리 1차 영상(Kling 3.0 5초 1080p, 7.5크레딧, 사용자 약관 동의 승인). 로컬 카드에서 재생 확인, 그림체가 흔들려 운영에는 올리지 않음
- GAME-30 토리 2차 영상: 시작=끝 프레임 + 작은 동작, 10장면 비교에서 그림체 유지. 누적 15크레딧
- GAME-30 오피스 15명 카드 영상 첫 장면 그림 완성(video/first), 영상 생성 전
- GAME-30 오피스 16명 카드 영상 완성(Kling 3.0, 시작=끝 프레임). 15개 112.5크레딧, 운영 미배포
- GAME-26·30 운영 반영: DB 202611300003, 파일 216개(크기 일치), cd4ca8f 배포 뒤 hover 네모 선 발견 → cf1efdc 재배포·확인. 휴대폰 실기기·일반 회원 로그인 미확인
- GAME-27 걷기 유코 A(모두 그림)/B(부위별) 비교 시안, A 추천, 사용자 확인 대기
- GAME-27 옆 걷기 100명 그림과 화면 코드(통통 튀기 대체), 로컬 PC·휴대폰 폭 확인. 운영 미배포
- 2026-12-01 GAME-27 옆 걷기 운영 반영: w 100개(8,657,218바이트 일치), 789474c 배포 success, 관리자 계정 7개 탭 걷기·뒤집기 확인, 비로그인 307·공개 주소 400. 휴대폰 실기기·일반 회원 로그인 미확인
- 2026-12-01 GAME-29 가입 첫 알·컬렉션 열기 코드 완료(DB 135·앱 132·빌드, 임시 화면 PC·375폭·실패 재시도). 힉스필드 7.5크레딧. 운영 DB·그림·배포 안 함
- 2026-12-01 GAME-29 운영 반영: DB 202612010001, egg 2개(크기 일치), 81f55f7→34403be 배포. 관리자 계정에서 알 열기·동시 요청 5번 같은 결과·컬렉션 열림 확인 뒤 시험 기록 초기화. 비로그인 401·307·공개 주소 400. 휴대폰 실기기·일반 회원 미확인
- 2026-12-01 GAME-28·32 쪽지 깜짝 선물·의상 갈아입기·헤더 알림 코드 완료(DB 144·앱 135·빌드, 임시 화면 PC·375). 의상 6벌 다시 그림. 카드 영상 빈 화면 고침. 운영 미배포
- 2026-12-01 GAME-28·32·33 운영 반영: DB 202612010002, 의상 6개(181,198바이트 일치), b81dcf2→9191344→4c5e8a7. 알→쪽지→선물→옷장 갈아입기·새로고침 유지 확인 뒤 시험 기록 초기화. 갈아입기가 느리던 것 즉시 반영으로 고침. 비로그인 401·400. 휴대폰 실기기·일반 회원 미확인
- 2026-12-01 GAME-28 의상 걷기·집기 12개 운영 업로드(1,308,682바이트 일치), 관리자 계정에서 코디 걷기·집기 전환 확인 뒤 시험 기록 초기화. 옷장 화살표 90836d6 배포
- 2026-12-01 관리자 미리보기 100명 모두 보유로 변경(사용자 요청)
- 2026-12-01 관리자 미리보기 100명(ef67130) 운영 확인. GAME-31 마을 코드 완료: 실시간 시험 10·앱 139·빌드, 로컬 실제 서버에 9명 띄워 걷기·말·감정·집중·응원·조이스틱 확인. 운영 미배포
- 2026-12-01 Lightsail 채팅 서버 교체(백업 ~/bak-20261201, 이미지 classflow-chat:before-20261201), 마을·대본 창 운영 확인. 첫 Vercel 배포 1회 실패(원인 미확인) 뒤 재시도 성공. 보안 점검·수정(서브에이전트 3), DB 150·앱 161·빌드·수업 화면 로컬 확인. 운영 DB 202612010003은 미적용
- 2026-12-01 운영 반영: DB 202612010003(권한·트리거 확인), 그림(w·h·wf·wb·space·xmas2026·roster 크기 일치, 피부색 보정 127개, 깨진 파일 0), 8887bd7→9314976 배포 success. preferredRegion이 무시되어(Next 폐지 예정) vercel.json functions.regions로 서울 지정, /space 2.8초→0.14~0.2초(관리자 세션, x-vercel-id icn1::icn1). 관리자 계정에서 유코 크리스마스 의상·뒤로 걷기·트리·마이페이지 확인. 수업 중인 화면의 채팅·퀴즈는 운영에서 미확인, 휴대폰 실기기 미확인. 대표 미설정 때 내 캐릭터 표시(소담)와 입장(유코)이 달라 고침
- 2026-12-01 GAME-37 강아지 NPC·마을 안내 코드 완료(DB 153·앱 163, 로컬 실제 서버에서 미션 5개·대화·건너뛰기·다시 보기·휴대폰 폭). 운영 미배포. 스택 수용 인원 조사(읽기 전용): 무료 가정 시 수업 동시 30명 월 6회, 요금제 화면은 미확인
- 2026-12-01 GAME-37 운영 반영: DB 202612010004(권한·RLS 확인), npc 6개·roster 크기 일치, dfe62c1 배포 success. 관리자 계정에서 NPC·대화·진행 저장(새로고침 뒤 이어짐) 확인, 비로그인 401·없는 일 400. 시험으로 관리자 안내 2단계까지 기록됨. docs/capacity.md 추가
- 2026-12-01 OPS-04 수업 호출 줄이기 코드 완료(채팅 서버 15·앱 165, 로컬: 조용할 때 25초 1회·넘김 0.05~0.26초·서버 꺼짐 때 2.4초). 운영 미배포. OPS-05 이전 기준, GAME-38 컬렉션 순서 제안
- 2026-12-01 OPS-04 운영 반영: 접속 0명일 때 Lightsail 채팅 컨테이너 교체(백업 ~/bak-20261201b, 이미지 classflow-chat:before-20261201b, 파일 해시 일치) → 0ddea82 배포 success. 운영 시험 수업(zzbell133046, 샘플)에서 조용할 때 25초 1번, 넘김 1번에 호출 1번, 저장 뒤 0~0.8초, 위조 알림 403, 마을 입장 정상. 실제 여러 학생·휴대폰·채팅 대화는 미확인
- 2026-12-01 ONB-01 내 캐릭터 첫 안내 코드 완료(앱 168, 로컬 PC 1200·휴대폰 375, 건너뛰기·다시 보기·이 브라우저 기억). 운영 미배포
- 2026-12-01 ONB-01 운영 반영: e96e2a1 배포 success, 관리자 계정에서 안내 끝까지·다시 보기·가입 첫날 화면 확인. 노션을 기능 하나당 페이지 하나로 정리
- 2026-12-01 GAME-40 마을 안에서 내 모습 바꾸기 코드 완료(채팅 서버 16·앱 168, 로컬 두 사람 접속에서 닉네임·캐릭터·의상 변경이 상대에게 전달, 휴대폰 375 확인). 운영 미배포
- 2026-12-01 GAME-40 운영 반영: Lightsail 채팅 컨테이너 교체(백업 ~/bak-20261201c, 이미지 classflow-chat:before-20261201c, 해시 일치, 접속은 작업 PC 크롬 1개뿐), 70f0196 배포 success, 비로그인 closet 401. 관리자 계정으로 녹스→잭→녹스 변경·저장 확인(안내 마지막 단계도 완료로 기록됨). GAME-41 강의별 비밀번호 공간 제안
- 2026-12-01 GAME-39(걷는 캐릭터·숨기기·집기), HOME-04(헤더 프로필), GAME-42(마을 라이브 강의 목록·강의 ↔ 마을) 코드 완료. 앱 174·빌드 통과, 로컬 PC·휴대폰 확인. 운영 미배포. GAME-35 시안 v3 확정, 영상 첫 장면 제작 중
- 2026-12-01 GAME-43 캐릭터 16명 대사 음성 1차(ElevenLabs v3, 4.8크레딧), 10초 영상 첫 장면 16장(크레딧 없음). 받아쓰기 점검에서 코디·태오·토리 발음 의심 자리 있음
- 2026-12-01 GAME-43 대사 2차: ElevenLabs v4·안정성 23%·감정 태그, 나이에 맞게 8명 재배역, 16명 완성(시험 1.4 + 6.9크레딧). 청취 확인 대기
- 2026-12-01 GAME-43 대사 2차 사용자 확정, voice-confirmed에 보관
- 2026-12-01 GAME-35·43 토리 10초 소개 영상 시험(Kling 3.0 1080p, 15크레딧, 사용자 승인): 얼굴·의상 유지, 7~8.5초에 봉투 한 장 사라졌다 돌아옴. 관리자 옷장 미리보기에 크리스마스 7·직업 16벌(직업 그림 `site/job/stand`, 운영 저장소 업로드 필요), 앱 174 통과, 운영 미배포
- 2026-12-01 GAME-35(관리자 옷장)·39·42·HOME-04 운영 반영: 직업 의상 16장(458,028바이트 일치), 12dd38d 배포 success. 관리자 계정에서 옷장 3벌·헤더 프로필·걷는 캐릭터·마을 라이브 목록(1uuxkf) 확인, 비로그인 401. 일반 학생·휴대폰 실기기 미확인. 이어서 캐릭터 호버 테두리 제거와 얻지 못한 의상 그림자 코드 완료(앱 174·타입·린트, 로컬 화면 확인), 운영 미배포. 토리 목소리 Archie로 교체
- 2026-12-01 의상 값 100포인트 확정(GAME-14·35), 옷장 그림자 문구 반영. 운영 미배포
- 2026-12-01 f372882 운영 배포 success(캐릭터 호버 테두리 제거, 못 얻은 의상 그림자, 의상 100포인트 문구), 운영 CSS 적용 확인. 오피스 10초 소개 영상 15개 생성(225크레딧, 잔액 811), 16개 모두 처음·끝 장면 이어짐(차이 1.0 안팎), 목소리 합침. 소담 4~6초 손가락 검게 나와 재제작 승인 대기
- 2026-12-01 GAME-43 카드 영상(v2)·목소리 버튼·자막·처음 한 번 자동 소리, GAME-39 학생 전체 화면 걷기, GAME-42 버튼 이름(공개 강의/비공개 강의) 코드 완료: 앱 시험·타입·린트·빌드, 로컬 PC 1280·휴대폰 375 확인. 소담 영상 재제작(15크레딧). 운영 미배포
- 2026-12-01 40c470f 운영 배포 success: 카드 영상·목소리(v2 16개 일치), 전체 화면 걷기, 공개/비공개 강의 버튼. 관리자 계정에서 토리 카드 소리·자막 확인. 전체 화면·버튼은 운영 화면 미확인
- 2026-12-01 마을 닉네임 저장 버그(동의 확인란 없음)·관리자 «유코» 닉네임·채팅 이름을 프로필 닉네임으로·엔터 전송·마을 테두리 코드 완료: 앱 176·빌드, 로컬 확인. 운영 미배포
- 2026-12-01 카드 영상 준비 전 불러오는 중 표시(앱·빌드, 느린 영상으로 로컬 확인), 마스터 직업 의상 시안 시작. 운영 미배포
- 2026-12-01 3b1979c 운영 배포 success(마을 닉네임·테두리, 채팅 이름·엔터, 카드 로딩). 강사 화면 공개 강의 버튼·채팅 엔터 안내 확인, 닉네임 저장·채팅 이름은 운영 미확인
- 2026-12-01 GAME-46 여는 스위치(DB 202612010005, /admin/game), GAME-43 카드 열 때마다 소리 코드 완료: DB 158·앱 176·빌드. 운영 미배포, DB 미적용
- 2026-12-01 운영 DB 202612010005 적용(닫힘, 권한·RLS·저장소 정책 확인) → 9cce365 배포 success. 비로그인 401, 관리자 화면 /admin/game 닫힘 표시, 관리자 그림·카드 소리(두 번 연속 열기) 확인. 일반 회원 화면 미확인
- 2026-12-01 의상을 입어도 같은 소개 영상이 나오게(사용자 요청, 앱 176), 운영 미배포. 그림 작업은 코덱스 연결이 막혀 명령줄로 전환, 유코 빨간 슬랙스 투피스 1차 시안 job/master/097.png
- 2026-12-01 그림 제작 중단: 코덱스 연결(MCP) 무응답, 명령줄 실행은 에이전트 권한 검사에서 거부. 사용자 허락 대기
- 2026-12-01 ADM-04 관리자 가입자 목록 코드 완료(DB 202612010006, DB 161·앱 177·빌드). 실제 화면은 로그인이 필요해 운영에서 확인 예정. 운영 미배포·DB 미적용
- 2026-12-01 운영 DB 202612010006 적용(비회원 실행 불가) → 9d03bef 배포 success. 가입자 화면(계정 3개, 이메일 모두 가림)·크리스마스 코디 영상 소리 확인
- 2026-12-01 신고된 계정 이용 정지(DB 202612010007)·발자국 자리 코드 완료: DB 163·앱 177·빌드. 운영 미배포·DB 미적용. 유코 직업 의상 2차 확정
- 2026-12-01 운영 DB 202612010007 적용 → cc4bf34 배포 success. 가입자 화면의 신고·이용 정지 칸, 신고된 사람 보기, 마이페이지 발자국 확인. 실제 정지 버튼은 누르지 않음
- 2026-12-01 마스터 4명 직업 의상 확정, 동작(앉기·걷기 옆앞뒤·집기) 제작 목록에 추가
- 2026-12-01 여는 스위치가 안 바뀌던 원인: 운영 API의 safeupdate가 where 없는 update를 막음. DB 202612010008로 고침(DB 165), 운영 DB 적용·함수와 권한 확인
- 2026-12-01 회원에게 여는 스위치 실제 작동 확인(일반 회원 첫 알 뽑기 성공). 크리스마스 쪽지는 12월 가입자만이라 11-30 가입 계정에는 오지 않음(설계대로, 대상 변경 여부 확인 대기). 첫 알 뒤 헤더 프로필 바로 바뀌게 고침, 운영 미배포
- 2026-12-01 GAME-28 쪽지 대상을 12월에 첫 알을 연 회원 모두로(사용자 결정): DB 202612010009·안내 문구, DB 167·앱 177·빌드. 운영 미적용
- 2026-12-01 운영 DB 202612010009 적용 → bf533ba 배포 success. 알림 문구 확인. 회원 스위치는 열림 상태(사용자가 엶). 회원 계정 쪽지·헤더 프로필 실제 화면은 미확인
- 2026-12-01 GAME-46 끄면 점검 중 안내(DB 202612010010): DB 169·앱 178·빌드, 로컬 화면 확인. 운영 미적용
- 2026-12-01 운영 DB 202612010010 적용 → 4b79897 배포 success. 관리자 화면 열림 표시·내 캐릭터 정상, 비로그인 401. 회원의 점검 중 화면은 운영에서 미확인(열려 있음)
- 2026-12-01 GAME-47 마을 확대·축소 코드 완료(앱 179·빌드, 로컬 서버에서 휠·버튼·휴대폰 폭). 두 손가락은 실기기 미확인. 운영 미배포
- 2026-12-01 GAME-47 875d1af 운영 배포 success, 마을에서 스크롤 축소·원래 크기 확인. 마을에 회원 2명이 함께 들어와 있고 크리스마스 의상도 보임
- 2026-12-01 GAME-48 마을 대화창 기본 켜짐, ONB-03 가입 직후 마이페이지 안내 코드 완료(앱 181·빌드, 로컬 화면). 운영 미배포. 오피스 동작·앉기 그림 26장 생성 끝(자르기 전)
- 2026-12-01 ONB-01 안내 테두리를 노란색에서 빨간색(4px)으로. 운영 미배포
- 2026-12-01 477be76 운영 배포 success. 마을 대화창 기본 켜짐·빨간 안내 테두리 확인, 관리자(알 연 사람)에게는 말풍선 없음(egg false). 실제 신규 회원 화면은 미확인
- 2026-12-01 ONB-01 빨간 테두리 4px→7px, 깜빡일 때 덜 옅어지게(사용자 요청). 운영 미배포
- 2026-12-01 7188789 운영 배포 success, 내 캐릭터 안내 테두리 7px 확인(휴대폰 미확인)
- 2026-12-01 GAME-44·35 그림 자르기 완료: 직업 의상 20명 걷기(옆·앞·뒤)·집기·앉기, 기본 앉기 17·크리스마스 앉기 7(눈 깜빡임). 마을에서 앉을 때 자리까지 못 가던 것·벤치 높이 고침(앱 182·빌드, 로컬 마을 벤치 확인). 저장소 업로드·운영 배포 전
- 2026-12-01 앉기 그림 144장 저장소 업로드(용량 합 일치), 3748c5d 운영 배포(Vercel success, 마을 화면은 미확인). 의자 자리에서만 앉은 그림을 쓰고 돗자리·바닥은 서 있는 그림. 의자 앞모습 시안 review/seat-mock.png, 사용자 선택 대기. 바닥 앉기 그림은 아직 만들지 않음
- 2026-12-01 GAME-44 책상 A(뒤에 앉기) 적용: 낮은 책상·앞모습 의자·카페 의자, 의자를 앞으로 당김, 집중 표시 짧게(앱 182·빌드, 로컬 마을 확인). 새 그림 4장 업로드·운영 배포 전. 바닥 앉기 시안 4명(floor/out/base-1-sit.png) 확인 대기
- 2026-12-01 의자·책상 그림 4장 업로드(크기 일치), cc4958c 운영 배포 success. 운영 마을에서 책상 12·의자 24·카페 의자 12·탁자 6 표시, 앉은 그림 주소 확인. 바닥 앉기 그림 제작 시작(floor/run.py)
- 2026-12-01 AUTH-05n-pub 네이버 검수 제출 PDF 준비. 개발자센터는 크롬 확장 안전 규칙에 막혀 사용자가 제출. 프로필 사진 권한은 쓰는 곳이 없어 해제 권고
- 2026-12-01 GAME-44 바닥 앉기 44벌 완성·연결(돗자리·자리 없는 바닥), 앱 182·빌드, 로컬 마을 돗자리 확인. 그림 업로드·운영 배포 전
- 2026-12-01 바닥 앉기 44장 업로드(3,043,620바이트 일치), 8100e55 운영 배포 success. 운영에서 앉은 그림·바닥 그림 주소 200 확인, 실제로 앉아 보지는 않음
- 2026-12-01 GAME-38 화면 이름을 레벨·발자국으로(포인트 없앰, 값 숫자는 그대로). 앱 182·빌드. 운영 미배포
- 2026-12-01 86a05cc 운영 배포 success, 내 캐릭터·마이페이지에서 레벨·발자국 확인, 포인트 글자 없음. 네이버 검수 화면: 이메일(필수)·회원이름(추가)·닉네임(추가) → 회원이름은 화면에 쓰지 않아 해제 권고
- 2026-12-01 GAME-35 마을 내 모습·옷장·수업 화면에서 직업 의상 20벌 선택(관리자는 바로 입음, 회원은 잠김 «발자국 100»). DB 202612010011(한 번에 한 벌) 시험 171, 앱 183·빌드. 운영 DB·배포 전. 017~096 의상 제작 시작
- 2026-12-01 운영 DB 202612010011 적용(제약·트리거·권한 확인) → 3531e47 운영 배포 success. 마을 내 모습에서 유코 직업 의상 선택 화면 확인(저장은 안 함). GAME-49 강아지 퀴즈 120문제 안(generated/quiz, 정답이 있어 저장소 제외)
- 2026-12-01 GAME-49 한 마을 한 주제(AI 기초+트렌드) 결정, 트렌드 20문제(generated/quiz/trend-2026-12-01, 주간 트렌드 발행물 근거). GAME-50 주제별 마을은 확장용 기록
- 2026-12-01 GAME-49·38 발자국 장부와 강아지 퀴즈 코드 완료(DB 202612010012 시험 180, 앱 186·빌드·로컬 화면). 맞히면 2·하루 5문제·한 번 틀리면 그날 끝. 운영 DB·배포 전
- 2026-12-01 GAME-43 카드 소리: 한 번 끄면 계속 기억하던 것을 이번 방문까지만으로(사용자 지적). 운영 미배포
- 2026-12-01 운영 DB 202612010012 적용(RLS 4, 비회원 실행 불가) → 758bae1 배포 success. 관리자 퀴즈 화면·마을 우드 퀴즈 창·카드 소리 재생 확인. 첫 마을 문제 100개(기초 50·프롬프트 20·트렌드 30) generated/quiz, 운영에는 아직 넣지 않음
- 2026-12-01 운영에 첫 마을 100문제를 넣고 켬(사용자 승인). 마을에서 문제가 나오고 다시 열어도 같은 문제·보기 순서임을 확인. 답은 누르지 않음
- 2026-12-01 GAME-49 오늘 풀 퀴즈가 남으면 강아지 머리 위에 «퀴즈 ?» 말풍선(다 풀거나 틀리면 사라짐). 앱 186·빌드·로컬 마을 확인. 운영 미배포
- 2026-12-01 GAME-49 강아지 한 마리당 하루 한 문제(여섯 문제, 최대 12), 안 푼 강아지만 말풍선. DB 202612010013 시험 185, 앱 186·빌드·로컬 마을 확인. 운영 DB·배포 전
- 2026-12-01 GAME-51 출석을 날짜 있는 한 달 달력으로(하루 2, 도장 7개마다 5, 개근 20), GAME-52 접속자 목록(캐릭터 얼굴·닉네임). DB 202612010014 시험 190, 앱 186·빌드·로컬 마을(PC·375px) 확인. 운영 DB 0013·0014·배포 전. 80명 직업 의상 서 있는 그림 생성 끝(검수 전)
- 2026-12-01 운영 DB 202612010013·0014 적용(비회원 실행 불가, 안쪽 함수는 회원도 불가) → 01e40fc 운영 배포 success. 배포된 화면 코드에 출석 달력·접속자 목록, 퀴즈 남은 강아지 6마리 응답 확인. 유라님 출석을 대신 찍지 않으려고 마을에는 들어가지 않음
- 2026-12-01 GAME-34 퀴즈 대결(단답형, 발자국 1·2·5)과 GAME-53 Shift 달리기 코드 완료. DB 202612010015 시험 199, 앱 186, 마을 서버 11, 빌드, 로컬에서 두 창으로 신청·수락·거절·승부 확인(대결 DB는 임시 흉내). 운영 DB·마을 서버·배포 전. GAME-35 80명 서 있는 그림 색 맞춤(job/confirmed80), 동작 그림 자동 제작 시작(job/motion80.py, 280장)
- 2026-12-01 GAME-34 대결 분야를 AI 기초+트렌드 하나로(lib/quiz/topics.ts 한 목록을 같이 씀), 샘플 48문제로 다시 만듦. DB 시험 199·앱 186·빌드. 운영 DB·마을 서버·배포 전
- 2026-12-01 GAME-34·53 운영 반영: DB 202612010015와 대결 48문제, Lightsail 채팅 컨테이너 교체(백업 ~/bak-20261201d, 이미지 classflow-chat:before-20261201d, 해시 일치, 접속 8 → 다시 8), 5d6e077 배포 success. 배포된 코드·잘못된 값 거절 확인. 운영에서 실제 대결은 아직 안 함
- 2026-12-01 GAME-54 미니맵, GAME-56 꼬마 AI(발자국 10), GAME-34 기권·쓴 답·VS/WIN/LOSE·발자국 모자람 안내, GAME-57 발자국 선물, GAME-58 차단·채팅 칸 눌러도 걷던 것, GAME-53 먼지·휴대폰 달리기 코드 완료. DB 202612010016~0018 시험 210, 앱 186, 채팅·마을 서버 22, 빌드, 로컬 마을(PC·375px, 두세 명) 확인. 운영 DB·그림 2장 업로드·마을 서버(Dockerfile에 bot.mjs)·배포 전
- 2026-12-01 운영 반영: DB 202612010016~0019, 꼬마 AI 그림 2장(용량 일치), Lightsail 채팅 컨테이너 교체(백업 ~/bak-20261201e, 이미지 classflow-chat:before-20261201e, 해시 일치, 접속 9 → 9), 꼬마 AI 공개 값 저장(확인 값 일치), 8cf1fd1 배포 success. 발자국 내역·미니맵·선물·차단 코드와 잘못된 값 거절 확인. 다음 꼬마 AI는 12-02 03:25(한국)
- 2026-12-02 GAME-60 전광판, GAME-61 가운데 알림·관리자 공지 코드 완료. 마을·채팅 서버 24, 앱 187, 빌드, 로컬 두 창에서 유튜브 재생·신청·다음 곡 확인. 운영 주소에서 사용자가 준 링크 재생 확인(127.0.0.1에서만 막힘). 마을 서버(Dockerfile에 screen.mjs)·배포 전
- 2026-12-02 운영 반영: DB 202612020001(꼬마 AI 부르기·4시간, 시험 214), Lightsail 채팅 컨테이너 교체(백업 ~/bak-20261202, 이미지 classflow-chat:before-20261202, 해시 일치, 접속 9 → 9), 부르기 공개 값 저장(확인 값 일치), 3331081 배포 success. 전광판 링크 확인 API 운영 확인. 다음 자동 등장 12-02 01:10(한국)
- 2026-12-02 GAME-56 꼬마 AI가 안 잡히던 것 고침(사용자 지적): 움직이는 것을 누르면 떼기 전에 달아나 클릭이 안 됐음 → 누르는 순간 잡기, E·스페이스, 가까우면 «잡기» 버튼, 잡는 거리 90→140, 나무·지붕 위로 보이기, 나와 있는 동안 위에 «꼬마 AI 등장!». 로컬 실제 키로 11초에 잡음. 마을 서버·배포 전
- 2026-12-02 GAME-60 노래를 처음부터 흐르게(넓은 화면, 첫 조작 뒤), 아래 패널 끄기·볼륨, 전광판이 안 보이면 구석 작은 화면(같은 재생기라 안 끊김), 유튜브 안쪽 조작 버튼 숨김. 로컬 PC·375px 확인. 배포 전
- 2026-12-02 GAME-53 걷기만 하는 사람에게 «Shift를 누르고 움직이면 달려요» 안내(휴대폰은 조이스틱). 빌드까지 확인
- 2026-12-02 운영 반영: Lightsail bot.mjs 교체(백업 ~/bak-20261202b, 이미지 classflow-chat:before-20261202b, 해시 일치, 접속 8 → 8), 4fc325c 배포 success(꼬마 AI 잡기·등장 표시, 노래 기본 재생·볼륨, 달리기 안내)
- 2026-12-02 GAME-62 우편함, GAME-63 그냥 앉기, GAME-60 신청곡 10곡 저장·무한 반복(채팅 DB village_memory), GAME-56 관리자 부르기 10분 제한 없앰 코드 완료. DB 시험 218, 앱 187, 마을·채팅 서버 27, 빌드, 로컬(PC·375px). 운영 DB 202612020002·우편함 그림·마을 서버(store·server·space·screen)·배포 전
- 2026-12-02 GAME-62 우편함에 사진 Ctrl+V(세 장, 비공개 보관함, 관리자만 봄, 탈퇴하면 지움). DB 202612020002에 포함(시험 218). 배포 전
- 2026-12-02 운영 반영: DB 202612020002(비공개 보관함 feedback), 우편함 그림(용량 일치), Lightsail 채팅 컨테이너 교체(백업 ~/bak-20261202c, 이미지 classflow-chat:before-20261202c, 해시 일치, 접속 7 → 7), 27c6779 배포 success. 관리자 우편함 화면·잘못된 값 거절 확인, 실제 편지·사진은 아직 안 보냄
- 2026-12-02 GAME-62 우편함 앞에서 안내가 안 뜨던 것 고침(사용자 지적): 옆 벤치의 앉기 안내가 가렸음 → 우편함 우선, 거리 105→140. 배포 전
