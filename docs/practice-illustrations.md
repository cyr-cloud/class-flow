# 빈칸 놀이터 이야기 삽화 만드는 법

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

## 넣는 법

1. `scripts/practice-course/<과목>.mjs`의 문제에 `image: { file: '<이름>.webp', alt: '<장면 설명 한두 문장>' }`.
2. `node scripts/build-practice-course.mjs` — 파일이 없거나 alt가 짧으면 빌드가 멈춘다. `sections.image`로 나간다.
3. 화면은 「이야기」 구역 맨 위에 그림을 띄운다(`components/practice/ProblemSections.tsx`).
4. 만든 그림을 한 장 확인판으로 모아 인물 외형·글자 없음·잘림을 눈으로 확인한 뒤 넣는다.
