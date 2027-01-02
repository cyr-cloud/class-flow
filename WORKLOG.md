# WORKLOG

## CLS-148 차시별 레크레이션: 팀 퀴즈, 팀 텔레파시 (2027-01-03)

- 요청: 「매일 1교시마다 오피스에서 팀게임을 하고 콘텐츠를 하나씩 가이드」, 「판 끝날때마다 보여주는걸로」, 「각 일자별로 추가할수있게」, 「수업과는 별도로 오피스존 or 덱으로」, 「팀초대를 해서 참가하게」
- 강사: 내 수업 > 차시 화면 「레크레이션」 칸에서 게임 순서, 문제, 배수(x1 x2 x4), 콘텐츠 소개를 저장한다. 「오피스에서 시작」과 「덱으로 시작」은 같은 판을 두 화면으로 보여 준다
- 학생: 로그인 없이 /play/코드. 이름을 쓰고 들어와 한 명이 팀을 만들고 팀원을 초대한다. 늦게 온 사람은 게임 중에도 초대할 수 있고, 강사가 이름을 눌러 팀에 넣을 수도 있다
- 점수: 퀴즈는 팀원 한 명만 맞혀도 10점, 가장 먼저 맞힌 팀 5점 더. 텔레파시는 팀원끼리 둘씩 비교한 겹침 비율의 평균(0~100%)을 10점으로 바꾼다. 결석이 있어도 같은 조건
- 저장: 설정은 class_day_recreations(docs/sql/20270103_class_day_recreations.sql), 진행은 live_kv의 play, playp, playa, playi, playt. 끝내면 이름, 답, 초대를 바로 지우고, 하루 지난 판은 밤 정리에서 지운다
- 마을 서버는 바꾸지 않았다. 대표 자리의 기존 조별 퀴즈(GAME-284)도 그대로이고, 레크레이션이 오피스에 떠 있는 동안만 숨긴다
- 검증: 점수 규칙 시험 6개. 로컬에서 40명 10팀으로 퀴즈 5문제와 텔레파시 4판을 끝까지 진행(동시 입장, 동시 제출, 초대, 점수 대조, 정답이 미리 나가지 않음, 끝난 뒤 이름 없음). 오피스는 시험용 마을 서버와 빈 그림으로 입장 창, 팀 자리 자동 선택, 대표 자리 진행, 벽 점수판 확인. tsc, eslint 통과. 전체 시험 867개 중 4개 실패는 고치기 전에도 같았다
- 운영 반영(2027-01-03): DB 표와 1/7 초안, 앱 9acaa7bd. 운영에서 가짜 학생 40명으로 입장, 팀 만들기, 초대, 참가, 퀴즈 한 문제를 시험했고 모두 성공, 채점도 맞았다. 실제 마을에서 「오피스로 가기」, 참가 창, 벽 점수판 확인. 시험 판은 끝내서 이름과 답을 지웠다
- 느린 곳: 동시에 들어올 때 2~5초, 답 제출 1~2초. 서버가 미국(iad1), DB가 서울이라서다. vercel.json에서 api/play와 play를 서울(icn1)로 옮겼다. 대기 화면에 「이 판 닫기」도 넣었다. 둘 다 운영에 배포했고(ad662e16), 다시 재니 상태 읽기 0.2초, 답 제출 0.5초
- AI 팀원(사용자 「한명이라도 빠지면 그 팀이 불리해져서」): 정한 팀 인원보다 적게 들어온 팀은 텔레파시에 AI 팀원 한 명이 들어간다. 다른 팀이 적은 단어에서 무작위로 5개를 뽑고 사람과 똑같이 비교한다. 처음에는 가장 많이 나온 5개로 답하게 했는데 사용자 「너무 유리한거아님?」, 모의 시험에서 사람 4명 20%, 그 방식 27~32%, 무작위 19~20%라서 바꿨다. 외부 AI는 부르지 않는다
- 오피스 창의 점수판은 두 줄로 나눠 스크롤을 없앴다. AI 팀원과 점수판은 배포 전
- 첫날(1/7) 초안: lecture-harness 01-planning/recreation-20270107-day1.json

## CLS-21c 팀 페이지 달력과 강사 피드백, LEGAL-55 (2027-01-03)

- 요청: 「운영에 올려」, 「일일 보고서나 강사 피드백은 달력 모양으로도 볼 수 있게」
- 달력/목록 고르기(`DailyReports.tsx`): 날짜 칸에 📝 보고서(쓴 사람)와 💬 피드백 표시, 누르면 그날 글이 아래에 나옴. 날짜를 바꿔도 쓰던 글은 남음. 프로젝트 기간과 오늘을 색으로 구분
- 강사 피드백: 날짜마다 한 칸(`feedback:날짜`). 쓰기는 주강사와 관리자만(DB 함수 `team_key_open`), 팀원은 읽기
- 처리방침: 「팀 프로젝트 팀 페이지」 줄 추가, 판 `2027-01-03-draft`(회원에게 다시 동의를 받음). 2027-01-03에 알리고 01-10부터 적용한다고 적음 → 강사는 1월 10일부터 기간을 연다. 전문가 검토 전 초안
- 검사: 로컬에서 37가지, DB 권한 5가지(팀원과 남의 피드백 쓰기 거절), 시험 12개, eslint와 tsc 오류 0
- 운영: 2027-01-03 운영 DB 적용(표 4, 함수 10), 배포 f84363bb READY. 강사 「팀 프로젝트」 탭, 학생 팀 화면(아직 연 기간 없음), 처리방침 새 판 확인. 실제 팀은 만들어 보지 않음
- 캡처: `generated/worklog/2027-01-03/CLS-21/calendar.png`

## CLS-21b 팀 페이지 그림과 팀 아이콘 (2027-01-03)

- 요청: 「코덱스로 이미지 만들어서 좀더 직관적이고 이쁘게」, 「팀마다 각자 아이콘도 정할 수 있게, 귀여운 아이콘도 몇 개 넣어두고 자체 이미지도」
- 그림: Codex 내장 이미지 생성 4장(장면 1, 단계 6, 칸 6, 팀 아이콘 12). 나누기 `python -X utf8 scripts/team-art-cut.py generated/team-art` → `public/ui/team/*.webp` 25개(264KB). 지시문은 `generated/team-art/*/prompt.txt`
- 화면: 팀 머리(아이콘, 팀원, 모은 산출물 막대, 장면 그림), 산출물은 그림 여섯 개가 이어진 길에서 누른 단계만 펴기(`StagePath.tsx`, 단계를 오가도 쓰던 글은 남음), 칸마다 그림
- 팀 아이콘(`TeamIcon.tsx`): 준비된 12개 또는 내 이미지. 올린 사진은 브라우저에서 160px 정사각형으로 줄여 `project_teams.icon`에 저장(원본과 촬영 정보는 보내지 않음, 팀을 지우면 같이 지워짐). 고르지 않은 팀은 팀마다 다른 기본 그림
- 팀 아이콘은 팀 이름처럼 같은 과정 화면의 팀 목록에도 보인다(창에 적어 둠). 팀 글은 그대로 우리 팀과 강사, 운영자만
- DB: 같은 SQL 파일에 `icon` 칸과 `team_set_icon` 추가. 개발 DB는 비어 있는 것을 확인하고 되돌린 뒤 다시 적용. 운영 DB는 아직
- 검사: 로컬에서 29가지를 눌러 봄, DB 권한 7가지(팀원 아닌 사람, 바깥 주소, svg, 큰 그림 거절), 시험 4개, eslint와 tsc 오류 0, 390px과 1280px 넘침 없음. 시험 계정은 지움
- LEGAL: 처리방침 초안에 「팀 아이콘으로 올린 그림」도 더한다. 실제 인물 사진이나 남의 캐릭터를 올리는 경우는 신고와 강사의 팀 지우기로 다룬다
- 캡처: `generated/worklog/2027-01-03/CLS-21/team-page-v2.png`, `icon-picker.png`, `mobile.png`

## CLS-21 과정 안 팀 페이지 (2027-01-03)

- 요청: 팀 프로젝트 기간마다 노션에 만들어 주던 팀 페이지를 학생이 직접 만들게, 틀은 강사 노션 템플릿대로, 과정 안에, 기간마다 팀이 바뀔 수 있게
- 강사가 고른 것: 칸마다 나눠 고치기, 보는 사람은 우리 팀과 강사만(운영자도 수업 팀으로서 볼 수 있음)
- 쓰는 순서: 강사가 내 수업 > 과정 > 「팀 프로젝트」에서 기간을 연다 → 학생이 과정 홈 「팀 프로젝트」에서 팀을 만든다 → 참여 코드를 받은 팀원이 들어온다 → 칸마다 쓰고 저장한다
- 틀: 팀원 소개, 그라운드 룰, 링크, 일일 보고서, 산출물 6단계 27개. 원본은 시넥스 최종 프로젝트 팀 템플릿(노션). `lib/course/teamTemplates.ts`
- 같이 고칠 때: 고치는 사람 이름이 보이고, 먼저 저장한 글이 있으면 덮어쓰지 않고 두 글을 보여 준다
- 주간 랭킹(CLS-147): 그 주에 열린 기간의 팀으로 묶고, 없으면 학생 정보 표를 쓴다
- DB: `docs/sql/20270103_course_team_pages.sql`(되돌리기 파일 있음). 표 4개, 함수 8개. **개발 DB만 적용**
- 검사: 개발 DB에서 권한 22가지(되돌림), 로컬에서 강사 1명과 학생 2명으로 18가지를 눌러 봄, 시험 8개, eslint와 tsc 오류 0. 시험 계정과 과정은 지움
- LEGAL: 팀원 이름과 적은 주소, 팀 글을 새로 받는다. 개인정보처리방침에 한 줄을 더하고 공고해야 한다(초안: 「팀 페이지 / 팀에서 쓰는 이름, 팀원이 적은 글과 주소, 고친 사람과 시각 / 팀 프로젝트 진행, 강사의 진행 확인. 같은 팀과 그 수업의 강사, 운영자만 봐요 / 강사가 기간이나 과정을 지울 때까지. 탈퇴하면 팀원 명단에서 빠지고 팀 글은 남아요」). 확인 전이라 방침 글은 고치지 않음
- 남은 것: 운영 DB 적용, 배포, 처리방침. 파일 올리기는 없고 링크로 붙인다
- 캡처: `generated/worklog/2027-01-03/CLS-21/team-page.png`, `teacher-tab.png`(가짜 이름)

## CLS-147 주차별 참여 랭킹 (2027-01-03)

- 요청: 「장기과정은 일자별로가 아니라 주차별로 팀이나 개인 참여랭킹을 보고 기프티콘 선물을 주는데」. 지금까지는 차시마다 주는 보상(CLS-139)만 있었다
- 만든 것: 내 수업 > 과정 > 「주간 랭킹」 탭. 주차를 고르면 그 주 수업의 참여 점수를 더해 개인과 팀 순위, 1등에서 3등까지 고르기, 축하 문구 복사, 뽑기판 열기. 강사와 운영자만 본다. 차시 보상은 그대로 둔다
- 주차: 차시 소개가 「N주차」로 시작하면 그 주차, 아니면 월요일부터 일요일까지
- 팀: 「학생 정보」 표의 조와 이름. 팀 점수는 합계를 명단 인원으로 나눈 평균. 표에서 못 찾은 이름은 화면에 알려 준다. 기간마다 바뀌는 팀은 CLS-21 팀 페이지를 만들 때 잇는다
- 같은 날 수업을 여러 번 열었으면 모두 더한다. 차시 보상은 마지막 수업만 세므로 점수가 다를 수 있다
- 파일: lib/course/weekRanking.ts, components/course/WeekRanking.tsx, app/me/courses/WeekRankBox.tsx, tests/weekRanking.test.mjs. DB 변경 없음
- 검사: 시험 10개 통과(새 시험 5개), eslint와 tsc 오류 0. 가짜 명단으로 폭 1100과 390에서 개인, 팀, 명단 없을 때를 눌러 봄. 2027-01-03 운영 배포(a183c9c5, 강사 「배포하기」). 유코의 아지트 12월 30일 수업에서 9명의 점수가 차시 화면과 모두 같음
- 캡처: `generated/worklog/2027-01-03/CLS-147/week-ranking.png`(가짜 이름)

## CLS-146 새싹 3주차 1일 가이드에 코드 설명 넣기 (2027-01-03)

- 이유: 코드를 처음 보는 학생은 빈칸 위 코드의 뜻을 알기 어렵고, 한참 위에서 만든 함수를 아래에서 쓰면 잊는다. 노트북은 LMS에 올라가 있어 그대로 두고 웹교안 가이드에 넣었다(강사 결정). 가이드와 Colab을 나란히 띄워 쓴다
- 넣은 것: 위에서 만든 함수와 이름표를 누르면 설명 창, 실행만 하는 셀의 코드를 우리말로 푼 표, 빈칸 셀의 한 줄 풀이, 가이드 끝의 「필수 미션에서 쓰는 것」 표(6개)
- 방법: `content/lectures/sesac2-w3d1/src/code_help.py`(저장소 밖)가 index.html의 가이드 장에만 넣는다. 다시 실행해도 결과가 같다
- 고친 것: 가이드의 모델 이름이 solar-mini4로 적혀 있어 노트북과 같은 solar-mini-4-5로 바꿈
- 검사: 폭 960, 1600, 700에서 이름 135개를 모두 눌러 창이 화면 밖으로 나가지 않음, 장 넘어감 없음, 가로 넘침 0, 화면 오류 0. 해석기로 장, 문항, 대본이 그대로인 것 확인. 원래 글도 모델 이름 말고는 그대로
- 상태: 2027-01-03 운영과 개발 저장소에 반영(강사 「올려 줘」). 올리기 전 두 곳이 백업과 같은 것을 확인했고, 올린 뒤 내려받아 로컬과 같은 것을 확인함(545,554바이트)
- 노션: https://app.notion.com/p/449abd06af53812aa437d151ddaeb46c
- 이어서(강사 「넣어 줘」): 2~4일차 가이드 18개에도 넣음. 틀은 1일차 `src/code_help.py`, 글은 `content/lectures/_sesac2-w3/code_help_d2.py`, `_d3.py`, `_d4.py`, 실행은 `_sesac2-w3/code_help.py 2 3 4`(저장소 밖). 코드 칸 137개 가운데 출력 예시를 뺀 83개에 설명을 달고, 필수 미션 표 18개를 넣음
- 2~4일차 검사: 폭 960, 1600, 700에서 이름을 모두 눌러 봄(179, 168, 140개), 창 잘림과 장 넘어감 0, 화면 오류 0. 장, 문항, 대본, 원래 글 그대로. 설명의 「만든 곳」을 코드와 대조함. 2027-01-03 운영과 개발에 반영(강사 「올려 줘」). 올리기 전 여섯 파일이 백업과 같았고, 올린 뒤 내려받아 로컬과 같은 것을 확인함
- 이어서(강사 「넣어 줘」): 5주차 가이드 24개에도 넣음. `content/lectures/_sesac2-w5/code_help.py 1 2 3 4`(저장소 밖), 글은 `_common.py`와 `code_help_d1~d4.py`. 코드 칸 55개에 설명, 필수 미션 표 20개. 필수 단계가 없는 실습 49, 55, 61, 67에는 표가 없음
- 5주차 검사: 폭 960, 1600, 700에서 이름을 모두 눌러 봄(42, 62, 126, 126개), 창 잘림과 장 넘어감 0, 화면 오류 0. 장, 문항, 대본, 원래 글 그대로. 다시 실행해도 결과가 같음. 2027-01-03 운영과 개발에 올리고(강사 「올리기」) 내려받아 로컬과 같은 것을 확인
- 캡처: `generated/worklog/2027-01-03/CLS-146/guide-code-help-w5.png`
- 캡처: `generated/worklog/2027-01-03/CLS-146/guide-code-help-d2-d4.png`
- 캡처: `generated/worklog/2027-01-03/CLS-146/guide-code-help-half.png`

## CLS-79 이어서: 새싹 3주차 3일과 4일 표지 영상 16개 (2027-01-02)

- 요청: 「영상 없는거 있지않아 중간에 힉스필드로?」 → 「16개 만들어 줘」. 3일과 4일 웹교안 섹션 표지 16곳이 그림만 있었고, 작업용 글 「힉스필드 스토리 영상으로 바꿀 자리」가 화면에 보였다
- 만든 것: Kling 3.0 15초 720p 영상 16개, ElevenLabs v4 대사 53줄, Mirelo SFX 2.0 효과음 12개(비슷한 장면 4곳은 같은 소리), 한글 자막. 1일, 2일과 같은 방식
- 넣은 곳: `content/lectures/sesac2-w3d3`, `sesac2-w3d4`의 `index.html`과 `assets/video/*.mp4` 각 8개, `src/kit.py`. 크게 보기 코드는 2일 교안에서 가져옴
- 손본 것: 4일 첫 표지의 태블릿과 여섯째 표지의 비교표에 생긴 뜻 없는 영어 글자를 프레임마다 지움(`_video-w3/detext.py`)
- 확인: 로컬 Edge에서 16곳 재생, 크게 보기와 소리, Esc 닫기 확인. 화면 오류 0. 장 79와 78, 퀴즈 18과 18, 복습폼은 그대로. 사람이 소리를 끝까지 들어 보는 확인은 하지 않음
- 원본: `C:/Users/rkdld/Desktop/yuniqcoding/_video-w3`(대본 `scenes3.py`, `scenes4.py`, 합성 `compose.py`)
- 상태: 2027-01-02 사용자 확인 후 운영과 개발 저장소에 반영(영상 16개 42,035,137바이트, 교안 500,391과 502,521바이트가 로컬과 일치). 운영에서 영상 주소 16개 모두 200, 3일 6장과 4일 18장 재생 확인
- 캡처: `generated/worklog/2027-01-02/CLS-79/w3d3-w3d4-videos.png`

## GAME-292 새싹 4주차와 5주차 사건, 3주차 사건 공개 (2026-12-31)

- 요청: 「사건수첩부터」, 「기획대로 하고 안내만 해줘, 렙 올려야 풀수있다고」, 3주차 사건은 「자리 확인하고 공개」
- 3주차 ax02: 운영 마을에서 나래, 관리실, 건우, 토리 자리를 확인하고 학생 공개로 바꿈(운영 DB)
- 새 사건: ax03(중세 왕국), ax04(중세 왕국과 판타지 모험대). 글과 정답은 저장소 밖 case-files, 여기에는 그림과 칭호만
- 안내: 존을 못 열었으면 수첩과 날짜 페이지 「더 해 보기」에 여는 방법 표시
- 검사: 처음부터 끝까지 자동 풀이 문제 없음, 방 안 길 찾기 실패 0, 장면을 컴퓨터(1440)와 휴대폰(390)으로 봄(넘침 0), eslint 오류 0, tsc 오류 0. 칭호 시험 1개 실패는 이번 수정 전부터 있던 것
- 2027-01-01 운영 반영(강사 「올려」): 앱 0d47d3f3 배포, 운영 DB에 ax03과 ax04를 관리자만 보이게 넣음. 운영 마을에서 내 화면에만 미리 띄워 자리 9곳 확인. 다정이 OX 퀴즈존 위에 서 있어 왕좌 옆(2960,2900)으로 옮김
- 2027-01-01 학생 공개(강사 「공개해」): 운영 DB의 ax03, ax04를 on으로 바꾸고 되읽음. 1/18과 1/25 날짜 페이지에 사건이 나타나는 것 확인. 안 한 것: 운영에서 처음부터 끝까지 풀어 보기
- 노션: https://app.notion.com/p/440abd06af5381b9a57adbcf7946de5e
- 캡처: generated/worklog/2026-12-31/GAME-292

## CLS-145 새싹 3주차 웹교안을 앞 주차와 잇기 (2027-01-01)

- 이유: 2주차 슬라이도에 「왜 하는지 모르겠다」, 「칸에 무엇을 쓸지 모르겠다」가 많았다. LMS에는 이미 올라가 있어 교안 md, 덱, 노트북은 그대로 두고 웹교안만 고쳤다(강사 결정)
- 1일차: 왜 Solar Works에서 Colab으로 바뀌나, 2주차 기준선과 잇기, 1주차 정확도와 잇기. 2일차와 3일차 첫머리: 오늘 만들 것 한 줄. 3일차: 「환각, 할루시네이션」. 4일차: 규칙 칸과 금지 칸 구분. 화면과 대본 모두
- 방법: `content/lectures/_sesac2-w3/link_prev_weeks.py`가 해당 장만 바꾼다(저장소 밖). 생성기로 다시 만들면 이 내용과 복습폼이 사라지므로 다시 만들지 않는다
- 검사: 바뀐 장 8개뿐, 문항과 복습폼 그대로, 겹침과 넘침 0, 화면 오류 0
- 올림: 운영과 개발 저장소 네 개씩(강사 「올려 줘」), 크기 대조와 운영 화면 확인. 개발은 복습 카드 문구가 옛 판이었는데 같이 맞춰졌다
- 이어서(CLS-145b, 강사 「고쳐서 올려 줘」): 1일차 기준선 장의 빨간 글씨를 왼쪽 빈자리로 옮기고 점선을 기준선 막대 꼭대기에 맞춤. src/slides_b.py도 같이 고침. 운영과 개발 반영
- 노션: https://app.notion.com/p/448abd06af5381199037fa8895c68d59

## PRAC-46, PRAC-47 배움 오솔길 4주차와 5주차 과목 여덟 개 (2026-12-31)

- 요청: 「배움오솔길부터」, 「최대한 다 넣어주면 좋을거같아」, 「이대로 만들어」. 과목 8개, 476문제, 이론 64쪽. 운영 숨김(draft)
- 새 도구: kit.mjs(문제 틀), build --only=<과목> --solve, check-practice-overlap.py, docs/practice-subject-brief.md
- 검사: 만들기 경고 0, 오솔길 시험 70개 통과, 묶음 오류 0, 정답 없이 풀기 7과목, 공식 문서 대조 7곳 수정
- 2027-01-01 그림 완성: 문제마다 한 장씩 476장(새로 475장 + 대표 1장). 확인판 24장으로 모두 눈으로 봄. 에이전트의 도구와 기억 6-4는 같은 사람이 둘로 그려져 장면 글을 고치고 다시 그림. 긴 변 1280 webp, 합계 57MB, 가장 큰 것 187KB
- 검사(2027-01-01): 만들기 통과, 없는 그림 0, 묶음 오류 0, 오솔길 시험 70개 통과. 과목마다 한 문제씩 PC와 휴대폰 폭에서 그림이 나오고 넘침 0(임시 페이지로 보고 지움)
- 2027-01-01 사용자 「공개해」 → 학생 공개. 운영 DB 정답 키 850 → 1422줄(기존 문제 수는 종류별로 그대로), `tree.ts` draft 8개 해제, master `ed46c399` 배포 READY
- 4주차와 5주차 웹교안 8개 마지막 장에 복습 카드. 생성기 `_sesac2-w4/kit.py`, `_sesac2-w5/kit.py`의 `ending()`도 같이 고침. 개발과 운영 `lecture-decks`의 index.html 8개를 바꿈
- 웹교안 한 파일 바꾸기: `supabase storage cp`는 덮어쓰지 않는다(409). `storage rm` 뒤 바로 `storage cp --content-type text/html --remote=<ref> --experimental --yes`. 지우기 전에 운영 크기와 로컬 백업 크기를 대조한다
- 운영 확인: 묶음 8개 200과 문제 수 일치, 과목마다 그림 4장씩 32장 정상, 날짜 페이지 8곳에 복습 링크, 교안 8개 크기 일치. 학생 계정으로 문제를 풀어 발자국이 쌓이는 것은 아직 안 봄
- 노션: https://app.notion.com/p/447abd06af5381b08d99f9f114ff38d0

## CLS-144 새싹 5주차 웹교안 1~4일 (2026-12-31)

- 요청: 4주차에 이어 5주차 웹교안 네 개(1/20, 1/21, 1/22, 1/25).
- 만든 것(저장소 밖 content/lectures, gitignore): 생성기 `_sesac2-w5/`(kit.py, labcode.py, build.py, check.ts, shoot.py, days/d1~d4.py) → `sesac2-w5d1`~`sesac2-w5d4`. 91, 87, 88, 84장, 퀴즈 15, 18, 18, 18, 실습 49~72. 매일 3번째 장이 복습폼.
- 실습 가이드 장은 코랩 학생용 노트북에서 읽는다. 실습 장의 작은 캡처는 `labcode.py`로 빈칸 부분 코드 + 빨간 네모로 통일(실습 54만 캡처).
- 검사: 해석기 네 날 통과(빈 대본 0, 없는 파일 0), 전 장 촬영해 눈으로 확인, 겹침과 넘침 0, 화면 오류 0.
- 2026-12-31 강사 확인 뒤 운영과 개발 `lecture-decks`에 업로드(70, 49, 55, 60개), 운영 과정 1/20, 1/21, 1/22, 1/25 「웹교안 주소」에 연결. 운영에서 네 날 응답 200, 크기 일치, 그림 230개 문제 0. index.html이 쓰는 그림만 올렸다.
- 아직: 실시간 수업으로 복습폼 제출 확인.
- 노션: https://app.notion.com/p/447abd06af538185b45cffa86474e285

## LEGAL-51 칭찬 뽑기 안내 문구 초안 · 2026-12-28

- 사용자 「초안 쓰기」 → 처리방침 「실시간 수업」 줄 · 「칭찬 뽑기」 문단, 채팅 이름 창 · 결과물 올리기 안내. 초안 `docs/legal/LEGAL-51-draw-draft.md`
- 처리방침 판 `2026-12-07b-draft` → `2026-12-28-draft`. 배포하면 회원에게 다시 동의를 받는다
- 8번 공고일 2026-12-28 · 시행일 2027-01-04로 정함(사용자 「그렇게 하기」)
- 남은 것: 전문가 검토, 처리방침 운영 배포(28일을 넘기면 날짜 다시 고치기), 뽑기 배포는 시행일부터
- 노션: https://app.notion.com/p/444abd06af53814988dce4d062b3fed7

## CLS-143 강사가 학생용 수업 페이지를 열 때 안내 줄 (2026-12-31)
- 사용자 「위에 강사탭으로 켜있어서 헷갈리는데」. 「강사」 탭은 메뉴만 바꾸고 이 페이지는 학생 화면이라, 맨 위에 「학생에게 보이는 화면이에요」와 관리 버튼을 뒀다
- `app/courses/[slug]/TeacherBar.tsx`: getManagedCourse가 통과한 사람(주강사, 관리자)에게만. 과정 페이지와 차시 페이지
- 검증: PC와 375px 모양, 운영 비로그인에서 안 보임. 시험 795/802(실패 5개는 고치기 전 master에서도 같음). 강사 로그인 화면은 못 봄

## CLS-142 날짜 페이지에 「더 해 보기 (선택)」 칸 (2026-12-31)
- 사용자: 일자별로 배움 오솔길과 사건 수첩이 연결돼 있는지 확인 → 「어차피 선택이긴 하잖아」 → 「만들어 줘」
- 그날 웹교안 이름으로 짝을 찾는다. 짝은 `lib/practice/lectureLinks.ts` 한 곳에만 적는다(set = 오솔길 묶음, caseId = 마을 사건). 짝이 없으면 칸도 없다
- 3주차 1~4일은 오솔길 묶음 4개. 3주차 사건 ax02는 1/12에 짝지어 두었고 DB에서 학생 공개(on)일 때만 보인다. 지금은 admin이라 안 보인다
- 검사: 시험 18개, eslint, tsc. PC와 휴대폰 폭 화면 확인(임시 페이지로 보고 지움). 운영 화면은 배포 뒤 확인
- 사용자 「앞사건 해결 안하면 뒷사건 못풀텐데 … 앞주차 사건부터 해결하라고 해야할듯」: 아직 못 여는 사람에게는 「🔒 앞 사건 「○○」부터 해결하면 차례로 열려요」. 사람마다 지금 풀 차례인 사건 이름을 보여 준다(`blockedBy`, 여는 규칙은 마을과 같은 `shownCases`). 관련 시험 32개 통과. 2026-12-31 운영 배포

## CLS-141 사후 설문을 차시 페이지 맨 위로, 보낸 사람에게는 숨기기 (2026-12-31)
- 사용자 「사후 설문 참여를 위로 올려서 티나게 해줘야된느거아냐? 대신 참여한 사람한텐 더이상 안보이게」. 수강생이 맨 아래 접힌 설문을 못 찾았다
- `SurveyBanner`(누르면 펼침, `#survey` 링크로 들어오면 펼친 채), `SurveySent`(방금 보낸 사람에게만 한 번)
- 보냈는지는 브라우저 쿠키로 안다. 다른 기기로 들어오면 다시 보인다

## CLS-140 설문 받은 답: 모아 보기, 한 명씩 보기 탭 (2026-12-31)
- 사용자 「가독성이 좀 안좋은데 모아보기랑 한명씩 보기 탭 별도로 추가하는게 나을듯」
- `app/me/courses/SurveyTabs.tsx`. 한 명씩 보기는 왼쪽 목록과 이전, 다음. 모아 보기는 질문마다 흰 카드 하나(`Words`, 사전 설문 결과 페이지도 같이 바뀜)
- 「없습니더」, 「없네요」처럼 내용이 없는 답은 모아 보기에서 뺀다. 한 명씩 보기에는 그대로 나온다

## CLS-139 수업이 끝난 뒤 참여 보상: 뽑기 또는 발자국 (2026-12-30)
- 사용자 「해당 일자 수업 끝난후 참여한 학생들로 뒤에 뽑기 사이트 연결해주거나 발자국 보상을 주거나 중에 선택하게 하자」, 「럭키드로우 말고 내가 만든 뽑기 사이트있잔항」
- 강사 차시 화면 `DayRewardBox`(실시간 수업을 끝낸 뒤에만). 명단 = 랭킹 점수가 있는 이름(`lib/live/participants.ts`)
- 뽑기: `www.yuniq-coding.shop/draw#r=<base64url JSON {k 차시, t 제목, n 이름들}>`. # 뒤라 서버로 가지 않고, 판은 차시마다 따로 저장. 저장소 `introduction/public/draw.html`
- 뽑기판 꽝 없앰(사용자 「꽝은 그냥 없앨까 싶음」, 「더 다양한 상품으로」): 개인전 12칸, 팀전 5칸을 카카오 선물하기 간식으로. 옛 판에 남은 꽝도 열 때 상품으로 바꾼다
- 발자국: `docs/sql/20261230_class_day_rewards.sql`(표 2개, `pay_day_reward`는 service_role만). 차시마다 한 번, 10/30/50/100개. 계정은 `class_joins`(계정과 탭 식별자)로 찾아 바로 주고, 나중에 로그인한 학생은 학생 차시 페이지 `DayRewardCard` → `/api/day-reward`에서 받는다
- CLS-139b 사용자 「1등만 주기 이런거 없나」 → 「받을 사람」 모두, 1등만, 3등까지(동점은 같이). 뽑기와 발자국에 모두 적용. `docs/sql/20261230_class_day_rewards_top.sql`
- 한 사람 한 번, 탭 하나에 계정 하나, 강사 본인 제외. 복습에서 낸 것과 채팅만 한 것은 참여로 세지 않는다

## CLS-138 랭킹 점수: 단계 체크는 스텝마다, 결과물은 실습마다 한 번 (2026-12-30)
- 사용자 「실습 단계 체크 스텝마다 해야하는거아냐?」, 「실습마다 한 번만 3점 중복 안되도록 막고」
- 단계 체크: 실습마다 1점 → 체크한 Step마다 1점(막힘도 1점). 「여기까지」 하나만 저장하므로 Step 3을 바로 누르면 앞 Step까지 센다
- 결과물: 올릴 때마다 3점 → 실습 번호(없으면 장)마다 한 번 3점. 같은 이름의 다른 탭도 합쳐서 한 번. 올리는 것 자체는 막지 않는다
- `lib/lecture/{studentStats,ranking}.ts`, 시험 `tests/liveRanking.test.mjs`. 학생 리포트의 참여율과 결과물 수는 그대로

## CLS-137 교시마다 PPT 미리 올려 두고 바꾸기 (2026-12-30)
- 요청: 강사로 써 본 분의 「1~8교시까지 나눠서 진행했는데 매 교시마다 새로 업로드해야 하는 게 불편했어요」 → 사용자 「만들어 줘」
- 저장: 교시마다 session:<코드>--<번호><임의 글자>. 1교시는 원래 수업 그대로, 바꿀 때는 currentPeriod만 고친다(기록을 옮기지 않는다). 규칙은 lib/live/periods.ts, 서버는 lib/live/server.ts locate · changePeriods
- 학생은 늘 /student/<코드>. 서버가 지금 교시로 이어 준다. 지난 교시는 <코드>--…?review=1로 복습만. 열지 않은 교시는 학생에게 404
- 화면 번호(revision)는 바뀐 횟수*1000만 + 교시 번호 — 자료가 달라져도 늘 커진다
- 참여 랭킹은 교시 점수를 더해 하루로 센다. 발자국 장부 이름은 교시마다 다르게(periodRef)
- CLS-137b(같은 날) 사용자 「맨날 교시로 안하고 섹션으로 하잖아, 교시는 지키기 힘드니까」 → 화면과 가이드 글자를 모두 「섹션」으로. 코드 이름(period)은 그대로. 아래 「교시」는 섹션을 뜻한다
- 교시 최대 10개. PPT와 PDF만(웹교안은 1교시에서만 확인함)
- 시험: tests/periods.test.mjs 9개. 로컬에서 PDF 3개로 강사, 학생, 준비 화면 확인

## CLS-136 가이드 보강과 처음 뜨는 사용법 창 새로 만들기 (2026-12-30)
- 요청: 「가이드에 빠진내용 채워넣고 강사용, 학생용 따로 상세하게」, 「온보딩 화면도 지금 업뎃된 내용이랑 많이 달라서 다시 만들어야할듯」
- 가이드 새 문서 5개: 학생 「수업 페이지와 사후 설문」, 강사 「퀴즈와 참여 질문 넣기」, 「전체화면 발표와 대본」, 「사후 설문과 자료 공개」, 「보조강사, 운영매니저와 함께하기」. 기존 문서 6개도 지금 화면에 맞게 고침
- 사용법 창: 강사 6단계, 학생 6단계. 화살표 대신 빨간 네모와 번호. 그림은 public/onboarding/guide3, 네모 위치는 onboardingSteps.ts의 box(%). 화면이 바뀌면 둘을 같이 고친다. 그림을 바꿀 때는 폴더 이름도 바꾼다(브라우저 캐시)
- 저장 열쇠를 v3으로 올려서 「다시 보지 않기」를 눌렀던 사람에게도 새 안내가 한 번 뜬다
- 설문 안내 문구에서 「결과를 설문 보낸 분들께 보여 드린다」를 뺌(지금은 강사만 봄). AI 버튼의 보라색도 모카로
- 캡처는 로컬 시험 수업(예시 학생 6명)과 운영 화면. 참여 코드와 QR은 흐리게, 실제 참가자 이름은 넣지 않음

## CLS-134 강사용 설문 답 페이지와 강사 화면 버튼 정리 (2026-12-30)
- 요청: 「설문 받은 답 볼수있는 페이지 만들어줘」, 「버튼이 좀 조잡한거같아 알록달록」
- `/me/courses/<수업>/d/<날짜>/survey`: 점수 그래프 2개, 문항별 답 모음, 소식 받기 이메일 복사, 한 사람씩 보기. 이 수업을 관리하는 강사만(requireTeacherPage + RLS). 차시 관리 화면에는 개수와 평균, 버튼만 남김
- 그래프와 글 모음 부품은 components/course/SurveyCharts.tsx로 옮겨 사전 설문 결과 페이지와 같이 씀
- 강사 화면: 강사용 링크, 사용법, 공개, 랭킹은 「더보기」 안으로. 색은 회색과 모카만. 빈 화면에서는 「올려 수업 시작」과 「샘플」만 앞에

## CLS-135 반응 이모지가 안 먹히던 문제 (2026-12-30)
- 요청: 「학생 화면에서 반응 이모지도 안먹히던데」
- 확인한 원인: 화면이 기기 시계로 5초가 지났는지 다시 재서, 시계가 5초 넘게 빠른 기기에는 하나도 안 떴다. 또 서버 저장이 끝나야 떠서 느리면 안 눌린 것처럼 보였다
- 고침: 내가 누른 것은 바로 띄우고 서버에서 돌아온 내 것은 다시 띄우지 않음. 기기 시계 비교를 뺌(오래된 것은 서버가 뺌)
- 검증: 로컬에서 서버 3초 지연, 시계 60초 차이로 PC, 휴대폰 크기, 전체화면 확인

## CLS-102 수업 팀(주강사 · 보조강사 · 운영매니저) · 2026-12-22

- 사용자 「각 강의마다 운영자 추가할 수 있게 운영자탭 · 같이 볼 수 있게 · 수업 참여 현황도 여기로」 + 「어떤 역할로 참가하는지 확실히 — 나는 주강사, 김정은 강사님은 보조강사, 나머지는 운영매니저」. 질문지 답: 운영자는 보기만 · 수업 정보 · 학생 정보 둘 다 공유 · /ops 없애기
- DB(yuco-store 202612230300_course_team_roles.sql = docs/sql/20261222_course_team_roles.sql): course_operators.role(assistant|manager, 기본 manager) · can_view_course · my_course_role · course_team(주강사 포함, 메일은 주강사 · 관리자만) · course_add_member/course_remove_member(can_manage_course 검사) · 팀 읽기 정책 5개 · ops_courses = 관리자 · 볼 수 있는 과정. 쓰기 정책은 그대로
- 화면: /me/courses/[slug] 역할 배지 + 팀 수 · 「참여 현황」(components/ops/CourseParticipation, 옛 /ops 본문) · 「운영자」 탭. 팀원은 연필 · 추가 폼 · 고치기 없이 보기만, 차시는 학생 화면 주소로. /ops → /me. 마이페이지 「함께하는 수업」(역할 배지), 「수업 참여 현황」 버튼 뺌
- 검증: 개발 DB 적용. 롤백 트랜잭션 시험 — 보조강사: 역할 assistant · 학생 정보 1행 · 차시 2행 읽힘, 차시 메모 0, 학생 정보 · 차시 고치기 0행, 팀 메일 0개, 팀원의 추가 시도 오류 / 팀 아닌 계정: 전부 0. 주강사 화면에서 보조강사 추가 → 목록 · 배지 · 팀 수 확인 → 빼기. tsc · eslint 새 오류 0
- 못 본 것: 팀원 계정으로 로그인한 화면(권한은 DB 시험으로 확인). 운영 DB · 배포 전

## ME-정리 마이페이지 「관리자 정령 가호」 칸 빼기 · 2026-12-22

- 사용자 「내 수업에서 관리자 정령 가호 설명은 빼도 될듯」. 마이페이지(/me)의 관리자 전용 칸(SpiritPreviewSettings)과 그 칸만 쓰던 조회 · 쿼리 값(spirit-preview) · 안 쓰이던 서버 액션(spiritPreviewAction.ts)을 지움
- 그대로 둔 것: 마을 안 관리자 가호 선택기(AdminSpiritPicker) · lib/space/spiritPreview(마을 API가 씀). DB 변경 없음
- 검증: tsc 통과(기존 lunar-typescript 오류만), eslint app/me 오류 0 · 기존 경고 4. 개발 서버 /me(관리자 계정)에서 칸이 사라진 것 확인
- 운영 배포 전 — 강사 확인 뒤 master push

## PRAC-33~37 채점 속도 · 3주차 세 과목 운영 공개 · 2026-12-18

- 사용자 「둘다」(2026-12-18): 채점 속도 수정(e89d6b6)과 세 과목(검증과 구조화 출력 · RAG 기초 · 보안과 명세) 공개, 파이썬 활용 · 데이터분석은 준비 중(845a15a)
- 운영 정답 키 638 → 820줄(pick 119 · fill 47 · blanks 218 · output 436). supabase 3.7.0이 PC 앱 제어 정책에 막혀 사용자 허락(「3.6.0 써」)으로 `--cli=3.6.0` 옵션 추가해 실행
- 2·3·4일차 웹교안 마지막 장 「복습 문제」 카드 업로드(운영 · 개발 lecture-decks). 올리기 전 원격본 = 로컬 백업 확인. 같은 이름 파일은 덮어쓰기가 안 돼 지우고 다시 올림
- 되돌리기: Vercel 이전 배포(bd4662c, e89d6b6) · 이전 커밋에서 키 스크립트 재실행 · 교안은 class-flow-merged `_backup-lectures/sesac2-w3-before-review-cards-20261218/`

## PRAC-08 빈칸 놀이터 문제은행 · 2026-12-14

- 사용자 「다른 문제들도 카테고리마다 분류해서 넣어봐」 · 「자격증은 기출문제 따로」 · 「복원 문제라고 써두면 될걸?」 · 카드 「열어서 복원 문제로 넣기」(bigbun-practice 읽기만).
- 첫 화면을 분야 > 과목 트리로(lib/practice/tree.ts). 자료실 827문제(content/practice/bank.json), 빅분기 실기 85문제(content/practice/cert.json) — 둘 다 서버 전용, 화면에는 id·제목·단원만, 정답은 /api/practice/bank로.
- 검증: tsc · eslint(바뀐 폴더) · next build 통과, 테스트 420 중 416 통과(실패 4개는 origin/master에서도 같은 마을 테스트). 로그인 없이 그리는 임시 화면으로 크롬 확인(generated/worklog/2026-12-14/PRAC-08), 임시 화면은 지움. 로그인한 채 채점·정답 보기 API는 화면에서 아직 못 눌러 봄.
- DB 변경 없음.
- 운영 배포(사용자 카드 「master에 push해 운영 배포」): 828cf79 push가 Vercel 배포를 시작하지 않아 빈 커밋 b8df97e로 다시 걸어 배포. 운영 크롬(로그인): 분야 화면, 자바 객관식 오답→정답 채점, SQL 정답 보기, 빅분기 복원 문제 출처, 파이썬 기초 3단계 그대로 확인(캡처 08~13). 되돌리기: Vercel에서 dd73f9b 배포로 promote.

## CLS-61 웹교안 첫 연결 403 · 2026-12-07

- 원인: 교안 연결 전 통과증을 요청하지만 학생용 조건(이미 연결된 교안)만 검사함. WebDeckConnect는 실패도 숨기고 다시 시도하지 않았음.
- 변경: canReadSessionLecture에서 기존 isTeacherOf로 서버 세션 토큰 검증. WebDeckConnect는 기존 patch 명령 성공 후 같은 x-teacher-token으로 통과증 요청, 이후 webDeck 연결. 통과증 API는 세션 생성 안 함. 토큰을 쿼리/링크에 넣지 않음. SpeakerNotes에도 동일 인증 적용, 연결 실패 안내/재시도 추가.
- 권한 범위: 기존 실시간 수업은 계정 역할이 아닌 최초 세션 토큰 소유자를 강사로 판단함. 이 모델 자체는 유지. 미생성 코드·형식만 맞는 임의 토큰·다른 세션 토큰으로 통과증을 바로 받는 것은 거부. 기존 수업 생성 API의 최초 토큰 소유 정책을 계정 기반으로 강화한 것은 아님.
- 검증: tsc 통과, eslint app components lib 오류 0/기존 경고 4, node --test tests/*.test.mjs 350/350. 실제 저장소의 미생성/빈/연결된 세션 권한, 실제 GET 핸들러 403/302·경로 검증, 클라이언트 초기화→통과증→연결 순서 및 실패 중단 테스트 추가. diff --check 통과.
- 남은 확인: 사용자 재현 URL에서 새로고침 후 실제 교안 렌더링·CLS-60 혼자 보기 검증. 이번 수정은 브라우저 재검증하지 않음. 교안 엔진 변경 없음. 커밋·푸시·배포·노션 수정 안 함.

## CLS-60 학생 웹교안 혼자 넘기기 · 2026-12-07

- 일반·전체화면에서 내 장/단계를 따로 보관, 이전/다음·화살표·강사 현재 위치 복귀. 다른 장의 퀴즈 제출과 현재 정답 공개 적용 차단. 과정 홈/일자 임베드·새 창 링크에 course/day/key 통과증 적용(live 없음).
- 검증: tsc 성공, eslint app components lib 오류 0/기존 경고 4, 테스트 345/345, 최종 UI 수정 후 tsc·변경 컴포넌트 lint 재통과. 기존 3311 서버 학생 GET 200·무권한 통과증 GET 403. 새 서버 시작은 포트 점유로 실패.
- 미확인: Aside Windows 인증 키 접근 오류로 실제 브라우저 조작·모바일·과정 공유키 흐름 미검증. 세션 종료 필드는 없고 저장된 교안이 남아 있는 동안 혼자 보기 가능; 삭제 후 복원은 추가 안 함.
- 엔진 수정 없음(버킷 재업로드 불필요). 노션은 사용자 지시로 수정 안 함. 커밋·푸시·배포 안 함.
- 재현 순서와 제약: generated/worklog/2026-12-07/CLS-60/verification.md. 체크리스트 구현 완료와 화면 미검증 분리.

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
- 2026-12-02 휴대폰에서 Shift 안내가 나오던 것 고침(GAME-53)·자판 안내 글 정리, 유튜브 구석 화면·전광판에 닫기(GAME-60). PC 1300·휴대폰 390 확인. 배포 전
- 2026-12-02 GAME-53·60·62 화면 고침 운영 배포 a0e9a11(앱만), 운영 번들 글자 확인
- 2026-12-02 회원 의견: 헤더에 레벨·발자국(누르면 내역, 마을에서 바뀌면 바로 갱신), 메인에 마을 바로가기(로그인 전이면 로그인 거쳐 마을, 마을이 닫힌 회원에겐 안 보임), 마을 대화창을 채팅 바 위에 붙임. 휴대폰 폭에선 헤더 ClassFlow 글자 숨김. 배포 전
- 2026-12-02 헤더 발자국·레벨, 메인 마을 바로가기, 대화창 붙이기 운영 배포 0d6669b. 운영에서 헤더 칩·메인 띠·대화창 CSS 확인. 우편함 접수 10통 읽음(정리: 노션 GAME-62)
- 2026-12-02 레벨을 경험치 막대로(발자국과 따로), 우편함 신고 버그 3건: 걸을 때 뒤로 당겨짐(서버 걸음 값을 통에 모아 씀, 시험 추가), 벤치·카페 의자 막기, 우편함 그림 눌러도 열림. 배포 전(서버 교체 필요)
- 2026-12-02 메인 이벤트 배너(소개 영상 자리, 6초 자동 넘김·멈춤·밀어 넘기기·움직임 줄이기 존중): 마을·출석 도장·꼬마 AI·퀴즈 대결·1분 소개 영상. 그림은 로컬 시험 마을 실제 화면(public/home). 마을이 닫힌 회원에겐 영상만. 아래 마을 띠는 뺌. 배포 전
- 2026-12-02 배너에 12월 한정 크리스마스 의상 선물 슬라이드(12월에만 보임, 알 열러 가기 → /me). 캐릭터 조건표 v4(Lv.N에 획득 · 구매 시 발자국 N): generated/characters/2026-12-01/character-conditions-v4.xlsx. 앱에는 아직 v1 얻는 방법 문구·자동 획득 없음. 배포 전
- 2026-12-02 조건표 v4 앱에 넣음: DB 202612020003_level_characters(레벨 닿으면 가입 알 나머지 5명 Lv.2~6·보미 Lv.7·준 Lv.8 자동 지급, source level, 시험 2개·DB 220 통과), /api/space/level, 레벨업 창·캐릭터 획득 창(수업 화면에선 미룸), 얻는 방법 문구 v4(roster.json 저장소 업로드 필요), 카드 「Lv.N에 획득」·「구매 시 발자국」. 배포 전
- 2026-12-02 운영 배포: DB 202612020003(레벨 캐릭터), 저장소 roster.json(v4 얻는 방법), 앱 381488f(경험치 막대·버그 고침·메인 배너·레벨업/획득 창), 마을 서버 space.mjs(71099e71d9b9, 백업 ~/bak-20261202d, 이미지 태그 before-20261202d). 운영에서 발자국 내역 경험치 막대·헤더 레벨·배너·캐릭터 문구 확인
- 2026-12-02 마을 대화창 넓힘(290→420px, 글 칸 170→210px, 휴대폰은 그대로). 로컬 PC 1300·1024·휴대폰 390 확인. 배포 전
- 2026-12-02 대화창 넓힘 운영 배포 ab19f07(앱만), 운영 CSS 확인
- 2026-12-02 마을 대화 링크를 누르면 열림: http·https만 링크(javascript:·data:·아이디 붙은 주소는 글자 그대로), 우리 사이트는 새 탭 바로, 바깥 사이트는 가는 곳(도메인·전체 주소)을 보여 주는 확인 창 뒤 새 탭(noopener·noreferrer). 시험 3개(앱 190). 배포 전
- 2026-12-02 대화 링크 열기 운영 배포 82486ba(앱만), 운영 번들에 확인 창·rel 확인
- 2026-12-02 귓속말(사람 메뉴 🤫, 채팅칸에 상대 표시, 대화창에만·말풍선 없음, 서버에 저장 안 함, 차단·집중 존중, 대화창 이름 눌러 답장, 마을 서버 시험 29), 미니맵 무대에 노래 나올 때 음파 막대. 배포 전(마을 서버 교체 필요)
- 2026-12-02 GAME-64 강의 도서관(문 앞 서면 책장: 유코스토어 전자책·녹화 강의 + 클래스플로우 유튜브 강의, 없으면 「아직 올라온 …이 없어요」), 카페 → 라이브 강의실(문 앞 서면 라이브 강의 목록 → 공간이동), 건물 이름표·E 안내, 관리자 옷장 모든 캐릭터·의상(DB 202612020004, 시험 221). 배포 전(마을 서버·DB·STORE_PRODUCT_URL 필요)
- 2026-12-02 GAME-65 크리스마스 선물상자(12월 하루 한 번, 알20·발자국40·꽝40, 알은 1~16번 기본70·희귀25·전설5, 중복 20/50/150, 상자 발자국 경험치 제외; DB 202612020005·시험 223), 트리 밑 선물 E·이름표, 메인 배너 슬라이드. 라이브 강의실 건물 그림(코덱스, liveroom.webp 1114px). 배포 전(DB·저장소 liveroom.webp·마을 서버)
- 2026-12-02 운영: DB 202612020004·0005, 저장소 space/liveroom.webp, 앱 67e891d 배포(마을 서버는 AWS 로그인 풀려 대기). 메인 배치 바꿈: 헤더 아래 전체 너비 배너(안 내용만 가운데), 배너 단추 뺌, 제목 옆 마을 단추 하나(배포 전)
- 2026-12-02 마을 서버 space.mjs 교체(귓속말, f1c17080c921, 백업 ~/bak-20261202e, 이미지 before-20261202e, ring 403). 운영 번들·도서관 API 200(0권)·레벨 API 확인. 메인 배치 7a4734a는 배포 전
- 2026-12-02 메인 배너: 마을 장 색을 먹색 → 모카(헤더와 구분), 그림 칸이 배너 높이를 꽉 채우게(absolute inset-0). 배포 전
- 2026-12-02 이름표 있는 그림을 눌러도 열림(트리 밑 선물·도서관·라이브 강의실·우편함), 관리자는 선물상자 제한 없이 「한 번 더 열기」(DB 202612020006, 시험 224). 배포 전
- 2026-12-02 운영: DB 202612020006(관리자 선물상자), 앱 2d164c0(새 메인·그림 눌러 열기). 운영 메인 배너 전체 너비·맨 위·마을 링크 1개 확인. 직업 의상 동작 017~060 완료(44명), 061~096 진행 중
- 2026-12-02 GAME-56 꼬마 AI 다음 등장 카운트다운(마을 위 작게, 들어올 때·사라질 때 서버가 남은 시간 보냄, 마을 서버 시험 30). 배포 전(마을 서버 교체 필요)
- 2026-12-02 선물상자 의상(알20·의상10·발자국40·꽝30, 가진 캐릭터의 없는 의상: 크리스마스 1~6·직업 1~16, 없으면 발자국 10; DB 202612020007·시험 225), 내 모습 바꾸기에 나이·직업·MBTI. 배포 전
- 2026-12-02 운영: DB 202612020007(상자 의상), 앱 c73eda2, 마을 서버 space.mjs(카운트다운, 2f5d9c2293ee, 백업 ~/bak-20261202f, 이미지 before-20261202f, ring 403). 운영 번들·관리자 옷장 100명·나이/직업/MBTI 확인
- 2026-12-02 꼬마 AI 카운트다운을 오른쪽 확대 단추 바로 위로 옮기고 꼬마 AI 그림 + 시간으로 작게(휴대폰·대화창 열림도 위치 맞춤). 배포 전(앱만)
- 2026-12-02 내 캐릭터 카드: 대표 캐릭터도 아래 줄에 직업이 보이고, 「대표」는 카드 왼쪽 위 표시로. 배포 전
- 2026-12-02 선물상자 의상 중복도 나오게(이미 있으면 발자국 10, DB 202612020008·시험 226), 창 문구. 내 캐릭터 카드 대표 표시는 운영 adeba99에서 확인. 배포 전
- 2026-12-02 운영: DB 202612020008(상자 의상 중복 → 발자국 10), 앱 e2e7897, 운영 번들 확인
- 2026-12-02 캐릭터 카드 얻는 방법을 줄마다 나눔(획득 · 알 · 구매), 가입 알 문구 짧게. 배포 전
- 2026-12-02 선물상자 문구 「알」→「캐릭터」(알에서 나왔어요 → 새 캐릭터가 나왔어요, 확률·배너 칩). 캐릭터 카드 획득·알·구매 운영 78290c9 확인. 배포 전
- 2026-12-02 수업 화면 마을 가기: 학생 단추 줄에서 빼고 슬라이드 위 한 줄 띠(포인트 색), 강사 화면에도(새 탭). 배포 전
- 2026-12-02 운영: 앱 e96dd4b(상자 문구 알→캐릭터, 수업 화면 마을 띠). 운영 번들 확인. 구매 값·레벨 밸런스는 그대로 두기로(사용자 결정)
- 2026-12-02 GAME-71 광장 게시판: 그림 위 최신 공지·이번 달 MVP 1위, 누르면 공지 5개·명예의 전당(참여 MVP·꼬마 AI 사냥꾼·대결왕 상위 3), 관리자 공지 쓰기·지우기(DB 202612020009·시험 227). 첫 공지 4개는 배포 때 manual/20261202_village_notices.sql. 배포 전
- 2026-12-02 게시판 창을 탭으로(공지사항 · 명예의 전당, 안에서 상 종류 탭) — 닉네임이 잘리지 않게. 배포 전
- 2026-12-02 미니맵: 퍼지는 원이 지도 가운데 기준으로 커져 엉뚱한 곳에서 움직이던 것 고침(transform-box), 작은 지도를 누르면 큰 지도(✕·Esc·바깥 누르면 닫힘, 누른 곳으로 걸어가며 닫힘). 배포 전
- 2026-12-02 운영: DB 202612020009(게시판), 첫 공지 4개, 앱 0f4a874(게시판·큰 지도·미니맵 원). 운영 게시판 API: 공지 4, 12월 MVP(참여 호기리 20·대결 Iny 4·꼬마 AI 동률 1) 확인
- 2026-12-02 운영: DB 202612020010 명예의 전당에서 관리자 빼기(시험 228). 운영 확인: 참여 호기리·조창제·조고구마, 꼬마 AI 호기리·김뚝딱·조고구마, 대결 Iny·J lisa·조고구마
- 2026-12-02 GAME-72 광장 할인마트(매점): 직업 의상 발자국 구매, 신상 7일 80% 파격세일(100→20), 내 캐릭터 의상만, 이름표 파격세일 뱃지(DB 202612020011·시험 229, 직업 1~16번 오늘 출시로 올림). 배포 전
- 2026-12-02 GAME-30·43 중세 왕국 17~32 카드 영상·목소리 연결: Kling 3.0 10초 16개(240크레딧), ElevenLabs v4 음성(약 10.6크레딧, 7명은 나이 필터로 다시 만듦). `video/castle/caption.py`로 `site/v2/017~032.mp4`(540×720·소리)와 자막 시각 → `lib/characters/lines.ts`. `VIDEO_IDS`에 17~32 추가하고 앞뒤 걷기·직업 의상 목록은 새 `OFFICE_IDS`(1~16)로 분리. 저장소 업로드 16개(5,464,686바이트 일치). 공유 체크아웃의 다른 미배포 커밋(GAME-73)을 피해 origin/master 위에 따로 커밋해 218b2ee 운영 배포(테스트 199·tsc·eslint 통과). 이 브랜치는 origin/master를 합치면 들어옴
- 2026-12-05 GAME-30·43 판타지 모험대 33~48 카드 영상·자막 연결: 말하는 버전(목소리 먼저 ElevenLabs v4 → Kling 3.0 10초, 실수 2건 포함 영상 285크레딧·목소리 약 11.5). `video/fantasy/caption.py`로 `site/v2/033~048.mp4`, 자막 시각은 `video/fantasy/align.py`(faster-whisper 단어 시각)로 말소리에 맞춰 `lib/characters/lines.ts`. `VIDEO_IDS`에 `FANTASY_IDS` 추가. 저장소 업로드 16개(다시 받아 비교 16/16 일치, 5,227,843바이트). origin/master 위에 따로 커밋해 4905acc 운영 배포(테스트 258·tsc·eslint 통과), 운영 로제 카드에서 영상·자막 확인. 이 브랜치는 origin/master를 합치면 들어옴
- 2026-12-06 레오(30) 목소리 Arthur→Gideon: 카드 `site/v2/030.mp4` 운영 저장소 교체(지우고 다시 올림, 다시 받아 304,774바이트 일치), 자막 시각 0.2/4.1/7.1초로 origin/master 위에 따로 커밋해 c7b9689 운영 배포(Vercel success). 운영 레오 카드에서 새 영상·자막 확인. 이 브랜치 lines.ts에도 같은 줄 반영돼 있음
- 2026-12-06 중세 왕국 소개영상 CHAPTER 2 운영 반영(e53348c): 중세 왕국 입장 시 자동 재생·다시 보지 않기, 영상 중 왕국 노래 멈춤. 배너·공지는 사용자가 영상만 요청해 넣지 않음
- 2026-12-06 TIMER-01·01b·02·03c·04·05 남은 시간 타이머(운영 반영 fd81fdb): 우측 상단 「⏱ 타이머」 → 이름표(쉬는 시간·점심시간·실습 시간)·「몇 분 동안/몇 시까지」·모두의 화면 앞 큰 팝업(작게 보기)·유튜브 음악(강사 화면만, 큰 팝업에선 영상 크게, 접어도 이어 재생)·마지막 1분 색·10초 깜빡임·종료음. `lib/live/timer.ts`, `components/lecture/LiveTimer.tsx`, 서버 patch `checkTimer`. 테스트 273·tsc·eslint 통과, 로컬 강사·학생·발표 화면 확인. 캡처 generated/worklog/2026-12-06/TIMER-01. 남은 것: 다른 기기 시계 차이·강의장 스피커 확인, LEGAL-17(유튜브 재생기 처리방침)
- 2026-12-06 로컬 class-flow-merged가 origin/master보다 46커밋 뒤(앞선 것 0)라 옛 화면이 보이던 것 정리: 남아 있던 미커밋 변경(소개영상·자막·레오 목소리)은 master에 이미 있음을 파일별로 확인, master에 없던 기록 6줄만 d12f9d4로 올림. 옛 사본은 stash(「2026-12-06 master에 이미 있는 옛 사본…」)로 보관 후 master로 fast-forward
- 2026-12-06 타이머 운영 배포: fd81fdb를 master에 push → Vercel 배포 성공(GitHub 상태 「Deployment has completed」), 운영 강사 화면 스크립트에 「새 타이머로 바꾸기」 포함 확인
- 2026-12-06 3-4 노션식 과정 운영(CLS-00~32·LEGAL-20·21) 체크리스트 추가 — 기준 노션 AI PM 학생 공유자료·일자 페이지(26.11.03)·미션 가이드 M41·갤러리 구조 확인. 설계 docs/notion-style-course-design.md(과정 홈 블록·일자 class_days·차시 day_id·도전 갤러리). 타이머 LEGAL 번호를 19로 바꿈(캐릭터 영상 LEGAL-17과 겹침)
- 2026-12-06 CLS-00 개발 DB(yuco-store-dev) 202612060004_class_days 적용: 과정 기간·기관, 일자(class_days)·과정 홈 칸(course_blocks)·강사 메모(course_notes), 차시 day_id·code, days_for_viewer·blocks_for_viewer·my_courses. 권한 확인 checks/cls_verify.sql(rollback, 남은 데이터 0). lib/course/days.ts·dayStore.ts, tests/classDays 7개, 전체 280 통과. 운영 DB는 아직
- 2026-12-06 CLS-01·02 구현: /me 「내 과정」(강사·관리자만, my_courses) · /me/courses/new · /me/courses/[과정](학생 링크·일자 목록·과정 정보). 테스트 9개(전체 282)·tsc·eslint, 비로그인 307. 로그인한 화면 확인은 대기
- 2026-12-06 CLS-01·02 크롬(강사 계정)에서 확인: 「내 과정」 칸, 새 과정 sesac-ax-planner-2(업스테이지·2027-01-07~05-18·준비 중) 개발 DB에 생성 → 과정 페이지 이동. 공개 범위 짧은 이름 「준비」→「준비 중」 고침. 캡처 generated/worklog/2026-12-06/CLS-01, 노션 기록

## 2026-12-06 노션 기록 이름 규칙
- 사용자 요청 「통일성 있게 좀 기록해, 규칙 만들어서」 → 규칙 `~/.claude/skills/project-workflow-log/references/naming-rules.md` (전역 CLAUDE.md·스킬에서 가리킴), 노션 프로젝트 페이지 「기록 규칙」 절
- 프로젝트 최상위에 흩어진 기능 페이지 15개를 분류 페이지로 옮김, 새 분류 「과정 · 일자별 수업자료」(CLS) 추가, 분류 페이지 8개에 아이콘, 기능 페이지 아이콘 제거
- 제목 고침 약 30개(부제 `—`·`:` → ` · `, `아이디어:` → `IDEA`, `추후` 삭제, ID 없던 것에 LIVE-UI-01·02, CHAR-VID-01·02, SPEC·PLAN·LOG 붙임)
- 남은 것: 노션에서 같은 ID를 다른 일에 쓴 페이지(GAME-82·83·84·93·94·95·38) — 2026-12-07 정리함(아래)

## 2026-12-06~07 CLS-10·12·13 일자 추가 · 일자 페이지 · 일자 실습
- 강사: 과정 페이지 「+ 일자 추가」, 일자 편집 `/me/courses/[slug]/d/[day]`(교안·웹교안·추가 자료·숨김·지우기·실습 붙이기/빼기·🔒 일자 메모)
- 학생: `/courses/[slug]/d/[day]` 교안 + 📝 실습가이드 | 🖼️ 실습갤러리, 학생 과정 페이지 「수업 일자」
- 검증: tsc 통과, eslint 오류 0, node --test 283 통과, 크롬(관리자 계정)에서 일자 추가→실습 붙이기→학생 화면 확인
- 캡처: generated/worklog/2026-12-06/CLS-10/
- 노션: https://www.notion.so/42eabd06af5381848d0ac8e5bea4df1d
- 개발 DB에 확인용 일자 2027-01-07 · 「M01 확인용 실습」 남음. 운영 DB 미적용

## 2026-12-07 겹친 작업 번호 정리 (사용자 「응, 번호 정리해」)

- 기준: 코드 주석·커밋·캡처 폴더에 이미 쓰인 쪽이 번호를 지키고, 다른 쪽은 새 번호(체크리스트 마지막 GAME-99 다음)
- 노션 제목 바꿈 + 본문 맨 위에 「번호 바꿈」 한 줄
  - GAME-82 팀 구역 화면 공유 → **GAME-100** (82는 아기 드래곤 펫)
  - GAME-83 하루 발자국 1000 제한 → **GAME-101** (83은 펫 진화)
  - GAME-84 의자 겹쳐 앉기 · 랜덤 닉네임 · 보유 발자국 → **GAME-102** (84는 OX 퀴즈존)
  - GAME-84 왕관 안 보이던 문제 → **GAME-84b** (OX 퀴즈존 후속)
  - GAME-94 숨바꼭질 → **GAME-103** (94는 희귀·전설 등급)
  - GAME-95(12-06) 수업만 듣는 학생 발자국 쓸모 → **GAME-104** (95는 12-04 마을 손보기)
- 체크리스트: GAME-94 숨바꼭질 → GAME-103, LEGAL-12 연말모임 설문 → **LEGAL-22**, 체크리스트에 없던 GAME-100·101·102·104 줄 추가
- 그대로 둔 것: GAME-38 두 쪽·GAME-93 두 쪽은 같은 일(제안 → 개발)이라 규칙상 허용. 게임 분류 페이지의 빈 줄 하나 지움
- 규칙 추가: naming-rules.md 「번호가 겹쳤을 때」

## 2026-12-07 CLS-03·05·06·07·08 과정 홈 칸 · 수업 일정 표 · 이전 수업자료

- 강사 `/me/courses/[slug]` 「과정 홈 칸」: 종류(공지·참고 링크·수업자료·커리큘럼·추가 학습자료·프로젝트) 고르고 「+ 칸 추가」 → 그 칸이 펼쳐짐 → 제목·내용(마크다운)·링크(「이름 | 주소」 60줄)·학생에게 보이기 → 「칸 저장」, ↑/↓ 순서, 지우기. 강사 연락처 칸은 LEGAL-20 뒤(CLS-04)
- 학생 `/courses/[slug]`: 공지 펼친 카드 → 「수업자료」 오늘/다음 수업 카드 · 다가오는 수업 · 「🗂️ 이전 수업자료」 접힘 · 「📅 전체 수업 일정」 표(접힘) → 나머지 칸 접힘 → 차시
- 코드: `lib/course/days.ts`(parseBlockInput · moveInOrder · scheduleDate), `lib/course/dayStore.ts`(create/update/delete/moveBlock), `app/me/courses/dayActions.ts`·`dayUi.tsx`, `app/courses/[slug]/blocks.tsx`·`page.tsx`. DB는 CLS-00 표·함수 그대로(새 마이그레이션 없음)
- 검증: tsc 통과, 테스트 286개 통과(새 3개), eslint 오류 없음. 크롬: 공지 만들기·저장, 팀플 링크 칸 3줄, ↑ 위로, 학생 화면 공지·다음 수업·이전 수업자료·일정 표 확인, 확인용 일자 2개 만들고 「이 일자 지우기」로 지움(일자 지우기 첫 확인)
- 캡처: generated/worklog/2026-12-07/CLS-03/
- 개발 DB에 남은 확인용 데이터: sesac-ax-planner-2의 「과정 공지」 「팀플 링크」 칸
- 못 본 것: 학생(비주인) 계정으로 숨긴 칸이 안 보이는지 — DB 함수(blocks_for_viewer) 규칙에 기댐, 모바일 375px
- 노션: https://www.notion.so/42fabd06af538144b83fecc794a1bf51

## 2026-12-07 움직이는 교안 시안 · 강사 흐름 태스크 정리 (CLS-40~49, GAME-105, LEGAL-23)
- 사용자 요청을 체크리스트 「강사 흐름 · 움직이는 교안」에 모두 적음: 강사 → 수업 만들기 → 차시 만들기, 공유 링크로 학생에게 교안 바로, 참여한 수업을 학생 마이페이지에서 복습, 강사 실시간 화면에 움직이는 교안, 실습 장 뒤 실습가이드·갤러리 올리기, PDF 내려받기, 스토리 장 힉스필드, 녹화용 보기
- 웹교안 시안: 새싹 2기 3주차 1일 1~10장 `content/lectures/sesac2-w3d1/index.html`. PPT 내용·강의 대본을 바탕으로 장마다 새로 짜고 움직임과 PPT 그림 에셋을 넣음. 처음엔 PPT를 SVG로 그대로 옮겼으나(`scripts/build-deck.py`, `content/decks/`) 사용자가 「그대로 옮기라는 게 아니라」 해서 방향 바꿈
- `content/decks/`·`content/lectures/`는 업스테이지 저작물이라 .gitignore에 넣음(LEGAL-21)
- GAME-105: 강사 화면 마을 띠를 학생 화면과 같은 버튼 모양으로(12-05에 얇게 줄였던 것). tsc 통과, 화면 확인 전
- 결정 대기: 「수업 = 과정, 차시 = 하루 수업(일자)」로 이름을 맞출지

## 2026-12-07 CLS-40·41 강사 → 수업 만들기 → 차시 만들기 · GAME-105 마을 버튼 확인

- 사용자: 「강사를 눌렀을때 -> 수업 만들기가 나오면 가장 좋을거같고 -> 수업 만들기 다음엔 차시 만들기」, 용어 확정 「응, 그렇게」(수업 = 과정, 차시 = 하루 수업)
- 새 화면 `app/me/courses/page.tsx` 「내 수업」: 수업 목록 + 「+ 수업 만들기」, 수업이 없으면 `/me/courses/new`로 바로. 아래에 「바로 수업 열기」(교안 없이 PDF)
- `components/AppHeader.tsx`: 수업 화면 밖에서 「강사」 → `/me/courses`. 강사·학생 화면 안에서는 같은 세션 강사 화면으로(기존 전환 유지). 안 쓰게 된 newCode 지움
- `components/home/HomeEntry.tsx`: 강사 카드 「수업 열기 / PDF 올리러 가기」 → 「수업 만들기 →」 + 작은 「준비 없이 PDF로 바로 수업 열기」
- `app/me/courses/actions.ts`: 새 수업 저장 뒤 `/me/courses/[slug]?new=1` → 수업 페이지 맨 앞 「첫 차시 만들기」 칸(차시 칸의 같은 폼은 그동안 숨김) → 「+ 차시 추가」 → 차시 페이지
- 문구: `app/me/courses/*`·`app/me/page.tsx`·`lib/course/days.ts`·`dayStore.ts` 과정→수업, 일자→차시, 실습을 부르던 「N차시」→「실습 N」(`app/courses/[slug]/d/[day]` 포함). 「📌 과정 공지」→「📌 수업 공지」(테스트 기대값도)
- 검증: `node --test` 286 통과, `tsc` 통과, eslint 오류 0(기존 경고 3). 크롬에서 홈 강사 카드 → 머리말 강사 → 내 수업 → 수업 만들기(개발 DB 확인용 수업 `flow-check` 생성) → 첫 차시 만들기 → 차시 페이지까지 확인. 강사 실시간 화면 마을 버튼(GAME-105) 확인
- 처음엔 `#days`로 이동시켰더니 첫 차시 칸을 지나쳐 내려가서 이동 표시를 빼고 폼 중복을 없앰
- 캡처: generated/worklog/2026-12-07/CLS-40/, generated/worklog/2026-12-07/GAME-105/
- 노션: https://app.notion.com/p/42fabd06af5381b59d41d5ea901e8701 (캡처 6장 이미지 블록 되읽어 확인)
- 남은 것: 개발 DB에 확인용 수업 `flow-check`(준비 중·나만 보임)와 차시 2026-12-07이 남아 있음. 영상 강의 학생 페이지의 「N차시」는 실습=차시라 그대로 둠

## 2026-12-07 GAME-105 마을 띠를 상단 전체 띠로 (사용자 「마을은 상단에 전체 띠로 넣기로 했잖아」)

- 앞서 강사 화면 띠를 버튼 모양으로만 되돌리고 자리는 슬라이드 아래에 둔 것을 바로잡음
- `components/lecture/VillageStrip.tsx`: 화면 끝에서 끝까지 포인트 색 띠(안쪽 글자는 본문 폭 max-w-5xl). `TeacherView`·`StudentView`: 수업 머리(header) 바로 아래로 옮김 — 강사·학생 같은 자리
- 검증: 테스트 통과, tsc·eslint 통과, 크롬에서 강사·학생 화면 확인. 캡처 generated/worklog/2026-12-07/GAME-105/02·03

## 2026-12-07 CLS-42 공유 링크 하나로 학생에게 교안이 바로 · 실시간 수업 따라가기

- 사용자: 「세팅해놓고 학생들한테 공유하면 학생들한텐 강의교안이 바로 뜨도록」
- DB: yuco-store `supabase/migrations/202612070005_class_day_live.sql` — class_days.live_code(영문 소문자·숫자 8~16자). **개발 DB(yuco-store-dev)만 적용**, 운영 DB 미적용. days_for_viewer(d.*)가 함께 돌려줌, 쓰기는 기존 can_manage_course 정책
- 코드를 날짜·id에서 만들지 않은 이유: 실시간 수업은 처음 연 사람이 강사가 되므로, 학생이 알 수 있는 코드면 강사보다 먼저 /teacher/코드를 열어 강사 권한을 가져갈 수 있음 → 강사가 누를 때 서버가 randomBytes로 만듦
- `lib/course/days.ts`: newLiveCode · cleanLiveCode · embedDeckUrl(드라이브 /preview, 슬라이드 /embed, https PDF만), `dayStore.ts` setDayLiveCode, 테스트 2개 추가(전체 288 통과)
- 강사 차시 페이지: 「▶ 실시간 수업 시작」(startDayLive → /teacher/코드), 진행 중이면 「강사 화면 열기 → · 수업 끝내기」. 수업 페이지 차시 목록에 「오늘 수업」 「🔴 실시간」 표시
- 학생 수업 홈(공유 링크)·차시 페이지: `app/courses/[slug]/deck.tsx` LiveJoin(실시간 수업 들어가기) + DeckEmbed(교안 바로 보기, 안 보이면 새 창). sandbox는 크롬 PDF 보기를 막아서 뺌
- 학생 대기 문구: 「이 코드로 열린 수업을 찾지 못했어요」 → 「강사님이 아직 수업 화면을 열지 않았어요. 열리면 이 화면이 저절로 바뀌어요」(링크로 먼저 들어온 학생이 틀린 코드로 오해하지 않게)
- 크롬 확인(개발 DB 확인용 수업 flow-check를 링크 공개로 바꿈): 공유 링크 → 교안 바로 보임 → 강사 실시간 시작 → 학생 「실시간 수업 들어가기」 → 대기 → 강사가 샘플 자료 열자 저절로 들어감 → 강사가 다음 장 → 학생 2/61로 따라감 → 수업 끝내기 → 버튼 사라짐
- 확인 중 발견: w3.org 확인용 PDF는 그 서버가 다른 사이트 안에 보이기를 막아 빈 칸 → 「안 보이면 새 창으로 열기」 추가. 구글 드라이브·우리 PDF 올리기(CLS-11)는 문제없음
- 캡처: generated/worklog/2026-12-07/CLS-42/
- 노션: https://app.notion.com/p/42fabd06af538178adfbd18914e6ecfd (캡처 6장 되읽어 확인)
- 남은 것: 강사 화면이 차시 교안을 자동으로 불러오기(CLS-11·44), 운영 DB 0005, 개발 DB flow-check(링크 공개 · 차시 1 · 확인용 PDF 주소) 남아 있음

## 2026-12-07 CLS-44 움직이는 교안을 강사 실시간 화면에

- 교안 파일: `app/lectures/[...path]/route.ts` — `content/lectures/` 파일을 `/lectures/...`로 내줌. 점으로 시작하는 이름·폴더 밖 경로 차단, `X-Frame-Options: SAMEORIGIN`·`frame-ancestors 'self'`·`X-Robots-Tag: noindex`. `next.config.ts`는 /lectures/ 에서만 DENY 두 줄을 뺌
- 규칙: `lib/lecture/webDeck.ts`(주소 검사·교안 HTML에서 장/단계 읽기·→ 가 단계 먼저인지), 세션 상태 `webDeck`·`webStep`, 실시간 명령 `webDeck`(PDF 없으면 웹교안 장으로 수업 구성)
- 화면: `WebDeckFrame`(16:9 iframe, postMessage `cf-goto`/`cf-key`/`cf-ready`), `SlideStage`·`PresentView`·`StudentView`·`TeacherView` 연결, 강사 「🎞 움직이는 교안」 칸(`WebDeckConnect`), 학생 PDF 내려받기는 웹교안만인 수업에서 숨김, 발표 시작 때 단추 초점 풀기
- 교안 엔진(`content/lectures/sesac2-w3d1/index.html`, git 밖): `?live=1`로 끼워 넣으면 아래 막대 숨기고 넘김은 부모 화면에 맡김
- 차시: 웹교안에 `/lectures/이름/` 허용(`lectureIndex`·`liveWebDeck`), 「▶ 실시간 수업 시작」 → `/teacher/코드?web=/lectures/이름/` → 자동 연결. DB `202612070006_class_day_local_lecture.sql` 개발 DB 적용(운영 미적용)
- 검증: tsc·eslint 통과, 테스트 294 통과(webDeck 5 + 차시 1 추가). 크롬에서 강사·학생 두 탭으로 단계·판서·전체화면·PDF 뒤 장·차시에서 시작 확인
- 캡처: generated/worklog/2026-12-07/CLS-44/
- 고친 것: 빠른 연타 때 단계를 건너뛰던 문제, 끼워 넣은 교안 아래 검은 띠, 발표 시작 직후 → 가 안 먹던 문제, 개발 서버가 계속 새로고침하던 문제(이전 서버 프로세스가 남아 재시작)
- 노션: https://app.notion.com/p/42fabd06af5381e7bfceeb9da5be303e

## 2026-12-07 CLS-45 웹교안 11~86장 · 교안 안에서 퀴즈 답하기 · CLS-50 수업 발자국

- 11~86장: `content/lectures/sesac2-w3d1/src/`(slides_a·slides_b·kit·gen.css·build_11_86·participation, git 밖)로 생성 → `index.html`의 GEN 구역에 넣음. 실행 순서 `python src/build_11_86.py` → `python src/participation.py`
- 크롬으로 11~86장 전부 확인하며 고침: 1~10장 전역 클래스와 이름 충돌(20장 `.q` 질문 칸이 420px로 커짐, 22장 `.today`가 카드를 제목 위로 올림, 31장 `.out`, 55·57·59장 `.q`, 14장 `.solar`), 35장 기계 그림이 결과 칸을 덮음, 장 표지 제목이 그림과 겹침(`.chapg`), 20장 뒤 그림 흐리게. 장 표지 어두운 배경 판정이 `class="chap"`만 보던 것을 고침
- 퀴즈(사용자: 「위쪽 웹교안에서 참여할수있게」 「휴대폰으로 답하기는 왜 있어?」 「문제랑 선택지 사이에 여백」): 학생은 교안 슬라이드의 보기를 바로 눌러 답함(`WebDeckFrame` cf-pick/cf-quiz, 교안 엔진 paintQuiz), 아래 퀴즈 카드는 강사 화면에만. 교안에 「내 선택」 · 응답 수 · (강사는 늘, 학생은 공개 뒤) 보기별 인원. 「정답 공개」 = 교안 정답·해설 단계, 마지막 단계로 넘겨도 공개. 문제 바로 아래 보기(`.qflow`)
- 발자국(CLS-50, 사용자: 「퀴즈 맞추는거 실습참여하는거」): 정답 공개 뒤 맞힌 퀴즈 10 · 실습 결과 올리기 20, 로그인한 학생 · 정식 수업(차시 live_code)만 · 같은 것 한 번. `lib/live/reward.ts`(판정·서명) · `POST /api/live/[코드]/reward` · `LiveReward`(받으면 「🐾 퀴즈 정답 · 발자국 +10」) · `LabPostForm`. DB yuco-store `202612070007_class_live_reward.sql`(app_secrets · kind `class` · `claim_class_reward`)
- **개발 DB에는 발자국 장부(footprints)가 없음**(게임 표는 운영 DB에만) → 0007 적용 실패, 트랜잭션이라 바뀐 것 없음. 끝까지 시험하려면 운영 DB 0005·0006·0007 + 환경변수 `CLASS_REWARD_SECRET` + app_secrets 같은 값 필요(승인 대기). 지금은 「off」로 조용히 넘어가는 것 확인
- 검증: 테스트 300 통과(발자국 판정·서명 4개 추가), tsc·eslint 통과. 크롬 강사·학생 두 탭(2lgxplmv9u): 학생이 교안 ③ 클릭 → 내 선택·1명 응답, 강사 교안에 보기별 인원 → 정답 공개 → 학생 교안에 정답·해설·인원
- 커밋 3745d74(로컬, push 안 함). 캡처 generated/worklog/2026-12-07/CLS-45/
- 노션: https://app.notion.com/p/42fabd06af538188a5ddce0d958a6968 (캡처 5장 되읽어 확인)

## 2026-12-07 CLS-50 운영 DB 적용 · CLS-51 실시간 참여 랭킹

- CLS-50: 사용자 승인으로 운영 DB(classflow-prod)에 yuco-store 마이그레이션 0004~0007 적용, `app_secrets`에 비밀값(같은 값은 `.env.local`). 확인: 함수 있음 · anon 실행 불가 · 학생이 비밀값 못 읽음 · kind `class` · 되돌리기 시험. 남은 것: Vercel 운영 환경변수 `CLASS_REWARD_SECRET` + 브랜치 배포
- CLS-51(사용자: 「참여도가 높은 학생들 랭킹을 오른쪽에 실시간으로」 · 「녹화강의용은 on/off」 · 「이제 참여패널이 의미없는거 아냐?」 · 「마을 들어갔던 사람은 캐릭터 프사 그대로」): `lib/lecture/ranking.ts`(퀴즈 답 1 · 정답 +2 · 설문/워드 1 · 실습 3, 이름 있는 학생만, 지금 장은 공개 전 정답 점수 안 셈) · `publicState`에 `ranking`(이름·점수만) · `LiveRanking`(오른쪽, 발표 화면은 QR 아래) · 강사 「🏆 랭킹 켜짐/꺼짐」(세션 `ranking`) · 웹교안 퀴즈 장은 발표 화면 참여 패널 뺌 · `/api/live/[코드]/look`(로그인 계정의 마을 대표 캐릭터를 서버가 읽어 명단에 열쇠만, 서버 전용 명령 `look`)
- 검증: 테스트 304 통과, tsc·eslint 통과. 크롬 강사·학생 탭(2lgxplmv9u)에서 공개 전/후 점수, 내 순위, 끄기, 발표 화면 확인. 캐릭터 얼굴은 로컬에 그림이 없어 탭 안에서 대체 그림으로 표시만 확인 — 실제 얼굴은 운영에서 확인 필요. 학생이 `look` 직접 보내면 400
- 캡처 generated/worklog/2026-12-07/CLS-51/
- 노션: https://app.notion.com/p/42fabd06af5381bc9014ce4e6123b65e
- (이어서) 발표 화면 오른쪽 패널(참여 패널·QR·랭킹)을 「오른쪽 패널 접기/펼치기」 한 버튼으로 — 커밋 eb632b2, 노션 CLS-51 페이지에 캡처 2장 추가

## 2026-12-07 CLS-48 힉스필드 스토리 영상 — 장면·비용 정리(생성 전)

- 후보 8장(7·11·14·28·41·54·68·85), 견적 seedance_2_5 5초 480p 15 · 720p 35 · 1080p 80, 10초 720p 70 → 8장 720p 약 350크레딧. 남은 크레딧은 이 연결로 확인 안 됨. 생성은 승인 대기
- 노션: https://app.notion.com/p/42fabd06af538105b0b3cec616fff2c2

## 2026-12-07 CLS-46 실습 가이드 장
- 사용자: 「실습 가이드부터 실습 페이지 다음에 세팅해봐, 업스테이지 가이드를 더 가독성 좋게 화면에 정리」 · 「저 링크 첨부도 해주고」
- 웹교안 `content/lectures/sesac2-w3d1/src/guides.py`(gitignore) — 실습 1~6 뒤 가이드 장 6장(Step 1~3 · 빈칸 클릭 공개 · ✅ 결과 · 🆘 안 될 때 · 도전 N · 링크). 교안 92장, 수업 화면 95장
- `participation.py` 장 id로 원본 번호를 찾아 위치를 매김(퀴즈·실습 연결 유지) · 교안 엔진 링크 클릭은 장 안 넘김 + `cf-links` 알림
- `components/lecture/WebDeckFrame.tsx` 링크 있는 장에서만 학생 iframe 클릭 허용
- 검증: 크롬(교안 미리보기 · 강사/학생 화면 16/95), node --test 304 통과, tsc · eslint 통과
- 노션 https://app.notion.com/p/42fabd06af5381de97e5ff7be2f49f84 · 캡처 generated/worklog/2026-12-07/CLS-46/
- 남은 것: 갤러리 바로 올리기, Colab 링크 공유 설정 확인

## 2026-12-07 CLS-52 움직이는 교안 단계 표시 · 강의 대본 맞추기
- 사용자: 「어디까지 눌러야 이 장이 끝난건지 모르겠어」 · 「해당 장의 강의대본은 ppt에서 뽑아서 기존처럼 넣어줘야해」
- `components/lecture/WebStepDots.tsx`(새) · TeacherView 장 번호 옆 · PresentView 아래 막대 · 교안 엔진 `paintNum()`
- 강의 대본: CLS-46으로 장이 끼면서 12장 뒤 대본이 최대 6장 어긋나던 것 → `parseWebDeckNotes()`로 교안 장 위치대로 대본을 읽음(`SpeakerNotes` `webDeckUrl`). 가이드 장 대본 = PPT 실습 장 대본
- 검증: 크롬 16장 가이드 대본 · 30장 퀴즈 2 대본 일치, 단계 표시 변화 확인, node --test 305 통과, tsc · eslint 통과
- 노션 https://app.notion.com/p/42fabd06af53814fb758eec5783bf87e · 캡처 generated/worklog/2026-12-07/CLS-52/

## 2026-12-07 CLS-53 퀴즈 장 그림 · 참고 문헌 위첨자
- 사용자: 「너무 선택지 말고 비어있어서 재미없어보여, 이미지 필요한 자리는 코덱스 이용해서 만들어서 채워」 · 「[2]? 왜케 커? 작게 붙여야지 참고 문서 붙이는거면」
- 코덱스 이미지 생성으로 퀴즈 15장 그림(assets/quiz-<장>.webp, 640px, 합 약 1.1MB) · `kit.quiz_slide()` 오른쪽 배치 · `build_11_86.small_refs()` 위첨자 (교안 폴더는 gitignore)
- 검증: 크롬 교안 미리보기 28 · 41 · 83 · 35장
- 노션 https://app.notion.com/p/42fabd06af53819a9250eb67a324efd7 · 캡처 generated/worklog/2026-12-07/CLS-53/

## 2026-12-07 CLS-54 퀴즈 장 인포그래픽 · 원본 솔라 스티커
- 사용자: 「퀴즈에 너무 캐릭터만 크게 넣어놧는데, 차라리 퀴즈랑 연관있는 인포그래픽을 만들어서 추가하는게 낫지않나」 · 「위에 헤더는 안넘었으면 좋겠어」 · 「솔라가 다르게생겼어, 기존 캐릭이랑」 · 「기존 ppt에 있던 솔라를 확인해」
- `src/quiz_info.py`(15장 인포그래픽, 정답 안 드러남) · `kit.quiz_slide()` `.qinfo` 카드 · `gen.css` 카드 top 212px(가로줄 185px 아래) · 원본 PPT 스티커 8개 `assets/stk-*.webp` · 코덱스 `assets/quiz-*.webp` 삭제 (교안 폴더는 gitignore)
- 검증: 크롬 교안 미리보기 15장 위치·넘침 스크립트 측정 + 눈 확인(52번 글자 겹침, 25·50번 상자 늘어남 고침)
- 노션 https://app.notion.com/p/42fabd06af538163bfdcc831ccdf1706 · 캡처 generated/worklog/2026-12-07/CLS-54/

## 2026-12-07 CLS-55 실습 가이드 노션식 긴 문서 · 왼쪽 목차
- 사용자: 「줄글과 실제 캡처본을 쭉 보여주라구 노션처럼」 · 「밑으로 쭉내릴수있게 칸 밖으로 꺼내줘야지」 · 「노션처럼 왼쪽에 이런 목차눌러서 바로가는것도 추가해주고 스텝별로」 · 「가로너비 꽉차게 해줘」
- 교안(gitignore): `src/guides.py` 본실습 노트북 → 문서, Colab 셀 캡처 14장 `assets/guide/`, 왼쪽 목차 `.gnav` · 엔진 `docmode`(폭 맞춤, 좁으면 `docnarrow`) · `cf-doc`/`cf-view`/`cf-scroll` 메시지
- 클래스플로우: `WebDeckFrame.tsx` 가이드 장 높이만큼 칸 늘림 + 목차 이동 · `TeacherView`/`StudentView` `has-[[data-doc]]` 가로 꽉 채움 · ‹ › 따라옴
- 검증: 크롬 교안 미리보기 39장 · 클래스플로우 강사 28장 목차 클릭 이동 · 학생 화면 스크롤 · 29장 퀴즈 16:9 그대로 · tsc·eslint
- 남은 제약: 실행 결과 화면 캡처 없음(API 키 · 공유 노트북에 출력 저장 우려)
- 노션 https://app.notion.com/p/42fabd06af53812e87c6d32100295141 · 캡처 generated/worklog/2026-12-07/CLS-55/

## 2026-12-07 CLS-56 강사 화면 아래 도구를 창으로
- 사용자: 「이 밑에 있는것들도 참여 랭킹처럼 별도 모달로 띄워주는게 깔끔할거같기도」
- `components/lecture/ToolDialog.tsx` 새로 · `TeacherView.tsx` 머리글 단추 3개, 아래 details 3개 제거 · `TeacherLink.tsx` 창으로
- 검증: 크롬 강사 화면 세 창 열기·Esc 닫기 · tsc·eslint
- 노션 https://app.notion.com/p/42fabd06af538182ba77f40f009d3d4c · 캡처 generated/worklog/2026-12-07/CLS-56/

## 2026-12-07 CLS-57 결과물 올리기를 가이드 장 밑으로
- 사용자: 「결과물 올리기도 가이드 밑에다 놔줘야할듯」
- 교안 `src/participation.py` 실습 표시 → 가이드 장(13·25·39·53·68·80) · `TeacherView.tsx` `SlideActivities`를 강의 대본 위로
- 검증: 크롬 강사 27장 바 없음 · 28장 가이드 끝 아래 바 · 학생 화면 같음 · tsc·eslint
- 노션 https://app.notion.com/p/42fabd06af53819995bce6fa037a496d · 캡처 generated/worklog/2026-12-07/CLS-57/

## 2026-12-07 CLS-47 교안 PDF 내려받기
- 사용자: 「학생화면에서 pdf다운받을수있는게 없네」
- `content/lectures/sesac2-w3d1/lecture.pdf`(원본 PPT PDF, gitignore) · 라우트 `.pdf` 허용 · `LecturePdfLink.tsx` · 학생 머리글 · 강사 더보기
- 검증: 학생 화면 단추 · lecture.pdf 200 application/pdf · tsc
- 남은 제약: LEGAL-25 — PDF 2쪽 업스테이지 저작권 안내(공유·인쇄물 금지). 학생 배포 허락 확인 전 배포 서버에 올리지 않음
- 노션 https://app.notion.com/p/42fabd06af5381f0b4d3e638027b9156 · 캡처 generated/worklog/2026-12-07/CLS-47/

## 2026-12-07 CLS-58 가이드 Step별 진행 체크
- 사용자: 「가이드 페이지에선 이거 빼주고 대신 step별로 이모지를 달게 만들어줘, 학생들이 몇번째 스텝까지 했는지 체크하게」
- 교안 `src/guides.py`(Step 끝 버튼) · `src/participation.py`(가이드 장 진행 문항 `p: true`) · `gen.css` · `index.html` 누적 숫자·목차 배지
- `lib/lecture/webDeck.ts`·`lib/types.ts` `progress` · `lib/live/server.ts` 진행 문항 전달 · `SlideStage.tsx` 반응 바 숨김 · `QuizItemCard.tsx` 안내 문구 · 테스트 1개 추가
- 검증: 크롬 학생 28장 반응 버튼 0·Step 1 누르면 「여기까지 했어요」 1명·목차 1명 · 강사 카드 1명 응답 · tsc·eslint·node --test
- 남은 제약: 진행 체크도 랭킹 「퀴즈 답 1점」에 들어감
- 노션 https://app.notion.com/p/42fabd06af5381eba48cccbfcbdae507 · 캡처 generated/worklog/2026-12-07/CLS-58/
- 이어서: 사용자 「다했어요 뿐 아니라 하다가 막힌 사람도 누를 버튼이 필요함」「이것도 실시간 수업에서만 사용할 기능임」 → Step마다 🙋 막혔어요 · ✅ 끝났어요(보기 순서 [막힘, 끝]), 목차 🙋N, `cflive`일 때만 표시. 🆘는 윈도우 흑백이라 🙋. 검증: 3399 단독 숨김 · 강사·학생 화면 표시 · tsc·eslint·node --test 13. 캡처 03·04

## 2026-12-07 CLS-43 학생 마이페이지 「내 강의실」 1단계
- 사용자: 「마이페이지 ㄱㄱ」
- `lib/live/mine.ts`(내 응답·진행·결과물만 추림) · `lib/live/server.ts` `readMine` · `app/api/live/[sessionId]/mine/route.ts`(교차 사이트 403·IP당 시간 600회) · `lib/live/joined.ts` 지우기 · `components/me/MyClassroom.tsx` · `app/me/page.tsx`
- 검증: tsc·eslint · node --test mine·joined 7개 · 크롬 /me 수업 3개·실습 진행 표시·지우기 후 2개 · API 400/403/남의 답 없음
- 남은 제약: 이 브라우저에만 기록(계정 저장은 CLS-43b, LEGAL-23 먼저)
- 노션 https://app.notion.com/p/42fabd06af5381009b34c645d533a701 · 캡처 generated/worklog/2026-12-07/CLS-43/

## 2026-12-07 LEGAL-23 내 강의실 참여 기록 처리방침 초안
- 사용자: 「처리방침 초안부터」
- 1단계 반영: `app/(legal)/privacy/page.tsx` 「내 기기에 남는 것」(내 강의실이 식별값을 보내 조회, 저장 안 함) · 5번 목록 지우기 안내 · `lib/legal/documents.ts` 처리방침 판 2026-12-07-draft, 공고 12-07·시행 12-14(초안)
- 2단계 초안: `docs/legal/LEGAL-23-privacy-draft.md` — CLS-43b 배포 때 반영
- 검증: tsc · node --test legal 3개 · 크롬 /privacy
- 남은 제약: 운영 배포 안 함 · 전문가 검토 전(법률 자문 아님)
- 노션 https://app.notion.com/p/42fabd06af5381aaa624efecc6e015b9 · 캡처 generated/worklog/2026-12-07/LEGAL-23/
- (CLS-58 이어서) 사용자 「누가 막혔는지 닉네임을 보여줘야지」 → `QuizItemCard.tsx` 강사 화면 진행 체크 카드 선택지마다 학생 이름 칩, 🙋 막힘 줄 붉게. 명단(roster)·응답 식별자는 강사에게 같은 가명. 크롬 확인, 캡처 CLS-58/05

## 2026-12-07 CLS-43b 내 강의실 계정 저장 (+ LEGAL-23 2단계)
- 무엇: 로그인한 학생이 실시간 수업에 들어오면 계정에 저장 → 다른 기기에서도 마이페이지 「내 강의실」에 보임. 「이 브라우저 기록 가져오기」, 목록에서 지우기(계정+브라우저), 학생 화면 안내 한 줄, 1년 지난 기록 정리
- 파일: `lib/live/classJoins.ts`, `app/api/me/class-joins/route.ts`, `lib/live/joined.ts`(mergeJoins), `components/me/MyClassroom.tsx`, `app/me/page.tsx`, `components/StudentView.tsx`, `lib/live/purgeJob.ts`, 처리방침 `app/(legal)/privacy/page.tsx`
- DB: `yuco-store/server/supabase/migrations/202612070014_class_joins.sql` — 개발 DB(yuco-store-dev)에만 적용. 확인 `checks/class_joins_verify.sql`(rollback): 다른 회원 0건, 직접 넣기·purge 호출 42501, 1년 지난 줄만 삭제
- 검증: node --test joined·mine·webDeck 17개 통과, tsc·ESLint 오류 없음. 크롬: 가져오기 → 두 줄 「계정에 저장됨」, localStorage 지워도 계정 목록 보임(되돌림), 학생 화면 안내, /privacy 새 줄
- 남은 제약: 실제 DB(classflow-prod) 적용·배포는 승인 후. 화면에서 계정 지우기 클릭은 안 해 봄(SQL로만 확인). 처리방침은 초안 — 전문가 검토(LEGAL-09)
- 노션 https://app.notion.com/p/42fabd06af53819cb34ddb7a2241dea5 · LEGAL-23 https://app.notion.com/p/42fabd06af5381aaa624efecc6e015b9 · 캡처 generated/worklog/2026-12-07/CLS-43b/
- 2026-12-07 추가: 실제 DB(classflow-prod)에 `202612070014_class_joins.sql` 적용(사용자 「실제 DB 적용」). 적용 전 표·함수 없음 확인 → 적용 → 읽기 전용 확인: RLS 켜짐, 본인 읽기·지우기 정책 2개, authenticated는 SELECT·DELETE만, anon 권한 0, save는 로그인 회원만, purge는 service_role만, 줄 0개. 가짜 회원 만드는 verify SQL은 실제 DB에서 안 돌림. 코드 배포는 아직
- 2026-12-07 운영 배포: master에 합치면 CLS-43b만이 아니라 운영에 없던 커밋 35개(CLS-00~58 과정·일자·움직이는 교안·참여 랭킹·진행 체크·내 강의실·처리방침 새 판)가 함께 나간다고 알림 → 사용자 「35개 전부 배포」. 운영 DB에 CLS 표 이미 있음 확인, 임시 작업 폴더에서 origin/master와 합치기(충돌 없음)·테스트 339·tsc 통과·교안 원본/비밀 파일 없음 확인 → cbb5ea0 master push → Vercel 「Deployment has completed」. 운영 /privacy 판 2026-12-07-draft·새 줄, 운영 /me 「이 브라우저 기록 가져오기」로 4개 계정 저장 확인. Supabase 대시보드에서 정책 2개·함수 4개 확인(「API DISABLED」는 anon 권한 없음 표시, 개발 DB도 같음). 로컬 브랜치는 master로 fast-forward. 남은 것: LEGAL-24, 처리방침 전문가 검토(LEGAL-09), Vercel `CLASS_REWARD_SECRET`(없으면 CLS-50 발자국 꺼짐). 캡처 06~08

## 2026-12-07 LEGAL-24 참여 랭킹 안내 문구 초안
- 무엇: 참여 랭킹(CLS-51)에 이름·점수·마을 캐릭터 얼굴이 같은 수업에 보인다는 것을 처리방침(「실시간 수업」 줄 + 「참여 랭킹」 문단)과 학생이 이름 적는 두 곳(채팅 참여 이름 창, 결과물 올리기 이름 칸) · 랭킹 카드 아래에 안내. 별명 가능·강사가 끌 수 있음. 처리방침 판 2026-12-07b-draft
- 검증: legal 테스트 3, tsc·ESLint 통과. 크롬 로컬: /privacy 문단, 랭킹 카드, 결과물 올리기 양식(이름 칸 w-44→w-56, 자리표시 글자가 잘려서). 채팅 이름 창은 로컬 채팅이 꺼져 있어 화면 확인 못 함
- 남은 것: 운영 배포, 전문가 검토(LEGAL-09)
- 노션 https://app.notion.com/p/42fabd06af5381ffad61f93195688a71 · 캡처 generated/worklog/2026-12-07/LEGAL-24/
- 2026-12-07 운영 배포(사용자 「운영 배포」): 86592af master push(cbb5ea0 위 fast-forward, 테스트 339 통과) → Vercel 완료 → 운영 /privacy 판 2026-12-07b-draft·「참여 랭킹」 문단 확인. 채팅 이름 창은 운영 수업에서 확인 남음

## 2026-12-07 CLS-43c 내 강의실 실습 올린 수
- 무엇: 「실습 N/M개 결과물 올림」 칩. 실습 번호 기준(실습 장과 가이드 장이 같은 번호라 장 수로 세면 두 번 셈)
- 검증: mine 테스트 4개(labs 확인 추가)·tsc·ESLint 통과, 로컬 /me에 「실습 0/6개 결과물 올림」. 캡처 generated/worklog/2026-12-07/CLS-43c/

## CLS-59 웹교안 비공개 저장소·수업 참여자만 보기 · 2026-12-07 · 노션: https://www.notion.so/42fabd06af53811baf3dcc3ac8634513

- 운영에 웹교안이 없던 원인: content/lectures는 git 제외. Supabase 비공개 버킷 lecture-decks(개발·운영)에 sesac2-w3d1 106개 파일(src 제외) 업로드
- /api/lecture-pass(수업 코드·과정 일자 권한 확인 → 교안 폴더 한정 12시간 서명 쿠키), /lectures 디스크 없으면 버킷+통과증, 링크 전부 통과증 주소로
- 테스트 342개·tsc·eslint(앱) 통과. 운영: 통과증 없음 403 / 통과증 200, 운영 학생 화면 교안 표시 확인. 커밋 02151e7 운영 배포(CLS-43c 46a4625 함께)
- 캡처: generated/worklog/2026-12-07/CLS-59, CLS-43c(노션 https://www.notion.so/42fabd06af538197ad74e2e59bcea7f6)
- 남은 것: 새 교안은 버킷에 따로 올려야 운영에 보임, LEGAL-21 기관 계약 확인
- CLS-59b 강사 화면 흔들림(가이드 장 높이 4805↔4918 되풀이 → iframe 스크롤바 끄기·5% 안쪽 줄어듦 무시)·강사 기기 아님 백업 안내. 커밋 a9b0f59 운영 배포, 운영 안내 표시 확인. 노션 https://www.notion.so/42fabd06af538194b9aacde650ed0eab

## GAME-117 훈련장 정답 축하 고양이 · 2026-12-07 · 노션: https://app.notion.com/p/42fabd06af53812989f5c41ddd4bb250
- 정답 시 직접 그린 SVG 고양이 + 「훈련 성공!」(3단계 「훈련 완료! 🎉」) 2.4초, 클릭 안 막음, reduced-motion 대응
- 검증: tsc·eslint 통과, 헤드리스 Edge 렌더. 캡처 generated/worklog/2026-12-07/GAME-117/
- 남은 것: 커밋·운영 배포 전, 배포 후 실제 정답 화면 확인

## GAME-117 실제 치즈 기사로 교체 · 2026-12-07
- 변경: 직접 그린 SVG 제거. train/page.tsx에서 권한·훈련 데이터 확인 후 characterFiles()의 space/npc-knight.webp 서명 URL만 TrainRoom → TrainCheer로 전달. 공개 파일 복사 없음.
- 동작: 이미지 사전 로딩·실패 시 글자만, 높이 220px·그림자·세 번 점프·좌우 회전·반짝이·2.4초 종료. 기존 단계별 글자·Date.now() 재생·클릭 통과·reduced-motion 유지.
- 검증: npx.cmd tsc --noEmit, npx.cmd eslint components/space app/space lib/space 통과. node --test tests/*.test.mjs 342/342 통과(기존 MODULE_TYPELESS_PACKAGE_JSON 경고). PowerShell의 npx.ps1 실행 제한 때문에 동일 명령의 npx.cmd 진입점 사용. git diff --check 통과.
- 기록: generated/worklog/2026-12-07/GAME-117/knight-update.md. 기존 노션 https://app.notion.com/p/42fabd06af53812989f5c41ddd4bb250 읽기 성공, 갱신은 승인 필요/approval policy never로 거절. 백로그 GAME-117 행 조회 결과 없음; 행 생성도 대기.
- 남은 것: 실제 로그인 훈련장 화면 확인·새 캡처·노션 기록 보완. Aside Windows 설치 키 접근 오류로 브라우저 확인 미실시. 이전 SVG 캡처를 새 구현의 증거로 사용하지 않음. 사용자 지시대로 커밋·푸시·배포하지 않음.

## GAME-118 훈련장 회원별 답안·초안 보관 · 2026-12-07
- 사용자 요청: 「이미 푼건 내가 제출했던 답안을 그대로 유지해주면 좋겠는데」.
- requireGamePage의 userId 전달과 회원별 컴포넌트 key. localStorage 키는 회원·문제·단계 및 draft/correct별로 분리. 코드 서버 전송·DB 저장 없음, 채점에는 출력만 전송.
- 빈칸·코드·Tab 입력 때 초안 저장, 정답 응답 때 실제 제출 스냅샷 보관. 초안 → 맞힌 답안 → 기본값 복원. 빈 초안 보존, 손상값·저장 실패 무시. 정답 보기 자체는 저장하지 않음.
- 초기화 확인 후 초안만 삭제하고 현재 칸은 기본값으로 변경. 맞힌 답안은 보관하므로 새로고침하면 다시 복원됨. GAME-117 그림과 Date.now() 재생 유지, 정답 처리 함수는 useCallback으로 명시.
- 검증: npx.cmd tsc --noEmit 통과, npx.cmd eslint app components lib 오류 없음(기존 다른 파일 경고 4개), node --test tests/*.test.mjs 356/356 통과. 저장·복원·회원 격리·삭제·실패 테스트 6개 추가. 출력: generated/worklog/2026-12-07/GAME-118/tests.log.
- 미확인: 실제 로그인 브라우저 새로고침·계정 전환·확인 창·축하 화면과 캡처. 과거 저장되지 않은 답안은 복구 불가. 다른 브라우저나 localStorage 삭제 후에는 복원 불가.
- 사용자 지시로 커밋·푸시·배포·노션 미실시. 기존 다른 작업 변경 유지.

## 2026-12-07 운영 배포 — CLS-60·61 · GAME-117·118 (사용자 「운영 배포」)
- 번호 겹침: master에 다른 작업 GAME-115(발자국 음수)·GAME-116(로그인 전 소개)이 먼저 올라가 있어 이번 작업을 GAME-115 → GAME-117(치즈 기사 축하), GAME-116 → GAME-118(낸 답안 유지)로 바꿈. 캡처 폴더도 generated/worklog/2026-12-07/GAME-117
- origin/master 위로 rebase(체크리스트 충돌 양쪽 유지) → tsc 통과 · eslint 오류 0 · 테스트 359 통과 → 2d93828 master push → Vercel success
- 운영 확인: 학생 화면 JS에 「혼자 넘겨 보기」 포함, /space/train 비로그인 307(로그인으로)
- DB 변경 없음. 남은 것: 로그인 훈련장에서 치즈 기사·답안 유지 눈으로 확인, 모바일 혼자 넘기기

## 2026-12-07 CLS-62 내 강의실 복습하기 · 마이페이지 넓히기 (사용자 「내 강의실에선 복습용이 나와야지 사실 · 왜이렇게 가로 너비가 좁아?」)
- 내 강의실 버튼 「교안 다시 보기」 → 「복습하기」(`/student/<코드>?review=1`): 처음부터 혼자 넘겨 보기, 지난번 보던 장 이어 열기, PDF 교안도 가능
- 마이페이지 폭 max-w-xl → max-w-5xl, 넓은 화면에서 레벨 · 내 캐릭터 · 같이 공부하기 한 줄
- tsc 통과 · eslint 오류 0 · 테스트 359 통과 · 로컬 복습 화면과 이어 열기(4장) 확인. 캡처 generated/worklog/2026-12-07/CLS-62/review-mode.jpg
- 노션: https://app.notion.com/p/42fabd06af5381c89270c85ee830fd26
- 남은 것: 넓어진 마이페이지는 로그인 필요 → 배포 뒤 확인. 커밋 · 배포 안 함
- 운영 배포: 2f36236 master push → Vercel success. 운영 /student/revtest1207b?review=1 에서 「1 / 95장」 혼자 넘겨 보기 · 「실시간 수업 따라가기」 확인. 넓어진 마이페이지는 로그인 화면이라 사용자 확인 필요

## 2026-12-07 CLS-63 내 강의실 과정 → 차시 → 복습하기

- 요청: 「학생도 수업 볼때 어떤 과정-> 몇차시 -> 복습하기 이런식으로 들어가면 좋을거같은데 depth 보이게」
- lib/live/classPlace.ts(새 파일): live_code로 차시·과정을 찾는다(서비스 키, 서버에서만). 준비 중 과정은 숨기고 숨긴 차시는 주소 없이 이름만 준다. 「링크 있는 사람만」 과정 열쇠는 참여 흔적(계정 저장 · 답 · 결과물 · 진행 체크)이 있을 때만 준다
- app/api/live/[sessionId]/mine/route.ts: 응답에 place 추가 / lib/live/mine.ts: ClassPlace 타입
- components/me/MyClassroom.tsx: 내 기록을 부모에서 한꺼번에 받아 과정별로 묶는다. 📚 과정 머리줄(과정 페이지 ›) → 차시 줄(차시 12.7 (월) · 차시 이름 ›) → 수업 · 복습하기
- 검증: tsc · eslint · 테스트 359 통과. 로컬 임시 페이지(확인 뒤 지움)로 묶음 화면 확인, API가 참여 흔적 없는 요청에 courseHref·dayHref null 반환 확인. 캡처 generated/worklog/2026-12-07/CLS-63/01-course-day-depth.jpg
- 남은 것: 로그인한 마이페이지 화면은 운영 배포 뒤 확인

- 운영 배포: e018ad3 master push → Vercel success. 운영 API 응답에 place 항목 있음 확인. 다만 운영의 지금 수업(2lgxplmv9u · n7utuo)은 어떤 차시에도 live_code로 붙어 있지 않아 모두 「따로 연 수업」으로 보인다. 그리고 「실시간 수업 끝내기」가 live_code를 지워서, 차시에서 연 수업도 끝나면 과정 연결이 사라진다 → 지난 수업 코드를 차시에 남기는 후속 작업 필요(DB 열 추가). 캡처 generated/worklog/2026-12-07/CLS-63/02-prod-myroom.jpg

## 2026-12-07 CLS-63b 끝낸 수업도 과정·차시에 묶기

- 요청: 「응 고쳐」(끝내기가 live_code를 지워 과정 연결이 사라지는 문제) · 「진행 체크는 굳이 없어도 될거같음」
- DB: yuco-store/server/supabase/migrations/202612070017_class_day_past_live.sql — class_days.past_live_codes text[] (최대 200, GIN 색인). 개발 DB 적용·열 확인. 운영 미적용
- 코드: lib/course/dayStore.ts endDayLiveCode, app/me/courses/dayActions.ts 끝내기에서 사용, lib/live/classPlace.ts가 live_code 또는 past_live_codes로 찾음(코드 형식 먼저 검사), MyClassroom 진행 체크 칩 제거
- 검증: tsc · eslint · 테스트 359 통과. 개발 DB에서 2lgxplmv9u를 끝낸 상태로 바꿔도 로컬 API가 flow-check 2026-12-07을 돌려줌 → 원래대로 되돌림
- 주의: 운영 DB에 0017을 먼저 적용한 뒤 배포해야 한다(안 그러면 끝내기 실패)
- 확인한 사실: 운영에는 새싹 과정이 없다(관리자 강의 목록에 test1뿐). 개발 DB에만 sesac-ax-planner-2(준비 중, 차시 1개 2027-01-07). 구글 시트상 새싹 2기 수업은 2027-01-07부터
- 운영 반영(사용자 「전부 진행」 · 「1.7 내가 첨 들어가는게 3주차야」): 운영 DB 0017 적용·열 확인 → 9611824 master push → Vercel success → 운영에 sesac-ax-planner-2 「새싹 2기 AX 플래너」(업스테이지, unlisted, 2027-01-07~05-18, 주인은 test1과 같은 계정) + 구글 시트 일정 차시 28개(1/7~2/24, 제목 YY.MM.DD.Ddd). 1/7 요약 「3주차 1일 · AI 골든벨 출전」, html_url /lectures/sesac2-w3d1/index.html, past_live_codes {2lgxplmv9u}. 첫 시도는 html_url 규칙(…/index.html) 위반으로 트랜잭션째 롤백 → 고쳐 재실행
- 운영 마이페이지 확인: 과정 「새싹 2기 AX 플래너」 → 차시 1.7 (목) → 3주차 1일 · 복습하기, 차시 링크로 차시 페이지·웹교안 열림. 캡처 generated/worklog/2026-12-07/CLS-63b/01-prod-sesac-group.jpg
- 노션: https://app.notion.com/p/42fabd06af53816e894af877b93121f4

## 2026-12-07 CLS-63c 차시 교안 줄 문구

- 요청: 운영 1/7 차시에 웹교안이 보이는데 아래 줄이 「교안은 수업 전에 올라와요.」 → 「이미 이게 올라온거아냐?」
- 원인: 그 줄은 PDF 칸(deck_url)만 봤다. 새싹 1/7 차시는 웹교안(html_url)만 넣었다
- 수정: lib/lecture/hasLecturePdf.ts(새 파일) + app/courses/[slug]/d/[day]/page.tsx — 웹교안 폴더 lecture.pdf가 있으면 「교안 PDF ↗」, 없으면 「오늘 교안은 위 웹교안으로 봐요.」
- 검증: tsc · eslint · 테스트 359. 개발 DB flow-check 차시 deck_url 잠시 비움 → 로컬 차시 페이지에 「교안 PDF ↗」 → 되돌림. 운영 배포 전
- 운영 배포: eba6d6e master push → Vercel success. 운영 새싹 1/7 차시에 「교안 PDF ↗」 보임, 눌러 받은 파일 200 · application/pdf · 약 9.3MB

## 2026-12-07 CLS-62b · 62c · 64 실습 게시판 · 결과물 올리기 칸 · 과정별 결과물 게시판

- CLS-62b: components/lecture/LabBoardButton.tsx(onGoTo · viewPage), components/StudentView.tsx(goToSlide · popstate), lib/lecture/backNav.ts. 실습 → 가이드 장, 뒤로 가기 = 창 닫기·앞 장. 캡처 generated/worklog/2026-12-07/CLS-62b/
- CLS-62c: LabBoardButton 오른쪽 고정 칸(currentLabNo). 캡처 CLS-62c/01-floating-upload.jpg
- CLS-64: app/board/page.tsx(계정 참여 기록 읽기) + components/board/CourseBoards.tsx, lib/live/mine.ts boards, lib/live/myClasses.ts · components/me/CourseHeader.tsx로 내 강의실과 공유, SessionBoards 삭제, 학생 화면 ?review=1&p=<장>. 캡처 CLS-64/01-board-by-course.jpg
- 검증: tsc · eslint · 테스트 359 통과, 로컬 브라우저 확인(위 체크리스트). 운영 배포 전
- 노션: CLS-62b https://app.notion.com/p/42fabd06af53817cb04fd479ee56dfa7 · CLS-62c https://app.notion.com/p/42fabd06af5381b2b7dfe6ab4cc67a55 · CLS-64 https://app.notion.com/p/42fabd06af5381ffae8cc124c81d83bc
- 2026-12-08 운영 배포: f899eb1 → master, Vercel 상태 success. 운영 /board 200 · 「과정별 실습 결과물」 새 화면 확인, /student/<code>?review=1&p=28 200

## 2026-12-08 CLS-65 · 66 차시 페이지 하나로 합치기 · 과정 폴더 접기

- CLS-65: lib/live/dayLive.ts(차시의 수업 코드 → 실습 목록·결과물 수), app/courses/[slug]/d/[day]/page.tsx(수업 화면 다시 보기 칸 · 실습가이드·갤러리를 수업 실습으로), app/student/[sessionId]/page.tsx `&lab=1`, StudentView reviewLab, LabBoardButton startOpen, MyClassroom 「차시 들어가기」. 캡처 generated/worklog/2026-12-08/CLS-65/
- CLS-66: components/me/CourseHeader.tsx CourseGroup(접기·기억), MyClassroom · CourseBoards 적용. 캡처 CLS-66/01-folded.jpg
- 검증: tsc · eslint · 테스트 359 통과, 로컬 브라우저 확인. 운영 배포 전

## 2026-12-08 CLS-67 가입 후 모드 고르기 · 강사 신청 → 관리자 승인

- DB: yuco-store/server/supabase/migrations/202612080001_instructor_requests.sql — 개발 DB 적용, 운영 DB 미적용(배포 때 승인 필요)
- 앱: lib/auth/teacherRequest.ts, app/api/profile/teacher, app/api/admin/teacher-requests, components/me/TeacherApply.tsx, app/me/courses/NotTeacher.tsx(신청 칸), app/me/nickname/NicknameForm.tsx(학생|강사), app/me/page.tsx(모드 줄), app/admin/members(TeacherRequests)
- 검증: 되돌리는 트랜잭션으로 DB 흐름 확인, tsc · 테스트 359 통과, 임시 페이지 캡처 generated/worklog/2026-12-08/CLS-67/01-screens.jpg(페이지는 삭제)
- 남은 것: LEGAL-26 처리방침 항목, 운영 DB 적용

## 2026-12-08 CLS-68 중복·어색한 흐름 정리

- 새 수업 열기 강사만(app/teacher/[sessionId]/page.tsx, app/api/live/[sessionId]/route.ts), 첫 화면 바로 열기 링크 → 마이페이지 내 수업 칸, /me/courses 길 나누기만, /board·옛 게시판 삭제(→ /me#my-room), 샘플 수업 내 강의실 제외(lib/live/mine.ts sample), 헤더 세션 기억은 교안 실린 수업만, 강사 아님 화면 로그인 전 안내
- 검증: tsc · eslint · 테스트 359 통과, 로컬 확인. 캡처 generated/worklog/2026-12-08/CLS-68/
- 2026-12-08 운영 반영(CLS-65~68): 운영 DB에 202612080001_instructor_requests.sql 적용(표 0건 · 함수 3개 확인, 사용자 「DB 적용 + 배포」), e2683a2 → master, Vercel success. 운영 확인: 첫 화면 바로 열기 링크 없음 · /board 307 → /me#my-room · /teacher/새 코드 「강사 모드는 승인 후에 열려요」 · 수업 API 403 · 기존 수업 강사 화면 200 · 새싹 1.7 차시 「수업 화면 다시 보기」 + 실습갤러리 실습 1~6(&lab=1)

## 2026-12-08 CLS-69 차시 페이지 교안 입구 하나로 · 실습 목록 하나로

- app/courses/[slug]/d/[day]/page.tsx: classScreen(실시간 수업 중이거나 교안 실린 지난 수업)이면 DeckEmbed·「웹교안 ↗」 숨김, 다시 보기 카드 크게. 실습가이드·실습갤러리 → 📝 실습가이드 하나(LabRow, 결과물 N 표시). lib/live/dayLive.ts DayLive.deck 추가(교안 없는 수업이면 다시 보기 카드·숨김 안 함)
- 검증: tsc(.next 옛 board 타입 오류 제외) · eslint · 테스트 359 통과. 로컬 flow-check 2026-12-07 수업 중 캡처, 개발 DB에서 잠시 끝낸 상태로 바꿔 캡처 후 되돌림. 캡처 generated/worklog/2026-12-08/CLS-69/
- 운영 배포 전
- 2026-12-08 운영 배포: 2a991eb → master, Vercel success. 운영 새싹 27.01.07 차시: 「수업 화면 다시 보기」 있음 · 미리보기 iframe·「웹교안 ↗」·실습갤러리 칸 없음 · 실습가이드 6줄(review=1&p=). 27.01.08은 교안 미등록 차시라 미리보기 원래 없음

## 2026-12-08 CLS-70 학생 화면 넘김 줄을 슬라이드 위로

- components/StudentView.tsx: reviewControls를 SlideStage 앞으로(py-3 → pb-3)
- 검증: eslint · tsc · 테스트 359, 로컬 /student/2lgxplmv9u?review=1&p=32에서 넘김 줄이 슬라이드 위 확인. 캡처 generated/worklog/2026-12-08/CLS-70/01-nav-top.jpg
- 운영 배포 전

## 2026-12-13 GAME-166l 표식 제한 해제 운영 반영

- Claude 최신 커밋 46a22be 이어받음. 웹 Vercel Production Ready 확인. Lightsail은 이전 코드였으므로 space.mjs·spirit-trace.mjs를 커밋 파일과 해시 대조 후 chat 컨테이너만 교체.
- 백업: /home/ubuntu/backup-g166l.XaJaer · Docker chat-server-chat:bak-g166l-20261213. DB·gateway 유지, classflow-agent·classflow-convert active.
- 검증: 로컬 마을 서버 50/50, 표식 재검증 5/5. 운영 컨테이너에서 독립 메모리로 35회 생성·6번째부터 가장 오래된 표식 제거·샘 10개/11번째 교체 assert 통과. 실행 파일 해시 일치, 시작 직후 첫 health 연결 초기화 후 정상 ok:true.
- 실제 터미널 캡처·검증 스크립트·테스트 로그: generated/worklog/2026-12-13/GAME-166l/. 노션 캡처 업로드·되읽기 및 백로그 운영(관리자만) 반영 완료: https://app.notion.com/p/435abd06af53818d931dee9635a48773
- 별도 미완료: 로그인한 운영 게임에서 C·샘 E 육안 확인(GAME-166l-화면). Aside 프로필 로그인 필요. 서버 검증을 게임 화면 검증으로 기록하지 않음.

## 2026-12-13 GAME-166m 정령 공방 키보드 입력

- 사용자 스크린샷 요청: 생년월일·시간 입력칸 클릭에서 showPicker 강제 호출 제거. 기본 숫자 편집과 달력·시계 아이콘 유지, 직접 입력 안내 추가.
- 검증: tsc·변경 파일 eslint 통과. 실제 컴포넌트 임시 로컬 페이지(가호 조회만 가짜 응답)에서 키보드로 1990-01-02·09:30 입력 → 내 정령 알아보기 → 가장 강한 속성 · 불 확인. 구매·운영 계정 변경 없음. 임시 페이지 삭제 및 로컬 서버 종료.
- 노션: https://app.notion.com/p/435abd06af53815aad28d3b2f54e9fbc. 입력 화면 캡처는 Aside 최소화/캡처 시간 초과로 미완료. 운영 배포 준비.
- 운영 배포 완료: 4bc2ff8 → master, Vercel FMEm5bu82Pvr3EZjmXqE4wwedasR Ready(38초)·class.yuniq-coding.shop 연결 확인. 노션 기능 페이지·백로그 운영 상태로 갱신.

## 2026-12-13 GAME-166n 오행 표식 순환 · GAME-166o 상대 가호 아이콘

- GAME-166n: 상생 목→화→토→금→수→목, 상극 목→토→수→화→금→목 전체 적용. 겹침 반경 117 유지. 상극은 제거/역방향 심기 차단, 같은 속성 공존. 상생은 수혜 표식 +1분, 생성 시 지원 여러 개여도 +1분, 생성 시점부터 최대 10분. 제거·교체된 표식은 지원하지 않음. 기존 이벤트로 만료 갱신, 새 접속자 복원.
- GAME-166o: 상대 카드 이름 아래 소유/나눔 가호 아이콘. 화면 상태 복사에서 buffs 누락 수정, 소유 가호도 표시 전용 소켓 전송. 같은 속성 중복 제거, 만료된 나눔 제외. 실제 효과 권한은 기존 DB 유지.
- 검증: 오행 25조합 포함 단위 30개, 소켓·표식 관련 7개 통과. eslint 통과. 배포·실제 게임 화면 확인 및 기록 보완 진행 중.
- 최종 검증: tsc·변경 파일 eslint 통과. 운영 웹 d25d2fd Production Ready(38초), 서버 55a79a9 파일 해시 일치·health ok:true·25조합 실행 통과. 백업 /home/ubuntu/backup-g166n.GEWi0i, Docker chat-server-chat:bak-g166n-20261213.
- 추가 요청: 상대 카드 가호 아이콘 hover는 본인가호 / ○○님이 준 가호. 같은 속성을 소유·나눔 둘 다 가지면 본인 표시 우선.
- 노션 기능별 페이지와 백로그 운영(관리자만) 갱신: GAME-166n https://app.notion.com/p/435abd06af5381bcbb15ca26e26cfe53 · GAME-166o https://app.notion.com/p/435abd06af5381a08074d45a7e4c001d. 서버 검증 실제 캡처 업로드. 실제 로그인 게임 UI 육안·카드 캡처는 미완료로 별도 유지.

## 2026-12-13 GAME-166p 내 모습에서 관리자 정령 무료 전환

- 사용자: 내 모습에서 원하는 가호로 무료 전환하고 실제 효과까지 사용. AdminSpiritPicker를 LookDialog에 연결해 다섯 속성을 선택·즉시 적용. 기존 마이페이지 테스트 선택기는 내 모습 안내로 변경.
- 실제 DB 보유 가호를 저장하되 has_role(admin)이면 비용 0. 다른 회원은 첫300/교체200 유지. 정령 선택 shop 기록에만 amount0 허용. 성공하면 이전 미리보기 쿠키 삭제, 마을 가호 상태·소켓 표시 갱신.
- DB SQL 202612130004_admin_spirit_selection: 운영 원본 함수 대조 후 적용 Success 확인. 동일 파일을 기존 유코스토어 server/supabase/migrations에도 저장.
- 검증: PGlite 기존 효과22+관리자 무료전환/잔액/실제효과/멱등/일반비용/다른장부0금지=23개 통과. tsc·변경 eslint 통과. 실제 AdminSpiritPicker 임시 로컬 화면(가호 조회/저장 응답만 mock)에서 불→물 적용·현재표시·잔액100 유지·아이콘5개 로딩 확인. 임시 페이지 삭제. 실제 로그인 운영 화면 캡처는 별도 미완료.
- 노션 https://app.notion.com/p/435abd06af5381219efec9de501df687 · 백로그 GAME-166p. 웹 배포 준비.
- 운영 웹 8bfad83 Ready(40초)·class.yuniq-coding.shop 연결 확인. 운영 DB admin_free/no_balance_charge=true. 노션 기능 페이지·백로그 운영(관리자만) 갱신. 운영 로그인 화면 캡처는 별도 미완료.

## 2026-12-13 GAME-166q 표식 반응 연출과 남은 시간

- 상생 전용 이미지5종(내장 image_gen, 기존 그림체·폭발 강화·투명 배경)을 public/media/spirit-traces/*-boosted.png에 저장. 생성 프롬프트는 generated/worklog/2026-12-13/GAME-166q/image-prompts.json.
- 서버 실제 반응 이벤트: 상생 실제 연장량/최대10분, 상극 제거/심기차단 구분. 강화 상태는 재접속에도 유지. 제거 효과는 제거 전 강화 이미지 상태도 보존. 자리 제한 교체는 상극 효과를 내지 않음.
- 표식 클릭 시 분·초 남은 시간과 강화 안내. 속성별 반복 애니메이션과 강화 진폭, 상극 붉은 충격파·6파편·제거 문구. 동작 감소 환경 애니메이션 비활성화.
- 검증: 단위32개·관련 소켓7개 통과. 실제 컴포넌트 임시 로컬 화면에서 클릭/시간감소/5종로딩/서로 다른 애니메이션/6파편/동작감소 확인. Aside 최소화 캡처 실패로 격리된 headless Chrome에서 실제 로컬 화면 캡처: generated/worklog/2026-12-13/GAME-166q/boosted.png. 임시 페이지 제거. 운영 로그인 확인 별도.
- 노션 https://app.notion.com/p/435abd06af538164b5f0e353975966f5. 운영 배포 진행 중.
- 운영 배포 완료: ee377ba Vercel Production Ready(43초)·class.yuniq-coding.shop 연결. 서버 두 파일 해시 일치, health ok:true, classflow-agent/classflow-convert active. 백업 /home/ubuntu/backup-g166q.moo0db 및 chat-server-chat:bak-g166q-20261213. tsc·eslint 통과. 노션 실제 로컬 캡처 업로드·되읽기 완료. 운영 로그인 마을 화면 검증은 별도 미완료.

### GAME-166q-fix — 사용자 잘림·새로고침 필요 신고
- 원인 확인: appears=true 신규 표식 성장 애니메이션의 clip-path inset(0)과 fill-mode both가 영구 잔류하여 버튼 밖 배지와 흔들리는 이미지가 잘림. 앞 검증은 appears 없는 표식이라 누락. clip-path 없는 opacity/scale 진입 + fill none으로 수정, 배지는 안쪽에 작게 배치.
- 강화 PNG가 2.4~2.8MB여서 처음 로딩이 느릴 수 있어 원본 보존하고 투명 WebP 640px·0.15~0.24MB 생성 및 사용. 실시간 이벤트는 본인·관전자 모두 전달됨을 소켓 테스트로 확인. 실제 사용자 환경의 새로고침 증상 원인은 확정하지 않았으며 심기 ACK의 권위 있는 전체 목록으로 상태 보정을 추가.
- 검증: 본인 실시간 이벤트/ACK 목록/강화 상태 추가한 소켓7개 통과. tsc·eslint 통과. 실제 컴포넌트 열린 화면에서 심기→강화→클릭, clip none·overflow visible·fill none·WebP loaded·남은시간 확인. 신규 appears=true 포함 실제 캡처 live-fixed.png 저장. 운영 배포 진행.
- 수정 운영 배포: 913dce5 Ready(40초)·도메인 연결. 서버 space.mjs SHA256 6da74180b27ece32d46c78273bba4be62eaca4aa6e714db3a82bc5b8a2e8fc74 일치·health ok·주변 서비스 active. 백업 /home/ubuntu/backup-g166qfix.Iorhjn. 노션 수정 캡처 업로드·되읽기 확인.

## 2026-12-14 GAME-166r 시간창과 상생 흡수
- 사용자: 클릭 시 남은 시간이 안 보임, 상생은 기존 표식만 성장하고 새로 뿌린 것은 보이지 않게. 표식 아래 높은 레이어의 명시적 ‘⏱ 남은 시간’ 버튼 추가, 시간 안내는 확대·이동·클리핑되는 world 밖 body portal 고정창으로 변경.
- 상생 관계는 심는 순서와 무관하게 기존 표식만 강화/+1분(생성시점부터 최대10분). 새 표식은 저장하지 않고 흡수 처리, 자리 교체도 안 함. 흡수된 요청 ID를 별도 보관하여 재전송 중복 강화 방지. 상극 차단 우선·제거 규칙 유지. 신규 추가 없는 갱신/반응도 관전자에게 전달. 공방 안내 수정.
- 검증: 오행25조합·흡수멱등/상한/여러기존/한도유지 단위32, 관련 소켓7 통과. 본인 ACK와 관전자 기존 id 강화·신규 id 부재·재접속 보존 확인. 실제 컴포넌트를 1.6배 확대·캐릭터 클릭 영역과 겹쳐 시간 버튼 클릭, body fixed창 280px·남은시간 감소 확인. 캡처 generated/worklog/2026-12-14/GAME-166r/timer-overlay.png. 임시 페이지 제거, 실제 운영 로그인 화면은 별도.

## 2026-12-14 GAME-143 동굴 협동 보스전

- 마을 동굴 입구에서 E로 입장. 서버에서 팀 소속을 확인하며, 같은 팀원 두 명 이상이 함께 입장하면 보스전을 시작한다.
- 팀과 보스 하트는 각 5개. 10초 동안 상황 문제에 답해 과반수 정답이면 보스에게, 그 외에는 팀에게 피해를 준다. 하트가 먼저 0이 되는 쪽이 패배한다. 실패도 하루 3판에 포함되며 한국 시간 자정에 초기화된다.
- 기존 비공개 문제 은행 300개를 별도 DB 마이그레이션으로 준비했다. 팀과 보스 상태 및 주간 첫 처치 기록은 DB에서 판정한다.
- 내장 이미지 생성으로 투명 배경의 이끼·보라 수정 바위 괴물 대기·반격·피격·쓰러짐 4자세와 동굴 배경을 만들었다. WebP 경로 public/media/cave-boss/golem.webp와 arena.webp.
- 검증: 격리 PostgreSQL과 실제 마을/전투 컴포넌트를 연결한 두 브라우저에서 입장 조건, 서로 다른 문제, 두 가지 피해, 승리·패배, 하루 제한을 확인했다. 관련 앱 테스트 40개와 최종 빌드, 신규 동굴 화면 린트 통과. 캡처 generated/worklog/2026-12-14/GAME-143/.
- 노션 https://app.notion.com/p/431abd06af53819fbc8de76ae70e1f9b . 운영 배포 전. 팀 초대 및 팀 의뢰, 발자국 보상 수치는 별도 작업이다.

- 2026-12-14 날개 상점 테스트: 판타지 숲 상점에 간판·날개 진열을 추가하고 5종의 접기·펼치기와 시험 구매를 연결. 내 캐릭터의 펫 컬렉션 옆에는 대표 캐릭터로 5종을 체험하는 버튼 추가. 개발 모드에서만 노출. TypeScript 통과. 브라우저에서 각 500포인트로 5종 구매, 잔액 0, 구매 완료 버튼 비활성 확인. 운영 적용과 로그인한 마이페이지 화면 검증 대기.

- 2026-12-14 날개 상점 후속: 판타지 숲 시험 구매한 날개를 마을에서 장착하고, 본인 캐릭터의 접힌 날개와 이륙·착지 연출을 연결. 상점을 닫아도 같은 마을 세션에서 시험 구매 목록을 유지. TypeScript 및 diff 검사 통과. 로그인 화면 직접 확인과 실제 이동 판정은 남아 있음.
- 2026-12-08 운영 배포: bb94732 → master, Vercel success. 운영 /student/<새싹 1.7 코드>?review=1&p=32에서 넘김 줄(위 292px)이 슬라이드(341px) 위 확인
- 2026-12-13 · PRAC-01 · 마을 밖 「문제 풀이」 탭(/practice, 브랜치 feature/practice-tab): 카테고리 5개 → 문제 목록(1·2·3단계 표시) → 3단계 풀기(훈련장 화면·Pyodide 재사용, usePython 분리). 훈련장 400문제는 마을 자격자에게만 장→카테고리로 섞어 보이고 채점·발자국 그대로. 자료실 파이썬 기초 자체 제작 55문제를 scripts/build-practice.mjs로 3단계 변환(content/practice/python-basics.json 서버 전용, 뺀 37개는 python-basics.skipped.json), /api/practice 서버 채점·정답 보기, 발자국 없음, 진도 localStorage. 검증: --check 55/55 · tsc · eslint · 테스트 364/364 · 로컬 캡처 10장(로그인 없이 개발용 임시 우회로 자료실 문제만, 우회 코드는 지움). 배포·push·DB 변경 없음

## 2026-12-14 PRAC 빈칸 놀이터·헤더 2줄·마이페이지 모드별 운영 배포

- 운영 배포: d95038a → master(오늘 커밋 9개만, CLS-71/73·문서 3개 제외), Vercel 운영 반영 확인. 충돌 6개 파일은 master 쪽(GAME-177·랭킹·정령 미리보기·page-x 레이아웃)을 살리고 위치값만 top-24로.
- 운영 DB classflow-prod: practice_train_list/submit/reveal 추가(롤백 리허설 통과 후 적용), 권한 authenticated만. 되돌리기 docs/sql/20261213_practice_train.rollback.sql.
- 검증: tsc·next build 통과, 테스트 411/415(실패 4개·eslint 1개는 원래 master에도 있음). 운영 캡처 generated/worklog/2026-12-14/PRAC-01/20·21.

## GAL-09 HTML 결과물 갤러리 · 2026-12-22 · 노션: https://www.notion.so/43eabd06af538155aee6f9bea73273a9

- 새싹 2기 1주차 Day 1 자기소개 HTML을 한 화면에서 보기 위해 결과물에 .html 한 개(2MB)를 올릴 수 있게 함. 저장은 DB post_html(공개 Storage 아님), 읽기는 로그인 + 과정 권한 + 보이는 결과물만
- 격리: /preview-html/[postId] 응답에 CSP sandbox(allow-same-origin 없음) + 목록·상세 iframe sandbox. 개발 화면에서 출처 null, 쿠키·localStorage·부모 화면·사이트 API 모두 막힘 확인
- 마이그레이션 yuco-store/server/supabase/migrations/202612230100_gallery_html_posts.sql — 개발 DB(yuco-store-dev)에만 적용. 개발 과정 sesac-ax-planner-2에 1주차 Day 1 일자 + 2차시 추가
- 검증: 바뀐 파일 eslint, tests/gallery.test.mjs + tests/galleryHtml.test.mjs 통과, tsc는 원래 있던 lunar-typescript 오류 1개뿐
- LEGAL-37 문구 초안 docs/legal/LEGAL-37-html-gallery-draft.md. 디스코드 파일은 옮기지 않음(강사 결정 대기)
- 브랜치 feature/w1-html-gallery(워크트리, 커밋 전). 운영 DB·배포 안 함
- 2026-12-22 운영 반영(강사 결정 「바로 옮기기」): 운영 DB classflow-prod에 202612230100 적용(한도 2MB로 올린 판) → e5a8de03 master push, Vercel success. 운영 과정 sesac-ax-planner-2에 일자 26.12.21.Mon + 1차시 「자기소개 및 앱 구상」 추가, 디스코드 「Day1 발표자료 업로드」 HTML 33개를 강사 계정(유코)으로 넣음. 제목은 파일 이름(share.html 7개는 올린 사람 이름), 소개에 「올린 사람」 표기. 박유안 파일이 1.16MB라 한도를 2MB로 올림
- 운영 확인: 카드 33개, 첫 쪽 미리보기 24개 모두 200, 가장 큰 파일 상세 열림, 비로그인 /preview-html 404·카드에 「로그인하면 볼 수 있어요」
- 매니저·1주차 강사에게는 아직 알리지 않음(강사 결정). 내려받은 원본 사본은 작업 뒤 지움
- 2026-12-22 강사 요청 「스크롤하지 않고 바로 전체 화면」: 상세의 HTML 창을 안쪽 스크롤 없이 페이지 길이만큼 펼침. 미리보기 응답 끝에 높이만 postMessage로 알리는 스크립트를 붙이고(components/gallery/HtmlFrame가 이 iframe이 보낸 것만 받음, 420~20000px, 40번까지), sandbox는 그대로. 개발 화면에서 긴 시험 페이지가 2565px로 펼쳐짐 확인

## 2026-12-23 「클래스플로우란?」 사용 가이드 페이지 · 홈 소개 영상 교체
- `/about` 새 페이지: 한눈에 보기, 학생 수업 참여, 배움 오솔길, 강사 수업 만들기, 마을(lib/space/guide.ts를 그대로 읽음), 발자국과 레벨, 자주 묻는 질문. 학생·강사 탭 끝에 「클래스플로우란?」(lib/nav/tabs.ts).
- 홈 배너 소개 영상을 성우 내레이션 사용법 영상(0:41)으로 교체.
- 확인: 로컬 3399에서 화면·콘솔 오류 0, master 배포(ad974b9e) 뒤 운영 /about 200, 영상 5,078,034바이트.
- 마을 할 거리를 새로 만들면 guide.ts만 고치면 이 페이지에도 반영된다. 발자국 표 숫자는 페이지 안에 직접 적었으니 규칙이 바뀌면 같이 고친다.
- 2026-12-23 (2차): 사용자 「한 페이지에 다 쓰지 말고 왼쪽 사이드에 탭 만들어서 기능마다 설명」 → /about을 공식 문서 방식으로 바꿈. 왼쪽 목차(app/about/_docs/nav.ts 한 곳) + 문서 21개(시작하기 2, 학생 4, 배움 오솔길 2, 강사 4, 마을 7(존별 문서는 guide.ts의 자세히 보기까지), 보상 2), 맨 아래 이전·다음. 좁은 화면은 위쪽 「목차」 버튼. 상단 탭에서 「클래스플로우란?」을 맨 앞으로.

## 2026-12-23 가이드 문서에 실제 화면 캡처 넣기 (CLS-98 3차)

- 사용자 「각 문서에 실제 화면 캡처도 넣어줘」 「최대한 많이!」. 운영 사이트(class.yuniq-coding.shop)를 로그인한 크롬에서 학생 · 강사 모드로 돌며 46장 캡처
- 처리: 파이썬 PIL로 자르기 · 누를 자리 빨간 네모 · 다른 사람 닉네임 · 세션 코드 · 학생 링크 key · 초대 QR 흐리게 → webp(최대 1400px)로 public/about/shots/. 크기 표 app/about/_docs/shots.ts, 부품 Shot(그림 + 설명, 누르면 원본)
- 넣은 곳: 개요 · 학생 4쪽 · 배움 오솔길 2쪽 · 강사 3쪽(신청 문서는 강사 계정이라 화면 없음) · 마을 시작하기 · 어느 존에서나 · 존 5쪽(존 화면 + 할 거리 탭) · 발자국 2쪽. FAQ는 없음
- 검증: eslint · tsc 새 오류 0. 로컬 webpack dev에서 16쪽 200, 그림 모두 로드(lazy). PC · 모바일 화면 확인. 배포(4145e11a) 뒤 운영에서 shots 200, 문서 HTML에 캡처 경로 확인
- 남은 것: 화면이 바뀌면 캡처를 다시 찍어야 함. 원본과 처리 목록(manifest)은 세션 임시 폴더에만 있음

## 2026-12-23 가이드 캡처 보강 (CLS-98 4차)

- 사용자 「같은 색상에 캡처넣으니까 잘 안보여, 테두리라도」 → Shot 틀: 진한 2px 테두리, 회색 바깥 틀, 그림자, 그림 자체에도 얇은 테두리
- 사용자 「버튼 크기 줄여서 한줄에 네버튼」 → 마이페이지 바로가기(MeModeSections) 넓은 화면 4칸, 좁은 화면 2칸, 글자와 여백 줄임
- 자주 묻는 질문 답 5개에 캡처(참여 코드 칸, 새로 찍은 로그인 화면, 내 강의실, 문제 화면 발자국, 발자국 내역). 로그인 답에 이메일 로그인 추가
- 강사 신청: 사용자가 내장 브라우저에서 학생 계정으로 로그인 → 마이페이지 「강사 신청」 버튼과 신청 화면 캡처(메일 주소 흐리게). 신청 버튼은 누르지 않음
- 배포 946c16a3, 038cb420, 949a751a. 운영에서 캡처 파일 200, 강사 신청 · FAQ 문서에 캡처 경로, 새 틀 클래스 확인. 마이페이지 4칸은 로그인 화면이라 눈으로는 못 봄

## 2026-12-23 가이드 오른쪽 「이 페이지 목차」 (CLS-98 5차)

- 사용자 「오른쪽에 공백이 이렇게 많은 이유는?」 → 본문 max-w-3xl(768px)만 있고 오른쪽 칸이 비어 있었음
- 사용자 「오른쪽 목차 붙이고 본문도 조금 넓혀」 → app/about/_docs/OnThisPage.tsx 새로 만듦: 본문 h2를 읽어 목록, 지금 읽는 소제목 강조(IntersectionObserver), 누르면 그 소제목으로 이동. 소제목 2개 미만이면 숨김
- layout: 넓은 화면(xl, 1280px~)에서 230px | 본문 최대 860px | 200px 3단. 본문 폭 768 → 860px
- 로컬 2000px 화면에서 마을 시작하기, 중세 왕국 확인. 배포 aff14729

## 2026-12-23 가이드 가운데 맞춤 (CLS-98 6차)

- 사용자 「아직도 여백이 너무 많은데 가운데 맞춤 하는게 좋지않아?」 → 3단 묶음을 최대 1400px로 두고 mx-auto로 화면 가운데에. 본문 최대 880px
- 2000px 화면에서 양쪽 여백 292px / 308px(스크롤바 차이)로 확인, 1366px 화면도 확인

## 2026-12-23 사이트 공통 안쪽 폭 (LAY-02)

- 사용자 「inner 영역 잡아서 모든 페이지들이 왠만하면 가운데 정렬되고 너비 통일되도록」
- globals.css: --page-max 1400px, --page-side = max(기본 여백, (폭 - 1400px) / 2). page-x · page-shell · page-read · page-rail · rail-fixed가 모두 이 값을 씀 → 머리글, 공지 띠, 본문이 같은 안쪽 폭으로 가운데. 배경 띠는 화면 끝까지
- page-narrow(로그인 등)는 기본 여백만 쓰도록 따로 지정
- 머리글 둘째 줄 탭(max-w-6xl → page-x), 배움 오솔길 레이아웃과 진도 줄(max-w-7xl → page-shell), 홈 이벤트 슬라이드(안쪽 줄에 page-x), 떠 있는 랭킹 · 게시판 버튼 오른쪽 위치, 가이드 layout(자체 1400px 제거)
- 주의: --page-side의 %는 그 요소의 바깥 폭 기준이라 화면 전체 폭인 줄에만 page-x · page-shell을 쓴다
- 확인: 2000px · 1366px · 390px에서 /, /about, /login, /terms. 2000px에서 로고와 본문 왼쪽 끝 292px, 가로 넘침 없음. 배포 171abd93
- 로그인해야 보이는 화면(마이페이지, 수업 화면, 오솔길)은 눈으로 못 봄

## 2026-12-23 긴 글 가운데 정렬 (LAY-02 후속)

- 사용자 「약관 글도 가운데로 맞춰줘」 → .page-read를 왼쪽 맞춤에서 가운데 정렬로(글줄 폭 768px 그대로). 약관, 개인정보처리방침, 글쓰기 · 수업 만들기 양식이 함께 바뀜
- 확인: /terms, /privacy 2000px(양쪽 608px) · 1366px · 390px, 가로 넘침 없음

## 2026-12-23 약관 「전문가 검토 전」 안내 제거

- 사용자 「전문가 검토전 저런건 빼, 광고하는것도 아니고」 → LegalDoc 맨 위 안내 상자 삭제, 판 이름의 -draft는 화면에서만 숨김(TERMS_VERSION · PRIVACY_VERSION 값과 동의 기록은 그대로), 본문의 「(LEGAL-33 초안)」 표시도 삭제

## 2026-12-24 CLS-104 과정 홈 찾기 쉽게 · 새싹 3주차 웹교안 LMS 링크

- 사용자: 「학생들이 수업듣다가 해당 과정홈에 언제든 가서 확인할수있도록」 · 「내강의실-과정 페이지를 눌러야 과정홈으로 들어가지는데 너무 찾기 어려운데?」 · 「참고링크랑 수업일정이 너무 아래에 있어서 가독성 똥망」 · 「가이드 쪽에 필수미션 노트북, 심화미션 노트북 다 빼고 업스테이지 lms 링크로」
- 코드(43c1defc → master, Vercel Production Ready): 수업 참여 화면 머리글 「🏠 과정 홈」(classPlace로 과정 주소, 새 탭) · 내 강의실 과정 머리줄 「🏠 과정 홈 들어가기」 버튼 · 과정 홈에서 링크 칸(펼침)과 📅 전체 수업 일정을 공지 바로 아래로 · 다음 수업 3개만 펼치고 나머지 「이후 수업 N개」로 접음
- 웹교안 sesac2-w3d1~4: 가이드 장 48곳 링크를 「🎓 업스테이지 LMS · 노트북 열기와 제출」(https://edu.upstage.ai/course/sesac2-prompt-context-engineering) + 콘솔로. src/guides.py도 같게. lecture-decks 운영·개발 두 곳 index.html 교체. 백업 _backup-lectures/20261224-lms/
- 검증: tsc(이번 파일 오류 0, 기존 무관 오류 5) · eslint 통과. 운영에서 내 강의실 버튼 · 과정 홈 배치 · 수업 화면 「🏠 과정 홈」 확인. 웹교안 d1·d2·d4 운영 fetch에서 LMS 링크 12곳 · colab 0. d3은 내 계정 접근 권한이 없어 403(업로드 성공 알림은 확인)
- 운영 DB: 새싹 2기 과정 홈 칸 「📌 수업 공지」 · 「🔗 과정 링크 모음」(링크 4) 추가(강사 화면 UI)
- 남은 것: 로컬 화면 미확인(개발 DB에 볼 과정 없음) · 노션 CLS 기록

## 2026-12-24 TIMER-06 타이머 공지 띄우기

- 강사 요청: 수업 중 「1층으로 내려오세요」 같은 공지를 띄우고 싶다. 공지만 / 공지 + 타이머 둘 다.
- `lib/live/timer.ts`: `notice`(80자) · `noticeOnly` 필드, `startNotice`(멈춘 타이머 모양으로 저장해 시간이 흐르지 않음), `checkTimer` 가 공지 길이·형식 확인. 공지가 없으면 키를 넣지 않아 예전 타이머 값과 모양이 같다.
- `components/lecture/LiveTimer.tsx`: 조작 칸에 「📢 공지」 입력 + 「시간 없이 공지만 띄우기」, 큰 화면에 공지 크게(공지만이면 시간 없이 문장만 · 「공지 내리기」), 작은 알약에 📢 표시.
- 검사: `tests/liveTimer.test.mjs` 9개 통과(공지 테스트 추가), eslint · tsc(무관 기존 오류 제외) 통과. 화면은 운영 배포 뒤 강사·학생 화면으로 확인 예정.
## 2026-12-24 CLS-105 채팅 범위 드롭다운

- 처리한 날짜: 시작 2026-12-24 · 완료 2026-12-24(로컬 · 배포 전)
- 사용자: 「팀구역마다 채팅할수있게 하면 너무 불편한거같아서 채팅창에서 전체/팀/귓속말채팅을 고를수 있게 해줘, 드롭다운으로」
- 화면(`components/space/SpaceRoom.tsx` · `.module.css`): 입력창 왼쪽에 「보낼 범위」 드롭다운 — 전체(기본) · 팀 · 귓속말. 팀이 없으면 「팀 (팀 없음)」으로 비활성 + 이유(title · 안내). 귓속말을 고르면 「받는 사람 고르기」 칸(지금 이 마을에 접속한 사람, 나 · 차단한 사람 제외, 이름 순). 이름 누르기 · 사람 메뉴 「🤫 귓속말」은 예전처럼 바로 귓속말이 된다
- 대화 기록 머리표(`lib/space/chatScope.ts` lineTag): [팀](파란색) · [귓속말 → 이름](보낸 것) · [이름 → 나](받은 것, 보라색) · 회의실 · 라운지는 [회의실]처럼 그대로
- 서버(`chat-server/space.mjs`): 새 이벤트 `say:team` — 입장권의 내 팀(사이트 DB `my_team_tag` 값을 서명한 16자, 풀 수 없음)이 같은 사람 소켓에만 보낸다. 이 마을(방) 안이면 어느 장소든 받는다. 팀 없으면 거절 · 집중 중 거절 · 길이 · 빠르기 제한은 보통 말과 같다. 귓속말은 원래부터 받는 사람 소켓 하나에만 보냄(그대로)
- 오피스 팀 구역(1팀~11팀) · 라운지 안에서 「전체」로 한 말은 이제 오피스 전체에 간다(복도와 같음). 회의실만 그 안에서만 들린다(2026-12-24 사용자 「라운지도 그냥 전체 채팅으로 돌려줘, 회의실만 안에서만 들리게」). 대표 자리 공지는 그대로. 팀 구역의 화면 공유 · 잠그기 · 팀 이름은 그대로
- 팀 소속: 마을 팀(GAME-190, `useVillageTeam`)과 입장권 team이 같은 값. 팀을 바꾸면 refresh로 서버 쪽 값도 바뀐다
- DB 스키마 변경 없음
- 검증: `tests/chatScope.test.mjs` 5개 통과 · 마을 서버 `space.test.mjs` 「team chat」 새 시험 + 「office zones」 고친 시험 + 「whisper」 통과 · eslint(새 오류 0, 기존 경고 1) · tsc(기존 무관 오류 sql.js · lunar-typescript · EscapeCase만)
- 배포 순서(주의): 마을 서버(Docker chat-server)를 먼저 바꾸고 → 앱(master → Vercel). 앱만 먼저 나가면 「팀」 보내기가 5초 뒤 「보내지 못했어요」로 끝난다(전체 · 귓속말은 그대로 됨)
- 남은 것: 브라우저 화면 확인 안 함(좁은 화면에서 드롭다운 폭) · 운영 배포 · 노션 기록 · 강사가 팀 채팅을 볼 수 있게 할지(지금은 팀원만)

## 2026-12-24 CLS-106 수업 채팅 기록

- 처리한 날짜: 시작 2026-12-24 · 완료 2026-12-24(로컬 · 배포 전)
- 사용자(강사 전달): 「수업할때 실시간 채팅은 운영자분이 자기도 볼수있게 해달라고 하심 / 기록 남겨두고 참여못했을때 나중에 아카이빙해볼수있게」
- 지금 저장 위치: 실시간 수업(웹교안 /student/[sessionId] · 강사 화면) 채팅은 이미 마을 서버 DB `chat_messages`(방 = 수업 코드)에 남고 1년 뒤 지워진다(store.mjs prune). 차시 ↔ 수업 코드는 `class_days.live_code` · `past_live_codes`. 수업 채팅에는 귓속말이 없다(명령이 message · reaction · pin뿐) → 공개에서 뺄 것 없음
- 마을 서버 `chat-server/transcript.mjs`: `/transcript`에 `before`(메시지 번호, 숫자만)를 받아 앞 100개를 주고, 글마다 `id`를 같이 준다. 앱이 이어 읽어 차시 전체를 만든다(한 수업 최대 200페이지 = 20,000개). 예전 서버면 최근 100개만 읽고 「앞부분 빠짐」 표시
- DB 초안 `docs/sql/20261224_class_day_chat_archive.sql`(+ rollback): `class_days.chat_public`(기본 false) · `day_chat_access(p_day)` — 주강사 · 관리자 · 그 과정 운영자(can_view_course)는 언제나, 학생은 공개를 켠 · 숨기지 않은 차시이고 그 과정 수업 코드로 들어온 회원(class_joins)일 때만 수업 코드를 준다. **개발 · 운영 DB 어디에도 적용 안 함**
- 앱: `lib/course/chatArchive.ts`(권한 확인 → 비밀값으로 마을 서버 읽기) · `lib/course/chatLog.ts`(시간순 합치기 · CSV · TXT) · API `/api/chat/day/[dayId]`(JSON · `?format=csv|txt` · `?recent=1` 수업 중 최근 100개, 운영진만) · 권한 없으면 403
- 화면: 내 수업 > 과정 > 「수업 채팅 기록」 탭(학생 X) — 날짜 고르기 · 시간순 목록 · ⬇ CSV / TXT · 진행 중이면 위에 5초마다 새로 읽는 「실시간 수업 채팅」 칸(학생 화면에 안 들어가도 됨) · 주강사만 「학생에게 채팅 기록 공개 켜기/끄기」. 학생 차시 페이지 아래 「💬 그날 수업 채팅」(공개 켠 차시 · 그 과정 학생만, 읽기 전용)
- 마이그레이션 전에도 돈다: DB 함수가 없으면 운영진만 예전 방식(can_view_course)으로 읽고, 공개 켜기 버튼은 숨긴다
- 검증: `tests/chatArchive.test.mjs` 7개 · `tests/dayChatAccess.test.mjs`(PGlite에서 SQL 실제 실행: 주강사 · 운영자 O, 공개 끔 학생 X, 공개 켬 그 과정 학생 O, 다른 과정 학생 · 낯선 사람 · 비로그인 · 숨긴 차시 X) · 마을 서버 `transcript.test.mjs` 3개 통과 · eslint 통과 · tsc(기존 무관 오류만)
- 배포 순서: ① 개발 DB에 SQL 적용 · 확인 → 운영 DB(강사 확인) ② 마을 서버 transcript.mjs 교체(CLS-105 space.mjs와 같이) ③ 앱(master → Vercel)
- 남은 것: 브라우저 화면 확인 안 함 · 운영자 실시간 칸은 소켓이 아니라 5초 읽기 · 보관은 1년(마을 서버 prune) · 노션 기록

## 2026-12-24 CLS-105b 팀 채팅을 강사도 보게

- 처리한 날짜: 2026-12-24 (시작 · 완료)
- 강사 결정 원문: 「강사도 보게」
- 막는 자리: 마을 서버 `chat-server/space.mjs` `say:team` — 같은 팀(서명된 입장권 `team`) 소켓 + 강사(서명된 입장권 `admin`) 소켓에만 보낸다. 다른 팀 학생 · 팀 없는 사람에게는 가지 않는다.
- 강사에게 갈 때만 `team`(팀 이름)을 붙인다. 팀 이름은 사이트가 DB(`classflow_team` state)에서 읽어 입장권 `tname`에 서명해 넣는다(30자 · 제어 문자 거절). 강사 화면 머리표 `[2팀]`.
- 학생 화면: 팀 채팅 안내 「우리 팀원에게만 보여요 · 강사님도 볼 수 있어요」.
- 강사 판단 기준: 입장권 `admin`(사이트 관리자 `access === 'admin'`). 과정 운영자(course_operators)가 관리자가 아니면 아직 못 본다 — 필요하면 후속.
- 시험: `space.test.mjs` 「강사는 모든 팀 말을 팀 이름과 함께 받고, 다른 팀 학생은 못 받는다」 추가 → 63개 통과. `tests/chatScope.test.mjs` 5개 통과.
- DB 스키마 변경 없음. 배포는 마을 서버 먼저 → 앱.

## 2026-12-24 CLS-105c 팀 채팅을 과정 운영자도 보게

- 처리한 날짜: 2026-12-24 (시작 · 완료)
- 강사 결정 원문: 「운영자도 보게」
- 마을 팀은 과정에 묶여 있지 않다(classflow_teams에 과정 열 없음). 그래서 **말한 학생이 수강하는 과정의 운영진**에게 보낸다.
- DB 초안 `docs/sql/20261224_space_course_tags.sql`(+ rollback) `my_course_tags()` — staff = can_view_course(CLS-102 · CLS-106과 같은 판정)에서 관리자 갈래만 뺀 것(주강사 · 보조강사 · 운영매니저), student = class_joins 규칙(CLS-80 · CLS-106). 각 30개. **미적용.** 함수가 없으면 앱은 과정 표시 없이 입장권을 만든다(지금처럼 관리자만 받음).
- 앱 `myCourseTags()` → 입장권 `crs`(수강) · `ops`(운영) — 과정 번호를 sha256(`비밀:course:번호`) 16자로 바꿔 서명. 마을 서버는 모양(16 hex, 30개 이하)이 틀리면 입장 거절.
- 마을 서버 `say:team`: 같은 팀 → 그대로 / 관리자 또는 `p.ops ∩ me.crs` → 팀 이름 붙여서. 다른 과정 운영진 · 다른 팀 학생은 못 받는다.
- 학생 안내: 「우리 팀원에게만 보여요 · 강사님과 운영진도 볼 수 있어요」.
- 시험: space.test.mjs 64개 통과(운영자 시험 추가), tests/dayChatAccess.test.mjs에 my_course_tags PGlite 시험 추가(통과), chatScope 통과. 앱 전체 시험의 실패 8건(notices · spirits · titles · vote · zones)은 바꾸기 전 커밋에서도 똑같이 실패 — 이번 변경과 무관.

## 2026-12-24 GAME-284 오피스존 조별 퀴즈

- 강사 요청: 수업 초반에 조별로 앞 내용 복습 겸 강사 퀴즈. 사장 자리(오피스 대표 자리)에 앉으면 낼 수 있게, 조원 한 명이라도 맞히면 그 조 점수.
- 사장 자리 판정: 기존 `atBossSeat`(대표 자리 의자 12px 안 + 앉음) + 관리자. 앱은 `admin && mine.sit && atBossSeat(mine)`일 때 패널을 열고, 마을 서버도 `me.admin && atBossSeat(me)`를 다시 확인한다(시작 · 문항 내기).
- `chat-server/teamQuiz.mjs`(새): 문항 검사 · 고르기(한 번만, 출제자 제외) · 채점 `scoreQuestion`(조당 최대 1 + 먼저 맞힌 조 보너스) · 순위(같은 점수 같은 등수) · 사람마다 보내는 모습(정답은 공개 뒤에만).
- `chat-server/space.mjs`: `tquiz:start · ask · bonus · reveal · end · close · pick` 이벤트, 입장 때 `welcome.tquiz`. 조는 서 있는 팀 구역이 앱이 보낸 조보다 앞선다. `Dockerfile` COPY에 `teamQuiz.mjs` 추가.
- 앱: `lib/space/teamQuiz.ts`(조 목록 · 처음 묶음 · 묶음 저장), `components/space/TeamQuizPanel.tsx`(강사 패널 · 학생 팝업 · 점수판), `SpaceRoom.tsx` 연결. DB 스키마 변경 없음(묶음은 강사 브라우저에만).
- 검사: `tests/teamQuiz.test.mjs` 8개, 마을 서버 71개(조별 퀴즈 통합 시험 추가) 통과. 앱 전체 617개 중 7개 실패는 손대지 않은 origin/master에서도 똑같이 실패(notices · titles · vote · zones). eslint(기존 경고 1) · tsc(무관 기존 오류 제외) 통과.
- 화면: 로그인 계정 셋이 필요해 마을 전체는 못 띄우고, 실제 패널 컴포넌트 + 로컬 마을 서버를 쓰는 임시 페이지(커밋 안 함)로 강사 1 · 학생 2 창 확인. 캡처 `generated/worklog/2026-12-24/GAME-284/`.
- 남은 것: 앱 배포 + 마을 서버 다시 빌드(둘 다 강사 확인 뒤), 운영 오피스에서 대표 자리 앉기 → 문제 → 공개 → 끝내기 확인.

### 2026-12-24 GAME-284 추가 — 벽 리더보드 · 문항 배수

- 요청: 「옆에 조별 리더보드 만들어주고 실시간으로 점수 올라가면 리더보드 위로 올라가는거 보여주면 좋겠어 매 퀴즈 끝날때마다 긴장감있게」 · 「무조건 1점 주지말고 퀴즈별로 좀 다르게 x2배, x4배 문제도 있게 하면 역전도 가능해서 더 재밌을듯」
- 리더보드: `components/space/TeamQuizBoard.tsx` — 마을 좌표(대표 책상 오른쪽 · 화분 위 벽, left 2478 · top 520 · 폭 380)에 걸린 전광판. 판이 열려 있는 동안 오피스 모두에게 보인다. 정답 공개 → 「두근두근…」 1.8초 → 오른 점수 `+N`과 숫자 올라감 → 공개 직전 순서에서 새 순서로 줄이 미끄러지고 순위 오른 조에 ▲N. 1위 줄 강조, 끝내기 때 1위 팀 이름을 크게. 점수는 서버 값(`last.before` → `scores`)만 쓴다. 그림은 새로 만들지 않고 CSS(오피스 나무 갈색 · 크림)로.
- 배수: 서버 `cleanQuestion`이 `x`(1 · 2 · 4만, 없으면 1)를 문항에 저장하고 `scoreQuestion`이 (맞힘 1 + 먼저 맞힘 보너스 1) × x. 출제 패널에 배수 고르기, 문항 번호 옆 `x4` 표시. 학생 팝업 · 리더보드에 「x2 찬스!」 「x4 역전 찬스!」.
- 서버 모습에 `played`(한 번이라도 답한 조) · `last.before`(공개 직전 점수) · `question.x` · `last.x` 추가. 앱 `lib/space/teamQuiz.ts` `boardRows`(등수 · 공개 직전 등수 · 오른 점수).
- 검사: `tests/teamQuiz.test.mjs` 12개(배수 · 보너스 곱 · 배수 검사 · x4 역전 · 리더보드 등수 변동) · 마을 서버 71개 통과, eslint(기존 경고 1) · tsc 통과.
- 화면: 실제 리더보드 · 패널 컴포넌트를 실제 채점 함수로 돌리는 임시 페이지(커밋 안 함)에서 x1 → x4(5팀 0→8점 역전) → x2(2팀 ▲1) → 끝내기 확인. 캡처 `generated/worklog/2026-12-24/GAME-284/07~10`.

## 2026-12-24 GAME-285 오피스 「내 과정」 게시판

- 요청: 「오피스 쪽에 내가 참여하고 있는 과정 목록을 보여주는 게시판? 같은거도 하나있음 좋을거같음, 바로 눌러서 과정홈 들어가게」
- 자리: 오른쪽 책장 위 벽(`OFFICE_COURSE_BOARD` x 3700 · 아래끝 y 940, 폭 330). 벽에 걸린 코르크판이라 길을 막지 않고 마을 서버 지도와 상관없다. 조별 퀴즈 리더보드(x 2478~2858)와 떨어져 있다. 그림은 새로 만들지 않고 CSS(나무 테두리 · 코르크 · 핀 꽂은 메모 셋)로 오피스 색에 맞췄다.
- 여는 법: 판을 누르거나, 가까이(가로 230 · 판 아래 330 안) 가서 E 또는 「📌 내 과정 보기」 버튼. 마을 게시판의 `boardOpen`과 이름이 겹쳐 `courseBoardOpen`으로 따로 둔다.
- 창(`CourseBoardDialog`): 과정 이름 · 역할 · 기관 · 다음 수업 날짜 한 줄, 누르면 과정 홈을 새 탭으로. 없으면 「참여 중인 과정이 없어요」.
- 서버(`app/api/me/course-board` → `lib/course/courseBoardStore.ts`): 세션 본인만. 주강사 = `courses.owner_id`, 보조강사 · 운영매니저 = `course_operators.user_id`, 학생 = 계정에 저장한 내 수업(`class_joins`, RLS 본인 줄) 코드 → 그 코드가 붙은 차시 → 과정. 차시 · 과정 표는 service_role로 읽되 조건은 본인 줄에서 나온 코드 · 과정 id뿐. 로그인 안 하면 401(로컬에서 확인). 브라우저에만 있고 계정에 저장 안 한 수업은 안 나온다.
- 주소 규칙(`lib/course/courseBoard.ts`): 링크 있는 사람만 과정은 열쇠 포함, 학생에게 준비 중 과정은 안 보임, 팀원의 준비 중 과정은 `/me/courses/<slug>`. 역할이 여럿이면 높은 쪽. 다음 수업이 가까운 과정부터.
- 검사: `tests/courseBoard.test.mjs` 8개 통과. 앱 전체 629개 중 7개 실패는 origin/master와 같은 기존 실패. eslint(오류 0, 기존 경고만) · tsc 통과. DB 변경 없음.
- 화면: 실제 게시판 · 창 컴포넌트에 예시 과정 넷을 넣은 임시 페이지(커밋 안 함). 캡처 `generated/worklog/2026-12-24/GAME-285/`. 로그인한 실제 계정으로 운영 데이터를 띄워 보지는 못했다.

## CLS-108 일자 시작 설문 · 강사만 보는 서술형 카드 (2026-12-24)

- 요청: 2일차부터 일자마다 맨 앞에 전날 수업 설문(난이도 · 속도 · 어려웠던 점 · 건의 · 오늘의 TMI)과 전날 퀴즈 3문항(아이스브레이킹). 어려웠던 점과 건의는 강사만 본다.
- 코드: 서술형 카드 설문에 `private` 옵션(`lib/lecture/survey.ts` cleanSurvey · hidePrivateSurveys). 웹교안 `after` 의 `"private": true` 를 받는다(`lib/lecture/webDeck.ts`).
- 가림은 화면이 아니라 서버에서: `lib/live/server.ts` publicState 가 학생에게는 강사만 보는 장의 남의 답을 빼고 본인 답만 내려준다. 강사 화면은 프로젝터에 비칠 수 있어 「답 펼쳐 보기」로 접어 둔다(`components/lecture/SurveySlide.tsx`).
- 웹교안(저장소 밖 content/lectures, gitignore): 새싹 3주차 2~4일 맨 앞(표지 · 저작권 뒤)에 「지난 수업 퀴즈」 3장(전날 퀴즈 장 그대로, 한눈에 보기 그림만 뺌) + 그 뒤 설문 5장. 백업 `index.before-opener-20261224.html`.
- 검사: tests/privateSurvey 2 · liveSecurity 15(새 시험 CLS-108 포함) · survey 3 · webDeck 9 · webDeckConnect 2 · renderSurveyPdf 2 통과, eslint 통과. 해석기로 세 날 85 · 88 · 85장 확인, 헤드리스 Edge 렌더 확인.
- 순서 주의: 코드 배포를 먼저 해야 한다. 옛 코드는 `private` 를 버려서 건의 카드가 모두에게 보인다.

## CLS-109 복습폼 — 혼자 풀고 제출하는 한 장 폼 + 구글 폼식 응답 요약 (2026-12-24)

- 요청: 매일 첫 장 개념 확인 · 설문은 실시간 퀴즈가 아니라 강사가 시간을 주고 각자 풀어 내는 것. 구글 폼 집계처럼 몇 명이 무엇을 골랐는지, 의견은 모아서. 「복습폼」으로 강사가 추가할 수 있게. 구글 폼보다 읽기 쉽고 세련되게.
- 새 페이지 종류 `form`(`lib/lecture/reviewForm.ts`): 문항 = 객관식(정답 있으면 퀴즈) · 척도(5/10) · 서술(강사만 가능). 응답은 설문 응답에 `answers` 로 저장 — 백업 · 가명 · 기록 지우기 · 참여 점수가 그대로 따라온다.
- 서버: 학생에게는 본인 답만, 퀴즈 정답 번호는 「정답 공개」 전까지 빼서 보낸다. 공개 뒤에는 제출을 닫는다.
- 화면(`components/lecture/ReviewFormSlide.tsx`): 학생 — 카드 한 장 = 문항, 아래 진행 막대와 제출 · 다시 제출, 공개 뒤 맞힌 수와 정답 표시. 강사 — 제출 인원 · 퀴즈 평균 · 점수 분포, 문항별 막대(명 · %), 척도 분포와 평균, 의견 카드 모음(강사만 칸은 접어 둠), 정답 공개 버튼.
- 강사가 추가: 「이 페이지 앞/뒤에 추가」 → 페이지 종류 「복습폼」 → 기본 문항(난이도 · 속도 · 어려운 점 · 건의 · TMI) 체크 + 퀴즈 · 다른 질문을 글로(「-」 보기, 「*」 정답, 「(강사만)」).
- 웹교안: `after` 에 `{type:"form", prompt, items}`. 새싹 3주차 2~4일 맨 앞을 「지난 수업 돌아보기 · 복습폼」 안내 한 장 + 복습폼 한 장으로 바꿨다(CLS-108 의 실시간 퀴즈 3장 · 설문 5장은 뺌). 개념 확인 3문항은 전날 퀴즈를 옮기지 않고 안 낸 개념으로 새로 냈다.
- 검사: reviewForm 3 · liveSecurity 16 · privateSurvey 2 · survey 3 · webDeck 9 · webDeckConnect 2 · liveRanking 5 통과, eslint · tsc 통과. 로컬(webpack dev)에서 강사 요약 · 학생 폼 화면 확인.
- CLS-109 운영 확인(2026-12-24): 운영 시험 수업에서 강사 직접 추가 · 학생 제출 · 실시간 집계 · 강사만 의견 접힘 · 정답 공개 뒤 학생 화면 확인, 학생 기록 지움. 정답 공개 전 학생 화면 문항이 「객관식」으로 보여 CLS-109b 로 「퀴즈」 표시. 노션: https://app.notion.com/p/440abd06af53812e90c2f8f5fa5eb937

## GAL-10 프롬프트 결과물을 유코의 아지트에 공개 (2026-12-28)
- 기존 결과물 갤러리를 그대로 쓰고 동의·확인 표(azit_showcase)만 더함. 글을 고치면 다시 확인, 숨기거나 지우면 바로 빠짐
- 검사: 권한 시험 15개(PGlite), 갤러리·강의 시험 33개, tsc·eslint, 가짜 DB로 차시 자동 만들기 확인

## CLS-115 차시 실습 안내를 노션 가이드처럼 (2026-12-28)
- 사용자: 세미나 자료 페이지와 실습 가이드를 노션 대신 클래스플로우에 만든다
- 실습 안내(guide_md)에서 표 · 접는 칸(`<details><summary>`) · 코드 복사 버튼 · 그림을 보여 준다. HTML은 그대로 그리지 않고 접는 칸만 알아본다(`lib/course/guideParts.ts`)
- 일자에 붙은 실습은 「←」가 그 일자로 간다. 제목이 「실습가이드 N:」이면 차시 번호를 겹쳐 붙이지 않는다
- 12월 세미나 그림 · 연습 파일: `public/samples/guides/muse2612-*`
- 확인: 가이드 7개를 1280 · 390px에서 봄(넘침 없음, 그림 모두 보임, 복사한 글이 원문과 같음), 시험 35개
- 운영: 0b8665f7 배포. classflow-prod에 수업 `yuko-azit`(링크 공개, 주인 유코)·일자 2026-12-30·가이드 7개를 SQL로 만듦(원본과 md5 같음). 로그인 없이 7개 모두 200, 열쇠 없이는 404. 아지트 설문을 보내면 이 일자로 이어짐

## CLS-116 지난 아지트 세미나 자료를 달마다 따로 된 수업으로 (2026-12-28)
- 사용자: 노션 자료를 클래스플로우로 옮기되 안 들은 달 자료가 보이지 않게 「달마다 나눠」. 링크 열쇠가 수업마다 하나라 `yuko-azit-2607`~`2611`을 따로 만든다(12월은 `yuko-azit`)
- 노션 최종본 37쪽을 기계로 바꿈(글자 비교 모두 같음), 그림 237장 `public/samples/guides/azit26*`, 교안 PDF는 7 · 8 · 10 · 11월(9월은 노션에도 PDF가 없고 구글 드라이브 링크)
- 「참고: …」 · 「… Q&A」 글에는 차시 번호를 붙이지 않는다(`namesItself`)
- 노션 원본은 그대로 둔다
- 운영: 03d11e05 배포, classflow-prod에 수업 5개를 SQL로 만듦(글 md5 같음). 로그인 없이 37쪽 200 · 파일 243개 200, 열쇠 없거나 다른 달 열쇠면 404. guide_md는 20000자까지라 9월 · 11월 가이드 0은 표와 그림 설명 표기만 줄였다
- 교안 PDF 미리보기가 X-Frame-Options DENY에 막혀 `samples/guides/*.pdf`만 같은 사이트 끼워 넣기를 허용(next.config.ts)
- 12월(yuko-azit) 교안 PDF `muse2612-deck.pdf`(29장, 12/29 13:06 PPT 기준)를 올리고 일자에 연결
- 12월 웹교안(12/29): 저장소 `lecture-decks/muse-2612`(파일 75개, 35장 = 슬라이드 29 + 실습 가이드 6)를 만들고 일자의 html_url에 연결. DB 제약 때문에 `/lectures/muse-2612/index.html` 형식으로 넣는다. 생성기는 class-flow-merged `content/lectures/muse-2612/src/build.py`(git 제외)
- 가이드 요청문에 복사 버튼. stage가 `.gdoc` 안 누르기를 먼저 막아서 document 캡처 단계에서 받는다. 저장소의 `index-old1.html`은 복사 버튼이 안 되던 첫 판(쓰지 않음)
- 확인: 로그인 없이 휴대폰 · PC에서 35장, 영상 2개, 복사 버튼 6개 장. 강사 화면에서 실시간 수업을 시작하는 것은 확인하지 않음

## CLS-117 차시 사후 설문, 설문을 보낸 사람에게만 여는 자료 (2026-12-29)
- 사용자: 「수업시간에만 쓸수있게 하고 사후설문을 바로 이 사이트에서 진행하게 한후 참가한 사람만 가이드 열어주는거」, 「앞으로는 전부다 여기서 할거야」(구글 폼 · 아지트 설문 대신)
- 설문을 켠 차시는 교안 · 가이드 · 추가 자료가 수업 시간(설정한 시간, 실시간 수업 중)에만 열리고, 그 밖에는 설문을 보낸 사람에게만. `open_lessons`는 늘 열린다(미리 해 오는 가이드)
- 표 `class_day_surveys` · `class_day_survey_answers`, 함수 `day_survey_gate` · `submit_day_survey`(docs/sql/20261229_class_day_surveys.sql). 답에 이름 · 이메일 · 계정 없음, 읽기는 can_manage_course만
- 보낸 표시는 서명한 쿠키(1년), 다른 기기용은 `/api/day-survey?…&t=`. 서명 열쇠는 SUPABASE_SERVICE_ROLE_KEY라 이 열쇠를 바꾸면 예전 표시가 풀린다
- 웹교안 통과증도 같은 규칙. 수업 시간에 받은 통과증은 닫는 시간 30분 뒤 끝난다
- 한계: 화면과 교안 파일은 서버가 막지만 `lessons_for_viewer`를 직접 부르면 가이드 글이 나온다. PDF(`/samples/guides`)는 주소를 아는 사람에게 열린다
- 아지트 `/survey`는 12월 차시로 넘긴다(azit vercel.json redirects). 다음 달에는 주소를 바꾼다
- 처리방침에 「수업 사후 설문」 줄 추가(판 번호는 그대로, 전문가 검토 전)

## CLS-118 차시마다 교안 · 가이드 공개 버튼 (2026-12-29)
- 사용자: 「강사는 수업이 끝나고나서의 자신의 교안과 가이드 공개 여부를 수업마다 버튼으로 on/off」
- 강사 차시 화면 「학생에게 자료 공개」: 교안, 실습가이드와 추가 자료를 따로. 켜면 링크 받은 누구나 언제든, 끄면 수업 중과 설문을 보낸 사람만(설문이 꺼진 차시는 실시간 수업 중에만)
- `class_day_surveys.deck_open` · `guide_open`(docs/sql/20261230_class_day_open_buttons.sql). 줄이 없는 차시는 예전처럼 모두 공개. 설문을 새로 켜면 둘 다 잠근다

## CLS-119 설문 미리보기 (2026-12-30)
- 사용자: 「설문이 안나오는데 어디에 있다는거임」. 여는 시간 전에는 강사도 설문을 볼 곳이 없었다
- 강사 차시 화면 「사후 설문」 칸과 자료 페이지(강사로 볼 때)에 「📮 설문 미리보기」. 학생과 같은 문항이고 보내지지 않는다
- 학생에게는 설문이 열리기 전에 언제 이 자리에서 열리는지 알려 준다

## CLS-133 채팅 이모지는 + 버튼을 눌렀을 때만 (2026-12-30)

- 메시지에 마우스를 올리면 이모지 줄이 끼어들어 채팅이 밀렸다. 메시지마다 + 버튼을 두고, 누르면 `EmojiPicker`가 채팅 위에 겹쳐 뜬다(portal, 전체화면이면 그 안)
- 강사 핀 버튼은 자리를 늘 비워 둬서 글이 밀리지 않는다

## CLS-132 앞 Step 체크 표시가 풀려 보이던 것 (2026-12-30)

- 저장은 「여기까지」 하나라 마지막에 누른 Step만 칠했다. `progressShown`으로 앞 Step도 함께 칠한다. 저장값과 집계는 그대로

## CLS-131 가이드 그림 크게 보기, 강사 화면 뒤로 가기 (2026-12-30)

- `lib/lecture/guideZoom.ts`: 가이드 그림을 누르면 바깥 페이지에 크게 띄운다(가이드 iframe이 길어서 안에 띄우면 화면 밖에 뜬다)
- 강사 화면 `LabBoardButton`도 기록 칸을 만든다. 실습 바의 「결과물 올리기」는 `boardCard`면 같은 창을 연다
- 확인 못 함: 로그인한 강사 화면

## CLS-130 설문 문항, 설문 결과 페이지, Q&A, 수업 페이지 정리 (2026-12-30)

- SQL: `docs/sql/20261230_day_survey_classflow.sql`(운영, 개발 적용). 예전 7칸 제출도 그대로 받는다
- 결과: `/courses/<수업>/d/<날짜>/results` — 사전 설문(신청 때 받은 답)만 보여 준다. 사후 설문 답은 강사 관리 화면에서만. 자료는 `lib/course/preSurvey.ts`
- 수업 페이지: 실시간 수업 중 미리보기 제거, zip 버튼, Q&A와 설문 결과 칸, 설문은 맨 아래에 접음
- 가이드 끝 이동 버튼은 교안이 `cf-go`를 보내고 StudentView가 혼자 넘겨 보기로 연다
- 강사 화면에도 `LabBoardButton`(role=teacher)
- 확인 못 함: 로그인한 강사 화면

## CLS-129 실습 가이드 쓰기 편하게 (2026-12-30)
- 요청: 「체크 해제가 안되네?」, 「x를 체크해야지 옆에 x 현황이 보이네 통일성이 없어」, 「강사 화면에서도 전체화면일때 참여현황 나와야할듯」, 「실습0 가이드로 어떻게 가?」, 「뮤즈로 바로 이동할수있는 무언가를 넣어줘야」
- 「끝났어요」, 「막혔어요」를 다시 누르면 해제된다. Step 2부터는 앞 Step을 끝낸 상태로 돌아간다(`lib/lecture/progressPick.ts`).
- 목차의 ⭕와 ❌는 0명이어도 늘 같이 보인다.
- 발표(전체) 화면 오른쪽 칸에 「단계별 참여 현황」 카드를 넣었다.
- 12월 아지트 웹교안: 실습 1 가이드 맨 위에 「실습가이드 0 열기」, 모든 실습 가이드 맨 위와 요청문 아래에 「뮤즈 열기」. 글꼴 파일은 v10.
- 일자 페이지: 실시간 수업이 붙으면 목록에서 빠지던 「미리 해 오기」 가이드를 맨 위에 남긴다.
- 12월 가이드 캡처 네 장(데이터 관리, 권한, 커넥터, 사이드 채팅)에 누를 자리를 빨간 네모와 번호로 표시했다. 갤러리에는 실습 2, 3, 5 강사 예시를 올렸다(2와 5는 답을 가림).
- 확인: 로컬 시험 수업에서 누르기와 해제, 강사 전체화면, 휴대폰 크기. 시험용 서버는 `next dev --webpack`으로 켠다(node_modules가 바로가기라 기본 방식은 못 켠다).

## CLS-128 채팅으로 답하는 퀴즈 (2026-12-30)
- 요청: 「채팅으로만 받게해, 한곳에서만 받아 헷갈리잖아」
- CLS-127에서 참가자 화면에 넣은 보기 네 개를 뺐다. 답은 클래스플로우 수업 채팅으로만 받는다.
- 문항 글이 「[채팅]」으로 시작하면, 학생이 보낸 채팅을 보기와 비교해 퀴즈 응답으로 넣는다(`lib/lecture/chatQuiz.ts`, `components/chat/ChatRoom.tsx`). 챗GPT, 지피티, 오픈AI, 클로드, 앤트로픽 등 여러 표기를 알아본다.
- 답하면 1점, 정답 공개 때 맞힌 사람은 2점 더. 공개 뒤에 적은 답은 서버가 받지 않는다. 회사 이름이 없는 채팅은 답으로 치지 않는다.
- 「챗GPT」, 「클로드」처럼 하나씩 나눠 보내도 보낸 순서가 dots, Duet이면 맞힌 답으로 친다(「하나씩 적어도 순서가 맞으면 맞다고 해줘야지」). 채팅 화면을 새로고침하면 먼저 보낸 글은 잊는다.
- 구글 미트 채팅은 읽을 수 없어서 점수에 들어가지 않는다.
- 확인: `tests/chatQuiz.test.mjs`, 점수 계산, 화면. 실제 수업에서 채팅을 보내는 시험은 아직 못 했다.

## CLS-127 회사 맞히기 장을 랭킹에 반영되는 퀴즈로 (2026-12-30)
- 요청: 「퀴즈로 바꿔 줘」, 「UI는 그대로 하고 랭킹에만 반영되게」
- 웹교안 8장의 강사 화면은 그대로 두고, 참가자 화면(html.cf-student)에만 보기 네 개를 보인다. 답하면 1점, 정답이 공개되면 맞힌 사람은 2점 더.
- 「다음」을 한 번 누르면 가린 상자가 열리며 정답이 공개되고, 한 번 더 누르면 비교표(9장)로 간다.
- 확인: 해석기, 점수 계산, 강사와 참가자 화면, 보기 누르기. 글꼴 파일은 v6. 실시간 수업은 다시 시작해야 반영된다.

## CLS-126 아지트 12월 교안 공식 문서 대조와 회사 맞히기 장 (2026-12-30)
- 슬라이드 28장과 가이드 7개의 제품 설명을 메타 공식 글과 대조했다. 한국 출시일, 제휴사 9곳, 무료 범위, 앱을 닫아도 계속하는 작업, 보내기와 구매 전 승인, 읽기와 쓰기 권한 나누기, 저장한 게시물 활용은 모두 맞았다.
- 고친 곳: 가이드를 메일로 보낸다는 옛 안내, 설문 이메일이 선택이라는 옛 안내(PPT 노트), 카카오페이는 가맹점에서만 된다는 조건 추가.
- 새 장: 웹교안 8장 「어디서 만든 걸까요?」(채팅 참여). 비교표는 9장으로 밀렸고 전체 38장. 실시간 수업은 다시 시작해야 반영된다. 글꼴 파일은 v5.
- 공식 문서에서 못 찾은 것: 추천인 코드 48시간과 토큰, 엑셀과 워드 올리기, 인스타 조회수 읽기. 강사 계정 화면에서 직접 확인한 내용이라 그대로 뒀다.
- 근거: about.fb.com/ko/news/2026/12/meta-muse-launch-in-korea, about.fb.com/ko/news/2026/12/muse-partners-with-kakao-pay, about.fb.com/ko/news/2026/09의 뮤즈 소개, muse.ai/blog의 안전 글.

## CLS-125 아지트 12월 교안의 AI 비교 장 고치기 (2026-12-30)
- 신고: 뮤즈를 ChatGPT Work, Claude Cowork와 비교했는데 같은 종류인 dots, Claude Duet과 비교해야 한다.
- 웹교안 8장, PPT 7장, 학생용 PDF 7장의 표와 대본을 ChatGPT dots, Claude Duet으로 바꿨다. 글꼴 파일은 v4.
- 근거(12/30 확인): openai.com/index/introducing-dots, help.openai.com 20001530과 20001529, claude.com/blog/claude-duet, claude.com/product/claude-duet.

## CLS-124 대본을 띄울 때 전체화면이 풀리면 되돌리기 (2026-12-30)
- 신고: 「전체화면이 풀리면서 뜨네?」 (사용자 크롬). 시험용 크롬 창에서는 재현되지 않아 원인은 못 찾았다.
- 대본 창을 여는 순간 전체화면이 풀리면 발표를 닫지 않고 바로 다시 전체화면으로 들어간다. 브라우저가 막으면 다음 클릭이나 키 입력 때 들어간다.
- 확인: 진짜 크롬 창에서 일부러 풀리게 한 경우, 평소 경우, 작은 창 기능이 없는 경우. 나가기는 평소처럼 닫힌다.

## CLS-123 전체화면에서 대본 창 띄우기 (2026-12-30)
- 요청: 「전체화면에도 대본 팝업 띄우기 있음해」
- 전체화면 조작 바에 「대본 띄우기」 버튼. 누르면 작은 대본 창이 항상 위에 뜨고, 다시 누르면 닫힌다. 강사 화면에만 있다.
- window.open은 크롬이 전체화면을 풀어서 Document Picture-in-Picture를 쓴다. 지원하지 않는 브라우저는 예전 별도 창으로 연다(이때는 전체화면이 풀릴 수 있다).
- 확인: 로컬 임시 페이지에서 전체화면 유지, 대본 창과 전체화면 양쪽에서 화살표로 장 이동, 닫기. 실제 강사 화면은 로그인이 필요해 직접 보지 못함.

## CLS-122 사후 설문에 이메일 · 소식 받기, 안내 메일 (2026-12-30)

- 사용자 「둘 다 넣어 줘」, 「설문 제출하면 이메일로 기존처럼 가는거맞지?」, 「가이드는 굳이 보내줄 필요없고 안내문구로」, 「아지트 사이트, 클래스플로우, 포트폴리오도 같이 홍보」
- DB(docs/sql/20261230_day_survey_contact.sql, 개발 · 운영 적용): class_day_surveys.ask_contact(기본 끔), 답에 email, news, mailed_at. submit_day_survey 7칸 판, claim_day_survey_mail(service_role만). 운영은 12월 차시만 켬
- 화면: 교안 36장과 자료 페이지 폼이 11월과 같은 6문항. 강사 화면에 이메일, 소식 받기, 「이메일 복사」
- 메일: 앱이 서명된 답 표시를 Apps Script(강사 Gmail)에 넘기면, 스크립트가 /api/day-survey/mail에서 주소를 한 번만 받아 보낸다. 나눠 갖는 비밀번호 없음. 코드 lecture-harness 유코의-아지트/2026-12-meta-muse/instructor-only/apps-script/survey-thanks-mail.gs. 사이트 소개 칸은 소식 받기 「네」에게만
- 처리방침에 이메일, Gmail 줄 추가(전문가 검토 전, 판 번호 그대로)
- 검증: 단위 시험 21개, eslint, tsc 통과. 운영에서 이메일 없는 답 400, 서명 없는 메일 요청 403, 6문항 제출과 저장 확인. 시험 답 지움
- 메일 연결(강사가 Apps Script 배포와 권한 허용): SURVEY_MAIL_HOOK에 웹 앱 주소를 넣음. 첫 메일에 세미나 이름 대신 날짜가 들어가서 수업 이름으로 고침(f2a7821d)
- 메일 디자인 다시(사용자 「가독성이 너무 별로, 이미지나 레이아웃을 왜 응용 안했지」): 아지트 캐릭터 그림(public/mail/*.jpg 7장)과 카드 배치, Apps Script 버전 2로 배포(주소 그대로)
- 메일 확인: 「네」(사이트 소개 있음)와 「아니요」(없음) 한 통씩 발송, 같은 답으로 다시 부르면 409, 시험 답 지움

## CLS-121 교안 안에서 바로 하는 사후 설문과 결과물 올리기 (2026-12-30)

- 사용자 「그냥 마지막장에 설문바로 할수있게 추가하면 되는거아냐? 열어놓고」, 「11월 결과물 숭범님 스벅 기프티콘 넣어두고」, 「이제부터는 결과물 공유도 디스코드 말고 여기서 갤러리에」
- 웹교안 muse-2612 35장 → 37장: 3장 11월 결과물 이벤트, 35장 결과물 공유(실습 7), 36장 사후 설문. 생성기 src/build.py의 winner_slide, result_slide, survey_slide. 다음 달에는 DAY_ID, COURSE, KEY, RESULT_LESSON만 바꾼다
- 설문: 교안이 POST /api/day-survey(같은 사이트, JSON만) → submit_day_survey → 자료 여는 쿠키. GET ?check=<차시>로 이미 보냈는지 확인. 자료 페이지 폼과 저장 함수 submitDaySurvey를 같이 쓴다
- 문항 문구와 필수 여부를 11월 폼에 맞춤(아쉬웠던 점 필수). 이메일과 소식 받기는 넣지 않음(처리방침 그대로)
- 결과물: 교안 버튼이 실시간 수업 학생 화면이면 cf-lab 메시지로 결과물 창을 열고, 아니면 갤러리 페이지(8번 차시, 로그인 필요)를 연다
- 운영 DB: lessons 8번 「결과물 공유」 추가, 12월 설문 survey_from을 12/30 00:16으로, open_lessons {1,8}. 스키마 변경 없음
- 검증: 단위 시험 21개, eslint, tsc 통과. 운영 학생 화면(390px, 1440px)에서 설문 제출, 자료 열림, 결과물 창 열림 확인. 장 구성은 시험 브라우저에서만 37장으로 바꿔 봄(켜져 있던 수업은 35장 구성). 시험 답 2개는 지움
- 못 본 것: 수업을 다시 시작한 뒤의 강사 화면, 결과물 실제로 올리기

## CLS-120 아지트 12월 실습 파일을 실무 파일로 (2026-12-30)
- 사용자: 「xlsx, pdf, docx 등 실제 업무에서 많이 쓰이는 확장자 파일 위주로 만들어서 zip으로 묶어서」, 「진짜 정리 안된 느낌으로, 분량도 많게」
- `public/samples/guides/muse2612/`: zip 하나(파일 9개) + 휴대폰에서 바로 받을 낱개 4개. 옛 txt · csv는 지움
- 원본과 생성기는 lecture-harness 2026-12-meta-muse `instructor-only/practice-src`, 정답은 `practice-answer-key.md`
- 실습가이드 0 · 2 · 5와 웹교안 · PDF도 새 파일에 맞춤. 뮤즈에서 직접 돌려 정답과 같은 것을 확인

## CLS-110 새싹 4주차 웹교안 1~4일 (2026-12-31)

- 요청: 「4주차 웹교안부터 시작해」. 매일 맨 앞에 전날 퀴즈 · 간단 설문 · 아무말 대잔치(복습폼).
- 만든 것(저장소 밖 content/lectures, gitignore): 생성기 `_sesac2-w4/`(kit.py · w4.css · build.py · check.ts · shoot.py · days/d1~d4.py) → `sesac2-w4d1`~`sesac2-w4d4`. 하루 88장(덱 81 + 복습폼 안내 1 + 실습 가이드 6), 퀴즈 15 · 18 · 18 · 18, 실습 25~48.
- 대본은 덱 노트에서 읽고, 화면과 어긋나는 말만 일자 파일 `NOTE`로 바꾼다. 강사 메모(`>` 줄, 형성평가 정답 포함)는 뺀다.
- 검사: 최신 webDeck 해석기로 네 날 읽기 통과(빈 대본 0 · 없는 파일 0), 352장 촬영 겹침 · 넘침 0, 화면 오류 0.
- 2026-12-31 강사 확인 뒤 운영(classflow-prod) · 개발(yuco-store-dev) `lecture-decks` 에 `sesac2-w4d1`~`w4d4` 업로드, 운영 과정 1/13 · 1/14 · 1/15 · 1/18 차시 「웹교안 주소」에 연결. 운영에서 네 날 응답 200 · 크기 일치 · 그림 278개 문제 0. 실시간 수업 시작 · 실습 붙이기는 안 함.
- 업로드 방법: 날마다 파일을 한 묶음(JSON)으로 만들어 저장소 화면에서 풀고, File에 `path`(폴더 경로)를 달아 업로드 칸에 넣으면 폴더째 한 번에 올라간다.
- 노션: https://app.notion.com/p/447abd06af538132b619f303e34d6bff
