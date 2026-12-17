// 「검증과 구조화 출력」 공통 조각: 단원 이름, 푸는 방법 문구, 삽화 이름표.

export const U0 = '⓪ 왜 검증하나';
export const U1 = '① 여러 번 묻고 다수결';
export const U2 = '② 되짚고 고쳐 쓰기';
export const U3 = '③ 정확도 보고서';
export const U4 = '④ 칸에 맞춰 받기';
export const U5 = '⑤ 읽고 검사하고 다시 받기';
export const U6 = '⑥ 단계 잇기와 비용';
export const U7 = '⑦ 코드로 해 보기';

export const PICK1 = '**푸는 방법** — 보기 중 **하나**를 눌러 고른 뒤 「채점하기」를 누르세요. 틀리면 왜 아닌지 알려 드려요.';
export const FILL1 = (what) => `**푸는 방법** — 빈칸 **①** 하나만 채우고 「채점하기」를 누르세요. ①에는 ${what}`;
export const STEPS = `**단계별로 할 일**
1. **빈칸 채우기** — 코드 안의 번호 칸을 채워요. 칸 **바로 위 주석**에 무엇을 넣을지 적혀 있어요.
2. **한 줄 쓰기** — 「▶ 여기에 한 줄」이라고 적힌 자리에 코드 한 줄을 직접 써요. 나머지 코드는 그대로 있어요.
3. **전부 쓰기** — 「▶ 할 일」 주석을 보고 빈 곳의 코드를 직접 써요. 출력이 「출력 예시」와 같으면 통과예요.`;
export const F = '```';

// 문제마다 삽화 1장(docs/practice-illustrations.md). content/practice/img/<sha256 앞 16자리>.webp — scripts/practice-course/verify-output.img.json
import { readFileSync, existsSync } from 'node:fs';
const IMG_JSON = new URL('./verify-output.img.json', import.meta.url);
const IMG = existsSync(IMG_JSON) ? JSON.parse(readFileSync(IMG_JSON, 'utf8')) : {};
export const img = (k, alt) => ({ file: IMG[k] ?? `missing-${k}.webp`, alt });
