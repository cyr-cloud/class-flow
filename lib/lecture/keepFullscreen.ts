// CLS-124: 대본 창을 띄우는 순간 브라우저가 전체화면을 풀 수 있다. 그때는 발표를 닫지 않고 전체화면으로 되돌린다.
let until = 0;
export function expectFullscreenDrop(ms = 2000) { until = Date.now() + ms; }
/** 대본 창 때문에 풀린 것인가. 한 번 쓰면 지운다(그 뒤의 ESC는 평소처럼 닫는다) */
export function takeFullscreenDrop() { const hit = Date.now() < until; until = 0; return hit; }
