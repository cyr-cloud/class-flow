// 아직 서버 응답을 못 받은 슬라이드 이동을 기억한다 (2026-11-29).
//
// 화면의 currentSlide는 응답이 와야 바뀐다. 그 전에 「다음」을 또 누르면
// 옛 장수에 1을 더해 같은 장을 또 보내게 된다. 그래서 다음 이동은 "마지막으로 가려던 장"에서 계산한다.
export function createPendingSlide() {
  let target: number | null = null;
  let waiting = 0;
  return {
    /** 이동 명령을 보낼 때. 돌려준 함수를 응답(성공·실패) 뒤에 한 번 부른다. */
    start(slide: number): () => void {
      target = slide;
      waiting++;
      let done = false;
      return () => {
        if (done) return;
        done = true;
        // 모두 끝나면 서버 상태를 다시 믿는다 — 실패했으면 실제 장수로 돌아간다.
        if (--waiting === 0) target = null;
      };
    },
    from(current: number): number {
      return target ?? current;
    },
  };
}
