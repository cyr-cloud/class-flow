// 문제 풀이 탭(PRAC-01) 채점 규칙. scripts/build-practice.mjs의 normalize와 같은 기준이다.

/** 출력 비교: 줄바꿈 통일 · 줄 끝 공백과 마지막 빈 줄은 보지 않는다 */
export function normalizeOutput(s: string): string {
  return s.replace(/\r\n?/g, '\n').split('\n').map((l) => l.replace(/\s+$/, '')).join('\n').replace(/\n+$/, '');
}

/** 빈칸 답: 앞뒤 공백만 무시하고 글자 그대로 비교한다. 틀린 빈칸 번호(1부터)를 돌려준다 */
export function wrongBlanks(answer: readonly string[], blanks: readonly string[]): number[] {
  return blanks.flatMap((b, i) => ((answer[i] ?? '').trim() === b.trim() ? [] : [i + 1]));
}

export const outputMatches = (output: string, expected: string) => normalizeOutput(output) === normalizeOutput(expected);
