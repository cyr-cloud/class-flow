"""강사용 웹교안 시작 템플릿 만들기 — 새싹 웹교안(sesac2-w3d2)의 공통 스타일 · 엔진 · 아래 막대를 그대로 쓴다.
python make_template.py → template/index.html"""
from pathlib import Path
import re, json, html
ROOT = Path(__file__).resolve().parents[2]
ref = (ROOT / 'content/lectures/sesac2-w3d2/index.html').read_text(encoding='utf-8').split('\n')
s0 = next(i for i, l in enumerate(ref) if l.strip() == '<style>')
s1 = next(i for i, l in enumerate(ref) if l.strip() == '</style>')
base_css = '\n'.join(l for l in ref[s0 + 1:s1] if not re.match(r'\s*#s\d', l))
e0 = next(i for i, l in enumerate(ref) if l.strip() == '<script>')
e1 = next(i for i in range(e0, len(ref)) if ref[i].strip() == '</script>')
engine = '\n'.join(ref[e0:e1 + 1]).replace("if(s.id==='s3')countUp(s); if(s.id==='s1')setTimeout(spinLetter,1500);", '')
# 강사가 올린 교안은 격리 문서(출처 "null")로 열린다 — 메시지 주소를 맞춘다(lib/lecture/teacherDeckUpload.ts patchEngine과 같은 고침)
engine = engine.replace(',location.origin)', ",(location.origin==='null'?'*':location.origin))").replace('e.origin!==location.origin', "(location.origin!=='null'&&e.origin!==location.origin)")
b0 = next(i for i, l in enumerate(ref) if l.startswith('<div class="notes" id="notes">'))
bar = '\n'.join(ref[b0:b0 + 6])

SEC = '§1 · 섹션 제목'
def head(t):
    return (f'<div class="head"><div class="sec a k-fade" style="--d:0">{SEC}</div>'
            f'<h2 class="a k-left" style="--d:100">{t}</h2><div class="rule a k-line" style="--d:200"></div></div>')

slides = f'''<!-- ===== 장 1: 표지 ===== -->
<section class="s" id="s1" data-title="표지 · 강의 제목" data-steps="0">
  <div class="kit-cover"><div class="a k-fade" style="--d:0">과정 이름</div><h1 class="a k-left" style="--d:150">강의 제목</h1><p class="a k-fade" style="--d:300">강사 이름</p></div>
  <div class="pageno">1</div>
  <template class="notes">표지에서 할 말(대본)을 여기에 씁니다.</template>
</section>

<!-- ===== 장 2: 개념 장 (클릭하면 하나씩: data-steps="2", .st + data-step) ===== -->
<section class="s" id="s2" data-title="개념 장 제목" data-steps="2">
  {head("개념 장 제목")}
  <div class="kit-body">
    <p class="kit-key a k-fade" style="--d:300">이 장의 핵심 문장 한 줄</p>
    <ul class="kit-list">
      <li class="st" data-step="1">첫 번째로 클릭하면 나오는 줄</li>
      <li class="st" data-step="2">두 번째로 클릭하면 나오는 줄</li>
    </ul>
    <img class="kit-pic a k-zoom" style="--d:400" src="assets/example.svg" alt="그림 설명">
  </div>
  <div class="pageno">2</div>
  <template class="notes">이 장의 강의 대본. 학생 참여(질문 · 손들기)는 화면에 넣지 않고 여기 대본에만 씁니다.

[학생 참여] 대본에서 말로 묻는 질문을 이렇게 적어 둡니다.</template>
</section>

<!-- ===== 장 3: 실습 장 ===== -->
<section class="s" id="s3" data-title="실습 1: 실습 이름" data-steps="0">
  {head("실습 1: 실습 이름")}
  <div class="kit-body"><p class="kit-key">결과물: 무엇을 만드는지 한 줄</p><p>실습 가이드는 다음 장에 있어요.</p></div>
  <div class="pageno">3</div>
  <template class="notes">실습 안내 대본.</template>
</section>

<!-- ===== 장 3g: 실습 가이드 장 (id는 실습 장 id + g, class="s guide") ===== -->
<section class="s guide" id="s3g" data-title="실습 1 가이드 · 실습 이름" data-steps="0">
  {head("실습 1 가이드 · 실습 이름")}
  <div class="gdoc"><nav class="gnav" aria-label="실습 1 가이드 목차"><div class="gnav-h"><b>목차</b><button type="button" class="gnav-x" aria-label="목차 접기">접기 ✕</button></div>
    <div class="gnav-l"><a data-go="g1-top"><i class="nt">실습 안내</i></a><a class="n1" data-go="g1-st1"><i class="nt">Step 1. 첫 단계</i></a><a class="n1" data-go="g1-st2"><i class="nt">Step 2. 둘째 단계</i></a></div></nav>
    <button type="button" class="gnav-open" aria-expanded="false">☰ 목차</button>
    <div class="gpage">
      <div class="gcall" id="g1-top"><div class="gcall-i">📘</div><div><b>실습 1 — 실습 이름</b><p>이 실습에서 하는 일을 한두 문장으로.</p></div></div>
      <div class="gstep" id="g1-st1"></div><h3>Step 1. 첫 단계</h3>
      <p>무엇을 어디에 하는지.</p><pre class="gpre">학생이 복사해 쓰는 프롬프트나 코드</pre>
      <div class="gok"><p><strong>✅ 이 단계 결과</strong> — 끝나면 보이는 것</p></div>
      <div class="opts gdone"><button type="button" class="opt gd-stuck"><span class="gd-e">❌</span><b>Step 1 하다가 막혔어요</b></button><button type="button" class="opt gd-ok"><span class="gd-e">⭕</span><b>Step 1 끝났어요</b></button><span class="gd-h">다 했으면 ⭕, 막히면 ❌ — 강사님 화면에 보여요</span></div>
      <div class="gstep" id="g1-st2"></div><h3>Step 2. 둘째 단계</h3>
      <p>무엇을 어디에 하는지.</p>
      <div class="opts gdone"><button type="button" class="opt gd-stuck"><span class="gd-e">❌</span><b>Step 2 하다가 막혔어요</b></button><button type="button" class="opt gd-ok"><span class="gd-e">⭕</span><b>Step 2 끝났어요</b></button><span class="gd-h">다 했으면 ⭕, 막히면 ❌ — 강사님 화면에 보여요</span></div>
    </div></div>
  <template class="notes"></template>
</section>

<!-- ===== 장 4: 퀴즈 장 (학생 참여는 퀴즈 장에만) ===== -->
<section class="s" id="s4" data-title="퀴즈 1 · 퀴즈 제목" data-steps="1">
  {head("퀴즈 1 · 퀴즈 제목")}
  <div class="qtag a k-pop" style="--d:250">👆 답을 눌러 고르세요<span class="qn"></span></div>
  <div class="qinfo a k-zoom" style="--d:450"><div class="qi-h">한눈에 보기 · 문제 상황</div><div class="qi-body"><p class="qi-q">정답을 드러내지 않는 그림 · 표</p></div></div>
  <div class="qflow withpic"><div class="qbox a" style="--d:300"><p class="qq">문제 문장</p></div>
    <div class="opts">
      <div class="opt a k-pop" style="--d:500"><span class=onum>①</span><b>보기 1</b></div>
      <div class="opt a k-pop ok" style="--d:620"><span class=onum>②</span><b>보기 2 (정답)</b><span class="okmark st" data-step="1">정답</span></div>
      <div class="opt a k-pop" style="--d:740"><span class=onum>③</span><b>보기 3</b></div>
      <div class="opt a k-pop" style="--d:860"><span class=onum>④</span><b>보기 4</b></div>
    </div></div>
  <div class="why st" data-step="1"><b>해설</b>정답인 이유 한 줄.</div>
  <div class="pageno">5</div>
  <template class="notes">퀴즈 대본.</template>
</section>'''

# 클래스플로우 JSON — 키는 「장 위치(1부터)」. 가이드 장(3g)이 끼어 퀴즈 장(s4)은 5번째
cf = {"4": {"lab": 1, "quiz": [{"q": "실습 1 어디까지 했나요?", "o": ["❌ Step 1 하다가 막힘", "⭕ Step 1. 첫 단계", "❌ Step 2 하다가 막힘", "⭕ Step 2. 둘째 단계"], "a": [], "p": True}]},
      "5": {"quiz": [{"q": "문제 문장", "o": ["보기 1", "보기 2 (정답)", "보기 3", "보기 4"], "a": [1]}]}}

KIT_CSS = '''
/* ── 강사 템플릿 꾸미기 — 이 아래만 바꿔서 색 · 글꼴을 내 브랜드로 ── */
.kit-cover{position:absolute;inset:0;background:var(--violet);color:#fff;padding:240px 120px}
.kit-cover div{font-size:30px;font-weight:700;opacity:.9}.kit-cover h1{font-size:84px;font-weight:900;margin:12px 0 30px}.kit-cover p{font-size:28px}
.kit-body{position:absolute;left:84px;right:84px;top:220px}
.kit-key{font-size:36px;font-weight:800;margin-bottom:28px}
.kit-list{font-size:28px;line-height:1.8;padding-left:32px}
.kit-pic{position:absolute;right:0;top:0;width:520px}
'''
svg = '<svg xmlns="http://www.w3.org/2000/svg" width="520" height="360"><rect width="520" height="360" rx="24" fill="#eceef6"/><text x="260" y="190" font-size="28" text-anchor="middle" fill="#888">assets/ 그림 자리</text></svg>'
(Path(__file__).parent / 'template/assets/example.svg').write_text(svg, encoding='utf-8')
doc = f'''<!doctype html>
<html lang="ko">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>강의 제목 — 움직이는 교안</title>
<link href="https://fonts.googleapis.com/css2?family=Noto+Sans+KR:wght@400;500;700;800;900&family=JetBrains+Mono:wght@500&display=swap" rel="stylesheet">
<style>
/* ⛔ 아래 공통 스타일과 맨 아래 <script> 엔진은 고치지 마세요 (클래스플로우 연동) */
{base_css}
{KIT_CSS}
</style>
</head>
<body>
<div class="viewport"><div class="stage" id="stage">
{slides}
</div></div>

{bar}

{engine}
<script type="application/json" id="classflow">
{json.dumps(cf, ensure_ascii=False, indent=1)}
</script>
</body>
</html>
'''
(Path(__file__).parent / 'template/index.html').write_text(doc, encoding='utf-8')
print('ok', len(doc))
