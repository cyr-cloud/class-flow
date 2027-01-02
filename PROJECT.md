# 클래스플로우 (ClassFlow)

- 이름: 클래스플로우 - 강의 공간 · 갤러리
- 경로: `C:\Users\rkdld\Desktop\yuniqcoding\class-flow-merged`
- 원격: https://github.com/cyr-cloud/class-flow (작업 브랜치 `feature/course-gallery`)
- 완료 기준: `docs/development-checklist.md` · 요구사항: `docs/functional-spec.md`
- 사용자 할 일: `USER_ACTIONS.md` (공개까지 순서)
- 노션 프로젝트: https://www.notion.so/419abd06af53811cab24d024700dbecd
- 노션 백로그 표: https://app.notion.com/p/429abd06af53812cbdf1d90025875021
- 노션 상위 허브: https://www.notion.so/0a4b232864bb467186f1a4086ca3eaac (YuniqCoding)
- 날짜 페이지
  - 2026-11-15: https://www.notion.so/419abd06af5381f6a785ed349ffda58e
  - 2026-11-16: https://www.notion.so/41aabd06af5381b9a893e6eb514d35c9
- 노션 기능 페이지(2026-11-20부터 기능 단위 + 처리 날짜):
  - HOME-02·03 (2026-11-20): https://www.notion.so/41eabd06af5381b4ae5af38243612495
  - GAL-01a (2026-11-20): https://www.notion.so/41eabd06af53819f9e12f6d8043b0aad
  - GAL-01b (2026-11-20): https://www.notion.so/41eabd06af5381a28b30c38e16600c77
  - GAL-01c·08 (2026-11-20): https://www.notion.so/41eabd06af538121ad5dd93a3a507531
  - GAL-02 (2026-11-20): https://www.notion.so/41eabd06af5381f0925ce2f5fbd92407
  - GAL-상세 (2026-11-20): https://www.notion.so/41eabd06af53817cbaace3dae62f7213
  - GAL-03 (2026-11-20): https://www.notion.so/41eabd06af5381f1b00dd77ee78e84a3
  - GAL-04 (2026-11-20): https://www.notion.so/41eabd06af53813199b2e62abe29169e
  - GAL-05 (2026-11-20): https://www.notion.so/41eabd06af5381058020f73eb6916097
  - GAL-07 (2026-11-20): https://www.notion.so/41eabd06af538176bab6f06f5e865eb7
  - GAL-06 (2026-11-20): https://www.notion.so/41eabd06af53810ca94ce6e6e7e9171a
  - ADM-02 (2026-11-20): https://www.notion.so/41eabd06af5381c4b4f7fa4e1b8ff9dd
  - GAL-검증 (2026-11-20): https://www.notion.so/41eabd06af538198a5a6f47c4046f3c0
  - LEGAL 태스크 추가 (2026-11-20): https://www.notion.so/41eabd06af538195b93cc42271e897fb
  - LEGAL-04·05 (2026-11-20): https://www.notion.so/41eabd06af5381f0a484d85145811ca7
  - LEGAL-07 (2026-11-20): https://www.notion.so/41eabd06af5381caacece88432f4c280
  - 사용자 할 일 정리 (2026-11-20): https://www.notion.so/41eabd06af538106a482e123983d3976
  - SHARE-01·02 (2026-11-22): https://www.notion.so/420abd06af5381c6a9b0f5939c9171da
  - SHARE-03 (2026-11-22): https://www.notion.so/420abd06af5381048a6dee46b9884c0b
  - ADM-03 (2026-11-22): https://www.notion.so/420abd06af5381e097fbca5e9dab709b
  - SHARE-04 (2026-11-22): https://www.notion.so/420abd06af53818b826ccfa8fbb70522
  - HOME-01 (2026-11-22~23): https://www.notion.so/420abd06af53811e9cf0f1d8888b0e2f
  - 공개 강의 확인 HOME-01b·SHARE-04b·GAL-검증b (2026-11-23): https://www.notion.so/420abd06af5381159c2ce56d55e489f4
  - 버전 계획 · 버전별 직접 확인 (2026-11-24): https://www.notion.so/422abd06af5381cba226d63486c97476
- 노션 명세: https://www.notion.so/419abd06af5381acb38ec5f2ac476d87
- 계정: 스토어와 같은 Supabase 프로젝트 `yuco-store-dev` (무료 플랜, 사용이 적으면 일시정지됨)

## 실행

```powershell
cd C:\Users\rkdld\Desktop\yuniqcoding\class-flow-merged
npm ci
$env:CLASSFLOW_LOCAL_ONLY='1'; npx next dev --hostname 127.0.0.1 --port 3311
```

검사: `npx tsc --noEmit` · `node --test tests/*.test.mjs` · `npx eslint app components lib`

## 배포
- Vercel: `yuco` 팀 / 프로젝트 `class-flow` (https://vercel.com/yuco/class-flow), 저장소 cyr-cloud/class-flow, 운영 브랜치 master
- Supabase 개발: `yuco-store-dev` (mexwazzzxxprsyiqwszp) · 운영: `classflow-prod` (xytojvrpsksavwjfhwwh, Seoul, 2026-11-25 생성, 마이그레이션 23개 적용)
  - GAME-83 펫 진화 (2026-12-03): https://www.notion.so/42babd06af53817292eae77165a73a31
  - GAME-84 OX 퀴즈존 (2026-12-03): https://www.notion.so/42babd06af5381bb8683c5ad73be857a
  - TIMER-01~05 남은 시간 타이머 (2026-12-06): https://www.notion.so/42eabd06af538192901bc5cb6c422a84
  - CLS-00 노션식 과정 운영 — 강사 마이페이지·과정·일자별 수업자료 (2026-12-06): https://www.notion.so/42eabd06af5381dab0d1d946e75f4f4c
  - CLS-40·41 강사 → 수업 만들기 → 첫 차시 만들기 (2026-12-07): https://app.notion.com/p/42fabd06af5381b59d41d5ea901e8701
  - CLS-42 공유 링크로 교안 바로 보기·실시간 수업 따라가기 (2026-12-07): https://app.notion.com/p/42fabd06af538178adfbd18914e6ecfd
  - CLS-44 움직이는 교안을 강사 실시간 화면에 (2026-12-07): https://app.notion.com/p/42fabd06af5381e7bfceeb9da5be303e
  - GAME-117 훈련장 정답 축하 고양이 (2026-12-07): https://app.notion.com/p/42fabd06af53812989f5c41ddd4bb250
  - CLS-60·61 학생 혼자 넘겨 보기 · 교안 첫 연결 (2026-12-07): https://app.notion.com/p/42fabd06af53816a947ffe755d73b4d1
  - CLS-62 내 강의실 복습하기 · 마이페이지 넓히기 (2026-12-07): https://app.notion.com/p/42fabd06af5381c89270c85ee830fd26
  - GAME-118 훈련장 낸 답안 유지 (2026-12-07): https://app.notion.com/p/42fabd06af5381f79829c2db4b2a9d1d
- 노션 기록 이름 규칙(2026-12-06): `~/.claude/skills/project-workflow-log/references/naming-rules.md` — 기능 페이지는 분류 페이지 아래에만, 제목 `작업ID 기능 이름 (YYYY-MM-DD)`, 아이콘은 분류 페이지에만
- 분류 「과정 · 일자별 수업자료」(CLS): https://www.notion.so/42eabd06af5381c5a7ffebd40bef5453
  - CLS-145 새싹 3주차 웹교안을 앞 주차와 잇기 (2027-01-01): https://app.notion.com/p/448abd06af5381199037fa8895c68d59
  - CLS-108·109 복습폼 혼자 풀고 제출 · 응답 요약 (2026-12-24): https://app.notion.com/p/440abd06af53812e90c2f8f5fa5eb937
