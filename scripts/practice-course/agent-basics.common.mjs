// 「에이전트 기초」 공통 조각(PRAC-46): 단원 이름과 문제 틀.
// 이야기: 바닷가 절벽 위 오래된 작은 호텔 「파도끝 호텔」의 한밤 프런트. AI 도우미 「등불」을 만든다(새로 만든 이야기, 실제 호텔·인물 없음).
//   유진 — 27살쯤 남자, 신입 야간 직원. 단정한 짧은 밤색 머리, 와인색 조끼와 나비넥타이.
//   최 지배인 — 52살쯤 여자, 꼼꼼한 총지배인. 위로 말아 올린 검은 머리, 남색 정장과 금색 열쇠 브로치.
import { kit } from './kit.mjs';

export const U0 = '⓪ AI에게 그냥 물어보면';
export const U1 = '① 워크플로우와 에이전트';
export const U2 = '② 다섯 가지 패턴';
export const U3 = '③ LangGraph: 상태, 노드, 엣지';
export const U4 = '④ 도구와 Tool Calling';
export const U5 = '⑤ ReAct로 다시 찾기';
export const U6 = '⑥ 실행 기록과 고르는 근거';
export const U7 = '⑦ 코드로 해 보기';

export const { pick, fill, order, pair, group, ox, spot, steps } = kit('ab', 'agent-basics');
