// 움직이는 교안(웹교안) 화면 다듬기 — 교안 원본은 그대로 두고, 같은 사이트 iframe에 앱이 스타일·표시를 덧입힌다.
// 모든 교안이 같은 생성기(guides.py · gen.css)로 만들어져 클래스 이름이 같으므로 여기 한 곳에서 모든 교안에 적용된다.
//
// CLS-87 · 2026-12-16 학생 QA 「웹교안에서 상호작용이 되는 버튼이랑 안되는 요소랑 별 차이가 없어서 뭐가 눌리는건지 구분이 안간대」
//   → 눌리는 요소(퀴즈 보기 · 가이드 완료 버튼)에만 테두리·그림자가 있는 버튼 모양, 올리면 떠오름, 누르면 눌림.
//     퀴즈 보기 앞에는 빈 동그라미(고르면 채운 동그라미), 가이드 완료 버튼에는 빈 체크 상자(누르면 체크).
//     퀴즈 장 구석의 「답을 눌러 고르세요」 꼬리표도 눌리는 모양으로. 학생이 지금 답할 수 없으면 흐리게 + 꼬리표를 잠김 글로.
// CLS-88 · 2026-12-16 학생 QA 「가이드 같은 경우 섹션 밑에 하위섹션, 또 하위섹션 식으로 번호가 여러개 들어가는데 들여쓰기가 없어서 depth구분이 힘들거같다」
//   → Step(h3) > 하위 제목(①② 굵은 줄 · h4) > 본문. 하위 제목 아래 본문을 들여 쓰고 왼쪽에 옅은 세로선, 번호 목록 안 목록도 세로선.

export const DECOR_STYLE_ID = "cf-decor";

/** 교안 화면에 덧입히는 스타일. 교안 좌표(1920폭 기준 px)라 교안과 같이 커지고 작아진다 */
export const DECOR_CSS = `
/* ── 눌리는 요소: 퀴즈 보기 ── */
.cflive .opts:not(.gdone) .opt{padding-left:66px}
.cflive .opts:not(.gdone) .opt::after{content:"";position:absolute;left:24px;top:50%;width:26px;height:26px;margin-top:-13px;border-radius:50%;border:3px solid #c9c6ef;background:#fff;box-sizing:border-box;transition:all .2s}
.pickable .opts:not(.gdone) .opt{border-color:#b9b4f5;box-shadow:0 3px 0 #dcd9fb,0 8px 18px #5b52ff14;cursor:pointer}
.pickable .opts:not(.gdone) .opt::after{border-color:var(--violet)}
.pickable .opts .opt:hover{transform:translateY(-3px);border-color:var(--violet);box-shadow:0 6px 0 #dcd9fb,0 12px 24px #5b52ff22}
.pickable .opts .opt:active{transform:translateY(1px);box-shadow:0 1px 0 #dcd9fb}
.cflive .opts:not(.gdone) .opt.mine::after{border-color:var(--violet);background:radial-gradient(circle,var(--violet) 0 42%,#fff 47%)}
/* ── 눌리는 요소: 가이드 완료 버튼(⭕ ❌ 글자 대신 체크 상자) ── */
.cflive .gdone .gd-e{display:none}
.cflive .gdone .opt.gd-ok b::before{content:"";display:inline-block;vertical-align:-3px;width:20px;height:20px;margin-right:10px;border:3px solid currentColor;border-radius:6px;background:#fff;box-sizing:border-box}
.cflive .gdone .opt.gd-ok.mine b::before{content:"\\2713";color:var(--violet);font-size:16px;line-height:14px;text-align:center;border-color:#fff}
.cflive .gdone .opt.gd-ok.mine::before{content:none}
.cflive .gdone .opt.gd-stuck{border-style:dashed}
.cflive .gdone .opt.gd-stuck b::before{content:"!";display:inline-grid;place-items:center;width:20px;height:20px;margin-right:10px;border-radius:50%;background:var(--coral,#ff6b5a);color:#fff;font-size:15px;vertical-align:-3px}
.pickable .gdone .opt{box-shadow:0 3px 0 #dcd9fb,0 8px 18px #5b52ff14;cursor:pointer}
/* 완료 버튼 안내 글(교안 원문은 ⭕ ❌ 글자를 가리킨다)을 체크 상자 말로 */
html.docmode .gnav a.n1:has(.nc):not(:has(.nh))::after{content:"❌0";order:3;flex:none;font-size:.8em;font-weight:900;color:#ffd2d2;background:#e0555544;border-radius:999px;padding:.05em .6em}
.cflive .gdone .gd-h{font-size:0}
.cflive .gdone .gd-h::before{content:"다 했으면 「끝났어요」, 하다가 막히면 「막혔어요」를 눌러요 — 강사님 화면에 내가 어디까지 했는지 보여요. 잘못 눌렀으면 한 번 더 눌러 해제해요";font-size:15px}
/* ── 「눌러서 참여」 꼬리표: 교안 퀴즈 장 오른쪽 위 꼬리표(qtag)를 눌리는 모양으로, 답할 수 없을 때는 잠김 글로 ── */
.pickable .qtag{box-shadow:0 3px 0 #3d35c9}
/* ── 학생이 지금 답할 수 없을 때: 같은 모양을 흐리게 + 잠김 글 ── */
html.cf-student .cflive:not(.pickable) .opts .opt{opacity:.55;cursor:not-allowed;box-shadow:none}
html.cf-student .cflive:not(.pickable) .opts .opt:hover{transform:none}
html.cf-student .cflive:not(.pickable) .qtag{font-size:0;background:#ecebf3;box-shadow:none}
html.cf-student .cflive:not(.pickable) .qtag::before{content:"잠김, 실시간 수업에서 강사님이 이 장을 띄웠을 때 답해요";font-size:16px;color:var(--soft)}
html.cf-student .cflive:not(.pickable) .gdone .gd-h::before{content:"잠김, 실시간 수업에서 강사님이 이 장을 띄웠을 때 눌러요";font-weight:800}
/* 정답 공개된 보기는 흐리게 하지 않는다(복습 때도 정답을 본다) */
html.cf-student .cflive.revealed:not(.pickable) .opts .opt{opacity:1}
/* ── 가이드 단계(들여쓰기) ── */
.gpage .cf-sub{position:relative;margin:32px 0 10px;padding-left:16px;font-size:22px}
.gpage .cf-sub::before{content:"";position:absolute;left:0;top:4px;bottom:4px;width:5px;border-radius:3px;background:var(--violet)}
.gpage .cf-in{margin-left:30px;padding-left:22px;border-left:4px solid #d9d5f5}
.gpage .cf-in ol ul,.gpage .cf-in ul ul,.gpage .cf-in ol ol{border-left:2px solid #eeedf8;padding-left:12px;margin-left:10px}
@media (max-width:900px){.gpage .cf-in{margin-left:12px;padding-left:12px}}
`;

/** 가이드 본문에 단계 표시를 붙인다. Step(h3) 아래에서 ①②로 시작하는 굵은 한 줄과 h4를 하위 제목으로 보고,
 *  그 아래(다음 하위 제목·Step·완료 버튼 전까지)를 들여 쓴다. 이미 붙였으면 건너뛴다 */
export function markGuideDepth(doc: Document) {
  doc.querySelectorAll<HTMLElement>(".gpage").forEach((page) => {
    if (page.dataset.cfDepth) return;
    page.dataset.cfDepth = "1";
    let inSub = false;
    for (const el of Array.from(page.children) as HTMLElement[]) {
      const tag = el.tagName;
      const sub = tag === "H4" || (tag === "P" && el.children.length === 1 && el.firstElementChild?.tagName === "STRONG"
        && el.textContent?.trim() === el.firstElementChild.textContent?.trim() && /^[①-⑳]/.test(el.textContent.trim()));
      if (sub) { el.classList.add("cf-sub"); inSub = true; continue; }
      if (tag === "H3" || el.classList.contains("gstep") || el.classList.contains("gok") || el.classList.contains("gend") || el.classList.contains("gdone")) { inSub = false; continue; }
      if (inSub) el.classList.add("cf-in");
    }
  });
}

/** 교안 창에 한 번만 스타일을 넣고 표시를 붙인다. student면 답할 수 없을 때 잠김 모양을 쓴다 */
export function decorateDeck(doc: Document, student: boolean) {
  doc.documentElement.classList.toggle("cf-student", student);
  if (!doc.getElementById(DECOR_STYLE_ID)) {
    const st = doc.createElement("style");
    st.id = DECOR_STYLE_ID;
    st.textContent = DECOR_CSS;
    doc.head.appendChild(st);
  }
  markGuideDepth(doc);
}
