// 교안 화면 클릭으로는 장을 넘기지 않는다(CLS-83). 넘김 요청(cf-key)이 클릭에서 왔는지 가린다

/** 교안 안을 누른 직후(같은 클릭이 보낸 넘김 요청)인가. 요청은 클릭 처리 중에 보내져 바로 다음에 도착한다 */
export function clickedJustNow(lastClickAt: number, now = performance.now()) {
  return now - lastClickAt < 400;
}
