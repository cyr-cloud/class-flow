// 「RAG 기초」 공통 조각: 단원 이름, 푸는 방법 문구, 삽화 이름표.
// 이야기: 지하 기록실의 장기 미제 사건 기록(새로 각색, 실제 방송·인물 없음).
//   은재 — 29살쯤, 새로 온 기록 분석관. 턱선 단발, 올리브색 트렌치코트, 노트북 담당.
//   백 반장 — 54살쯤, 현장을 떠나 기록실을 지키는 선배. 희끗한 짧은 머리, 회색 카디건, 줄 달린 돋보기안경, 늘 머그잔.
//   기록실 AI — 낡은 단말기 화면으로만 등장.

export const U0 = '⓪ 왜 RAG인가';
export const U1 = '① 뜻을 숫자로 바꾸기';
export const U2 = '② 조각내고 찾기';
export const U3 = '③ 더 잘 찾기';
export const U4 = '④ 찾은 근거로 답하기';
export const U5 = '⑤ 기록이 엇갈릴 때';
export const U6 = '⑥ 기록에 없는 질문';
export const U7 = '⑦ 코드로 해 보기';

export const PICK1 = '**푸는 방법** — 보기 중 **하나**를 눌러 고른 뒤 「채점하기」를 누르세요. 틀리면 왜 아닌지 알려 드려요.';
export const FILL1 = (what) => `**푸는 방법** — 빈칸 **①** 하나만 채우고 「채점하기」를 누르세요. ①에는 ${what}`;
export const STEPS = `**단계별로 할 일**
1. **빈칸 채우기** — 코드 안의 번호 칸을 채워요. 칸 **바로 위 주석**에 무엇을 넣을지 적혀 있어요.
2. **한 줄 쓰기** — 「▶ 여기에 한 줄」이라고 적힌 자리에 코드 한 줄을 직접 써요. 나머지 코드는 그대로 있어요.
3. **전부 쓰기** — 「▶ 할 일」 주석을 보고 빈 곳의 코드를 직접 써요. 출력이 「출력 예시」와 같으면 통과예요.`;
export const F = '```';

// 문제마다 삽화 1장(docs/practice-illustrations.md). content/practice/img/<sha256 앞 16자리>.webp — scripts/practice-course/rag-basics.img.json
import { readFileSync, existsSync } from 'node:fs';
const IMG_JSON = new URL('./rag-basics.img.json', import.meta.url);
const IMG = existsSync(IMG_JSON) ? JSON.parse(readFileSync(IMG_JSON, 'utf8')) : {};
export const img = (k, alt) => ({ file: IMG[k] ?? `missing-${k}.webp`, alt });
