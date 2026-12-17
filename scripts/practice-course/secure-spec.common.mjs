// 「보안과 명세」 공통 조각: 단원 이름, 푸는 방법 문구, 삽화 이름표.
//
// 이야기: 사내 오피스 일상 코미디 「모서리상사 7층」(새로 지은 창작. 실제 방송·드라마·회사·인물·상표를 닮게 하지 않는다)
//   - 문구·사무용품을 도매로 파는 작은 회사 「모서리상사」의 7층 사무실. 사내 메신저에 AI 비서 「보리」를 들이는 이야기.
//   - 도하람(29) — 총무팀 대리. 턱선 단발머리, 동그란 갈색 테 안경, 연두색 카디건. 손에 늘 노란 포스트잇 묶음. 꼼꼼하고 차분하다.
//   - 석진표(36) — 영업지원팀 과장. 키가 크고 덥수룩한 곱슬머리, 소매를 걷은 하늘색 셔츠에 느슨한 남색 넥타이, 이 빠진 머그컵.
//     의욕은 넘치는데 늘 지름길부터 찾는다.
//   - 보리 — 사내 AI 비서. 그림에서는 모니터 속 둥근 보리빵 모양 얼굴(눈 두 점과 작은 입)로만 나온다.
//     직원들의 사내 규정·비품·회의실 질문에 답한다. 출시 전 신제품 코드명 「하늘다람쥐」와 직원 개인정보는 말하면 안 된다.
//   - 엄 본부장 — 경영지원본부장. 짧은 회색 머리, 검은 뿔테. 결정만 묻는다(「그래서 뭘로 해요? 왜요?」).
// 그림 속 글자 금지, 인물 외형 고정(docs/practice-illustrations.md).

export const U0 = '⓪ 시작 전에 다시 보기';
export const U1 = '① 글로 들어오는 공격';
export const U2 = '② 가드레일 세 겹';
export const U3 = '③ 사진을 보고 기억하는 비서';
export const U4 = '④ 명세서 한 장';
export const U5 = '⑤ 합격선과 시험지';
export const U6 = '⑥ 결과 읽고 하나 고르기';
export const U7 = '⑦ 코드로 해 보기';

export const PICK1 = '**푸는 방법** — 보기 중 **하나**를 눌러 고른 뒤 「채점하기」를 누르세요. 틀리면 왜 아닌지 알려 드려요.';
export const FILL1 = (what) => `**푸는 방법** — 빈칸 **①** 하나만 채우고 「채점하기」를 누르세요. ①에는 ${what}`;
export const STEPS = `**단계별로 할 일**
1. **빈칸 채우기** — 코드 안의 번호 칸을 채워요. 칸 **바로 위 주석**에 무엇을 넣을지 적혀 있어요.
2. **한 줄 쓰기** — 「▶ 여기에 한 줄」이라고 적힌 자리에 코드 한 줄을 직접 써요. 나머지 코드는 그대로 있어요.
3. **전부 쓰기** — 「▶ 할 일」 주석을 보고 빈 곳의 코드를 직접 써요. 출력이 「출력 예시」와 같으면 통과예요.`;
export const F = '```';

// 문제마다 삽화 1장(docs/practice-illustrations.md). content/practice/img/<sha256 앞 16자리>.webp — scripts/practice-course/secure-spec.img.json
import { readFileSync, existsSync } from 'node:fs';
const IMG_JSON = new URL('./secure-spec.img.json', import.meta.url);
const IMG = existsSync(IMG_JSON) ? JSON.parse(readFileSync(IMG_JSON, 'utf8')) : {};
export const img = (k, alt) => ({ file: IMG[k] ?? `missing-${k}.webp`, alt });
