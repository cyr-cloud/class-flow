# 배움 오솔길 이야기 삽화 만드는 법

2026-12-14 사용자 요청 「코덱스 써서 감정 이입할 수 있는 이미지도 좀 뽑아서 넣어줘」. 「프롬프트 설계 기초」(무명 주방 이야기)에 처음 7장(대표 1 + 단원 6)을 넣었고, 같은 날 사용자 「왜 이미지는 넣다 말았어?」에 따라 **문제마다 1장**(18장)으로 채웠다. 새 과목도 문제마다 1장이 기준이고, 빠지면 빌드가 멈춘다. 다음 과목(2~4일차 주제 과목)도 이 방식 그대로 만든다.

## 도구

- 이 PC의 Codex CLI(ChatGPT 로그인) 내장 이미지 생성. 별도 API 키·`.env`는 쓰지 않는다.
- 대표 그림을 먼저 만들고, 나머지는 **대표 그림을 참고 그림으로 붙여**(`-i cover.png`) 인물·화풍을 맞춘다.

```
codex exec --skip-git-repo-check --sandbox workspace-write -i cover.png - < prompt.txt
```

프롬프트는 반드시 표준 입력(`-`)으로 넘긴다. `-i` 뒤에 프롬프트를 그냥 쓰면 그림 경로로 읽혀서 「No prompt provided」가 난다.

## 그림 기준

- 가로 16:9, 따뜻한 손그림 디지털 일러스트(과슈 질감), 모카 브라운·크림·세이지 그린 — ClassFlow 화면 톤과 맞춘다.
- **그림 속 글자·숫자·로고 금지.** 화면·종이·점수판은 색 덩어리로만.
- 창작 인물. 실제 방송 프로그램·실존 인물·연예인·상표를 닮게 하지 않는다.
- 얼굴에 감정이 보이게, 인물이 크게 보이는 중간 거리 구도.
- 받은 PNG는 긴 변 1280px, webp 품질 74로 줄여 `content/practice/img/<원본 sha256 앞 16자리>.webp`에 둔다(한 장 85~95KB).
- 공개 폴더(`public/`)에 두지 않는다. `/api/practice/bank/img/<이름>` 로그인 회원 전용 경로로만, 지연 로딩.
- 원본 PNG는 저장소에 넣지 않는다(장당 2.5MB).

## 인물 설정(무명 주방)

| 인물 | 외형 |
|---|---|
| 윤하 | 24살쯤, 짧은 웨이브 진갈색 단발 + 작은 금색 머리핀, 동그란 얇은 안경, 소매 걷은 흰 조리복, 노트북 담당 |
| 도건우 | 45살쯤, 키 큼, 뒤로 넘긴 희끗한 머리, 다듬은 수염, 소매 걷은 회색 셔츠 + 남색 앞치마 |

배경: 큰 요리 경연 스튜디오 안 골목 팀 조리대.

## 공통 프롬프트

```
Use your built-in image generation tool (not code, not an API key) to create ONE landscape 16:9 illustration and save it as <파일 이름> in the current folder. Use the attached cover.png as the reference for art style and for both characters' exact appearance; keep them identical.
Style: same warm, soft hand-drawn digital illustration with gentle gouache texture, muted mocha-brown, cream and sage-green palette, cozy lighting. Absolutely no text, letters, numbers, logos or writing anywhere (screens, papers and boards show only simple shapes or colored blocks).
Characters (original, not resembling any real person or TV show):
- Yunha: young woman about 24, short dark-brown wavy bob with a small gold hair clip, round thin glasses, white chef jacket with rolled sleeves, works on a laptop.
- Dogeon: man about 45, tall, swept-back salt-and-pepper hair, trimmed beard, grey shirt with rolled sleeves under a dark navy apron.
Setting: their team station in a large cooking competition studio.
Scene: <장면>
Show clear emotion on the faces. Medium shot, characters large enough to read expressions.
```

대표 그림(cover)은 참고 그림 문장 없이 같은 기준으로 먼저 만든다.

## 장면 목록

| 그림 | 넣은 문제 | 장면(프롬프트의 SCENE) |
|---|---|---|
| `a4257a01dbc67672.webp` | 1. 첫 출근 | Cover image. A small team kitchen station in a big cooking competition studio; Yunha sits at the steel counter with an open laptop beside cutting boards and vegetables, Dogeon stands behind her pointing at the screen encouragingly, other contestants blurred in background. Feeling: first day, nervous excitement. |
| `0549b9ce431bdc09.webp` | 2. 메뉴 소개 카드 ① | Yunha holds a small folded paper note that Dogeon has just handed her before the round starts; she is about to type it into the laptop, determined and a little proud. Dogeon gives a firm encouraging nod. Feeling: getting the first job right. |
| `93ad3fdafcfbc4d2.webp` | 7. 점수판이 엉뚱한 등급을 읽었다 | A big scoreboard display behind them shows a jumble of oddly sized colored blocks in a chaotic messy layout. Yunha stares at it open-mouthed and embarrassed, hands on her cheeks; Dogeon looks at the board with a wry half-smile, arms crossed. Feeling: oops, the output came out in a weird shape. |
| `a9724a9da4cce38d.webp` | 9. 원가 계산에서 틀렸다 | Yunha at the counter with a pocket calculator, a pile of receipts and ingredients (beef, onions, sesame oil) spread out, frowning anxiously at the laptop; a cost mistake. Dogeon leans in and taps the receipts one by one, calmly showing her to go step by step. Feeling: worry turning into understanding. |
| `b9f92b2a6d801178.webp` | 12. 기출 예시 보여 주기 | Yunha arranges three neatly plated example dishes in a row on the counter as a model to follow, photographing them for the laptop; she looks focused and hopeful. Dogeon nods approvingly beside her. Feeling: showing good examples first. |
| `e7e83a088fe597b9.webp` | 15. 같은 요리에 등급이 매번 다르다 | Two identical plates of the same dish sit side by side in front of a judges table; one judge raises a green paddle and another a dull grey paddle (no markings). Yunha looks puzzled between the two plates, Dogeon raises an eyebrow thoughtfully. Feeling: same dish, different grade, why? |
| `431a44979e908c15.webp` | 18. 주방 상식 퀴즈 성적표 | Evening after the final round, warm string lights. Yunha typing on the laptop with a satisfied smile while Dogeon claps her on the shoulder proudly; teammates cheering softly in the background, a small trophy-like bowl on the counter. Feeling: hard work paid off, the final report card looks good. |

| `d8cfd0ca418a5244.webp` | 3번 | Dogeon hands Yunha a second, different small note while pointing at a fresh new dish being plated for this round; Yunha nods attentively, pen in hand, two separate notes side by side on the counter. Feeling: getting it, organized. |
| `73bf1c74386c6e40.webp` | 4번 | Yunha stares in shock at the laptop as a teammate brings over a plate of the previous round's noodle-and-duck dish instead of the new chilled acorn-jelly salad she expected; Dogeon frowns and points at a note on the counter. Feeling: oops, wrong menu. |
| `542c9c4bcc9498a0.webp` | 5번 | Dogeon holds up a ridiculously long paper strip that unrolls off the counter onto the floor, next to a small chalkboard that only fits a short strip; Yunha covers her mouth, embarrassed and laughing. Feeling: too long, does not fit. |
| `fcf912e73fd5fe1a.webp` | 6번 | At the judges table a judge politely stifles a yawn holding a long dense menu card; at the station Yunha snips a card shorter with scissors, focused, Dogeon raising two fingers. Feeling: shorter is better. |
| `42a4e820b3a24dad.webp` | 8번 | Three small judge comment slips have just arrived on the counter; Yunha sorts them thoughtfully, while Dogeon taps an empty small chalkboard where one short line will go. Feeling: picking what matters. |
| `1c9b119929d9275c.webp` | 10번 | Yunha leans back with a pencil, a small light of realization on her face, as she adds one more line at the bottom of a note card; Dogeon smiles, arms crossed, approving. Feeling: one small line, a big difference. |
| `f63632c78596a02b.webp` | 11번 | A very long paper printout spills off the counter in loops while the scoreboard behind shows a mismatched colored block; Yunha laughs in exasperation holding the long paper, Dogeon rubs his forehead with a wry smile. Feeling: better reasoning, still the wrong reading. |
| `b50827b1975a9b63.webp` | 13번 | Yunha pauses with a pen at her lips over a blank index card, deep in thought; Dogeon leans over and points toward the scoreboard behind, giving a hint. Feeling: what exactly should the first word be? |
| `978019befa57277a.webp` | 14번 | A row of five identical green flags stands on the counter, all the same; Yunha realizes the mistake with a facepalm, Dogeon raises an eyebrow with a small laugh. Feeling: oh no, every example had the same answer. |
| `aab8f6c500b04d31.webp` | 16번 | Yunha counts colored marble counters from a tray into two bowls, one bigger pile and one smaller, with a calm focused expression; Dogeon watches with a coffee cup. Feeling: careful counting. |
| `402b4292ad1b3647.webp` | 17번 | Late in the round Yunha types quickly and confidently on the laptop while a scoreboard behind them lights up with neat colored bars; Dogeon stands with arms crossed, nodding proudly. Feeling: the code finally works. |

## 인물 설정(마지막 방 — 「검증과 구조화 출력」, PRAC-34)

| 인물 | 외형 |
|---|---|
| 서린 | 25살쯤, 짧게 묶은 진갈색 포니테일, 겨자색 후드티, 태블릿 담당 |
| 마루 | 38살쯤, 키 큼, 동그란 안경, 흰 셔츠 위 남색 니트 조끼, 작은 수첩 |

배경: 어두운 두뇌 서바이벌 게임 스튜디오(방 여러 개, 무거운 문, 둥근 탁자, 색 불빛 칸이 있는 점수판 기계). AI 조수는 빛나는 태블릿 화면(도형만), 규칙 위원은 멀리 보이는 회색 정장 차림.

- 프롬프트: 위 공통 프롬프트와 같은 틀에 인물·배경만 바꾸고, 장면은 문제의 `alt`(한글) 그대로 넣었다. 대표 그림은 첫 문제(`a1`) 장면으로 먼저 만들고 나머지 46장에 참고 그림으로 붙였다.
- 장면 목록은 `scripts/practice-course/verify-output.[abc].mjs`의 `img('키', '장면')`, 키 → 파일 이름은 `verify-output.img.json`.

## 인물 설정(바람섬 화물 접수소, 「문서를 데이터로」, PRAC-46)

| 인물 | 외형 |
|---|---|
| 해인 | 27살쯤, 옆으로 땋은 긴 진갈색 머리, 크림색 니트 위 세이지색 방수 조끼, 노트북 담당 |
| 구 소장 | 58살쯤, 다부진 체격, 짧은 회색 수염, 남색 비니, 모카색 두꺼운 카디건, 주머니에 도장 |

배경: 바람 부는 섬 선착장의 작은 나무 접수소(상자, 저울, 종이 쟁반, 바다가 보이는 창). 장면은 문제의 `scene`(alt)을 그대로 쓴다. 동시에 여러 장을 돌리면 429가 나므로 한 장씩 만든다.

## 인물 설정(PRAC-47, 일곱 과목)

| 과목 | 배경 | 인물 1 | 인물 2 |
|---|---|---|---|
| 문서 대조와 판정 | 산꼭대기 천문대 장비실 | 세훈: 26살쯤, 부스스한 짧은 검은 머리, 남색 후드 집업, 목에 헤드램프 | 하 박사: 55살쯤, 은빛 단발, 둥근 안경, 올리브색 누빔 조끼 |
| 추출 오류 진단 | 온천 마을 수질 관리소 | 지오: 28살쯤, 짧은 곱슬 갈색 머리, 하늘색 작업복, 노란 장화 | 민 반장: 60살쯤, 흰 콧수염, 밀짚모자, 카키색 조끼에 시험관 |
| 테스트 데이터셋 만들기 | 골목 장난감 병원 | 소이: 25살쯤, 양쪽으로 낮게 묶은 짙은 갈색 머리, 산호색 멜빵바지 | 배 선생: 62살쯤, 이마에 올린 확대경, 연두색 가운 |
| 에이전트 기초 | 절벽 위 호텔의 한밤 프런트 | 유진: 27살쯤, 짧은 밤색 머리, 와인색 조끼와 나비넥타이 | 최 지배인: 52살쯤, 올림머리, 남색 정장, 금색 열쇠 브로치 |
| 에이전트의 도구와 기억 | 유리 온실 식물 상담소 | 나래: 26살쯤, 물결진 붉은 갈색 머리, 연두색 앞치마 | 곽 원장: 64살쯤, 긴 흰 눈썹, 베이지색 사파리 모자와 조끼, 돋보기 |
| 에이전트 안전장치 | 설산 구조대 상황실 | 태오: 29살쯤, 짧은 검은 머리, 주황색 구조 재킷, 무전기 | 엄 대장: 50살쯤, 짧은 회갈색 머리, 짙은 녹색 방한복, 호루라기 |
| 에이전트 점검과 운영 | 로봇 축구단 정비실 | 하율: 24살쯤, 높게 묶은 검은 머리, 보라색 점프수트, 렌치 | 노 감독: 57살쯤, 회색 스포츠머리, 초록 트레이닝복, 초시계 |

과목의 첫 문제 장면을 대표 그림으로 먼저 만들고, 나머지는 그 그림을 참고로 붙여 한 장씩 만든다.

## 넣는 법

1. `scripts/practice-course/<과목>.mjs`의 문제에 `image: { file: '<이름>.webp', alt: '<장면 설명 한두 문장>' }`.
2. `node scripts/build-practice-course.mjs` — 파일이 없거나 alt가 짧으면 빌드가 멈춘다. `sections.image`로 나간다.
3. 화면은 「이야기」 구역 맨 위에 그림을 띄운다(`components/practice/ProblemSections.tsx`).
4. 만든 그림을 한 장 확인판으로 모아 인물 외형·글자 없음·잘림을 눈으로 확인한 뒤 넣는다.

## 그림 성격의 디자인은 Codex로 (2026-12-15)

사용자 「디자인 같은 건 코덱스 이용해서 이쁘게 만들어」, 「발자국도 코덱스로 만들어」. 배움 오솔길에서 **삽화·발자국·이정표·깃발·장식·빈 상태 그림·아이콘류처럼 그림 성격인 것은 코드로 도형을 그리지 않고** 이 PC의 Codex 이미지 생성으로 만든다. 레이아웃·글자·진도 계산·배치는 코드로 둔다.

### 오솔길 진도 띠 그림 (PRAC-21b)

`public/ui/trail/` — 로그인 없이도 보이는 꾸밈 그림이라 공개 폴더에 둔다(정답·이야기 없음). `public/practice`는 테스트가 막는 자리(문제 그림은 로그인 회원 전용 경로)라 쓰지 않는다.

| 파일 | 쓰는 곳 | 크기 |
|---|---|---|
| `foot.webp` | 발자국 도장(왼발, 발가락이 위). 코드에서 길 접선 + 90도로 돌리고 오른발은 좌우 뒤집기. 아직 안 밟은 칸은 같은 그림을 투명도 0.16으로 | 51×96, 2.7KB |
| `sign.webp` | 단원 경계 팻말 | 4.8KB |
| `here.webp` | 「지금 여기」 표식 | 2.9KB |
| `flag.webp` · `flagdone.webp` | 도착 깃발(기본 · 다 걸음) | 4.4KB · 5.8KB |
| `deco1~5.webp` | 길가 풀·돌·꽃·덤불 | 2.4~4.3KB |
| `meadow.webp` | 띠 바탕 풀밭 | 31KB |
| `dirt.webp` | 흙길 무늬(SVG pattern으로 길 선에 입힘) | 2.8KB |

만드는 법:

1. 그림마다 폴더를 만들고 `prompt.txt`를 넣어 여러 개를 한꺼번에 돌린다: `codex exec --skip-git-repo-check --sandbox workspace-write - < prompt.txt`(한 장 1~2분).
2. 공통 문장: 위 삽화와 같은 화풍(따뜻한 손그림 과슈, 모카 브라운 `#855e4c`·`#a47864`, 크림 `#faf7f3`, 세이지 `#8ba475`), 글자·숫자·로고 금지.
3. 배경을 지울 그림은 **배경을 단색 마젠타 `#FF00FF`로**(그림 안에는 마젠타·분홍 금지). 흰 배경은 크림색 깃발이 같이 지워진다.
4. 발자국은 「LEFT bare foot, seen from directly above, toes pointing straight UP」로 한 장만 만들고 오른발은 코드에서 뒤집는다.
5. 장식은 한 장에 5개를 가로 한 줄, 넓은 간격으로 만들게 한 뒤 투명 열로 잘라 나눈다.
6. 후처리 `python scripts/practice-trail-keyout.py <작업 폴더>`: 마젠타 거리로 알파를 만들고 가장자리 마젠타 번짐을 덜어낸 뒤, 그림 테두리에 맞춰 자르고 긴 변 72~140px로 줄인다. 확인판(`sheet.png`, 체크 무늬 바탕)으로 잘림·번짐을 눈으로 본 뒤 webp(품질 85, 바탕은 72)로 저장.
7. 마을의 발자국(보상) 표시는 지금 글자뿐이라 바꾸지 않았다. 같은 `foot.webp`를 아이콘으로 쓸 수는 있다(사용자 결정 후).

프롬프트 원문(발자국):

```
Square 1:1. A single cute stylized footprint stamp of a LEFT human bare foot seen from directly above, as if pressed into soft earth: one rounded sole shape with a smaller heel and five small round toe dots, toes pointing straight UP toward the top of the image, heel at the bottom. Dark mocha-brown with soft gouache texture and slightly irregular hand-stamped edges. Centered, taking about 70 percent of the height, nothing else in the image.
The background must be ONE perfectly flat, solid pure magenta color (#FF00FF) filling the whole canvas, with no gradient, no shadow on the background, no texture and no border, so it can be removed later. Do not use any magenta or pink inside the object itself.
```
