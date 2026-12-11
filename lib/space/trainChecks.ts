// 훈련장 코드 검사 안내(GAME-156, 2026-12-11 사용자 「작성한 코드에 sep이 포함되어있는지 안되어있는지 이런식으로 체크해서 그에 맞는 안내문구가 나오도록」 → 「오답 처리」).
// 문제마다 DB에 [[문법 표시, 개수], …]가 있고(yuco-store/server/scripts/train/features.py가 풀이에서 뽑음),
// 브라우저 파이썬(public/py-worker.js)이 학생 코드에서 같은 표시를 센다. 모자라면 출력이 맞아도 오답이다.

export type TrainCheck = [string, number];

const STMT: Record<string, string> = {
  for: "for 반복문", while: "while 반복문", if: "if 조건문", def: "def로 함수 만들기", class: "class로 클래스 만들기",
  try: "try/except 예외 처리", with: "with 문", lambda: "lambda", listcomp: "리스트 내포 [… for … in …]",
  dictcomp: "딕셔너리 내포 {…: … for … in …}", setcomp: "집합 내포", fstring: "f-string f\"…{변수}…\"", return: "return",
  aug: "+= 같은 복합 대입", break: "break", continue: "continue", ifexp: "조건 표현식 (값 if 조건 else 값)", raise: "raise", import: "import",
};
const OPS: Record<string, string> = { "//": "몫 연산 //", "%": "나머지 연산 %", "**": "거듭제곱 **", "+": "+ 연산", "-": "- 연산", "*": "* 연산", "/": "나누기 /" };
const KW: Record<string, string> = { sep: "sep=로 값 사이에 넣을 글자", end: "end=로 줄 끝에 넣을 글자" };

/** 검사 하나를 사람이 읽는 말로 — 「sep=로 값 사이에 넣을 글자」 */
export function checkLabel([key]: TrainCheck): string {
  const kind = key.slice(0, 1), v = key.slice(2);
  if (kind === "k") return KW[v] ?? `${v}=`;
  if (kind === "c") return `${v}()`;
  if (kind === "m") return `.${v}()`;
  if (kind === "o") return OPS[v] ?? v;
  if (kind === "s") return STMT[v] ?? v;
  if (kind === "e") return v === "n" ? "문자열 안의 줄바꿈 \\n" : "문자열 안의 탭 \\t";
  return key;
}

/** 못 지킨 검사들을 안내 문장으로. sameOutput이면 출력은 맞았다고 먼저 말한다 */
export function checkNote(failed: TrainCheck[], sameOutput: boolean): string {
  const list = failed.slice(0, 3).map(checkLabel).join(", ");
  const head = sameOutput ? "출력은 맞았어요! 그런데 이 문제는 결과만 맞히는 게 아니라 배운 문법을 연습하는 문제예요." : "출력도 다시 확인하고,";
  return `${head} ${list}을(를) 써서 풀어 보세요.`;
}

/** 서버 채점(DB train_out)과 같게 다듬는다: \r 빼고, 줄 끝 공백·탭 빼고, 끝 줄바꿈 빼고 */
const norm = (t: string) => t.replace(/\r/g, "").replace(/[ \t]+(\n|$)/g, "$1").replace(/\n+$/, "");
export const sameOut = (a: string, b: string) => norm(a) === norm(b);
