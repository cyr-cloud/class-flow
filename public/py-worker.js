// 중세 훈련장(GAME-88): 브라우저 안에서 파이썬을 돌리는 일꾼. 화면과 따로 돌아서, 끝나지 않는 코드는 화면이 일꾼을 멈춰 끊는다.
// 파이썬(Pyodide)은 jsDelivr에서 받는다. 사용자 코드는 이 브라우저 안에서만 돈다(서버로 보내지 않는다).
/* global importScripts, loadPyodide */
const PYODIDE = "https://cdn.jsdelivr.net/pyodide/v0.27.7/full/";
let ready = null;

function boot() {
  if (!ready) {
    ready = (async () => {
      importScripts(PYODIDE + "pyodide.js");
      const py = await loadPyodide({ indexURL: PYODIDE });
      py.setStdin({ error: true }); // input()은 쓰지 않는 문제만 낸다
      return py;
    })();
  }
  return ready;
}

// 코드 검사(GAME-156): 학생 코드에서 문법 표시를 센다. yuco-store/server/scripts/train/features.py와 같은 함수 — 바꾸면 둘 다 바꾼다
const FEATURES = String.raw`
import ast

OPS = {ast.FloorDiv: '//', ast.Mod: '%', ast.Pow: '**', ast.Add: '+', ast.Sub: '-', ast.Mult: '*', ast.Div: '/'}
STMT = {ast.For: 'for', ast.While: 'while', ast.If: 'if', ast.FunctionDef: 'def', ast.ClassDef: 'class', ast.Try: 'try',
        ast.With: 'with', ast.Lambda: 'lambda', ast.ListComp: 'listcomp', ast.DictComp: 'dictcomp', ast.SetComp: 'setcomp',
        ast.JoinedStr: 'fstring', ast.Return: 'return', ast.AugAssign: 'aug', ast.Break: 'break', ast.Continue: 'continue',
        ast.IfExp: 'ifexp', ast.Raise: 'raise', ast.Import: 'import', ast.ImportFrom: 'import', ast.Slice: 'slice', ast.Subscript: 'index'}


def features(src):
    """문법 표시별 개수. 문법 오류면 None"""
    try:
        tree = ast.parse(src)
    except SyntaxError:
        return None
    c = {}
    add = lambda k, n=1: c.__setitem__(k, c.get(k, 0) + n)
    for n in ast.walk(tree):
        if type(n) in STMT: add('s:' + STMT[type(n)])
        if isinstance(n, ast.BinOp) and type(n.op) in OPS: add('o:' + OPS[type(n.op)])
        if isinstance(n, ast.Call):
            for k in n.keywords:
                if k.arg: add('k:' + k.arg)
            if isinstance(n.func, ast.Name) and n.func.id != 'print': add('c:' + n.func.id)
            if isinstance(n.func, ast.Attribute): add('m:' + n.func.attr)
        if isinstance(n, ast.Constant) and isinstance(n.value, str):
            if '\n' in n.value: add('e:n', n.value.count('\n'))
            if '\t' in n.value: add('e:t', n.value.count('\t'))
    return c


# 「인덱스」「슬라이스」는 너무 흔하고 다른 방법도 많아서 검사에서 뺀다
SKIP = {'s:index', 's:slice'}


def checks_for(line_answer, solution):
    """#@ 줄에 들어 있는 문법을, 풀이 전체에 들어 있는 개수만큼 쓰게 한다: [[표시, 개수], …]"""
    line = line_answer.strip()
    one = features(line + '\n  pass' if line.endswith(':') else line)
    if one is None:  # elif·else 같은 줄은 혼자 읽히지 않는다
        one = features('if 1:\n  pass\n' + line + ('\n  pass' if line.endswith(':') else '')) or {}
        one.pop('s:if', None)
    whole = features(solution) or {}
    return [[k, whole[k]] for k in sorted(one) if k not in SKIP and whole.get(k)]


def failed(checks, code):
    """못 지킨 검사들. 문법 오류면 None"""
    have = features(code)
    if have is None: return None
    return [[k, n] for k, n in checks if have.get(k, 0) < n]

`;
let featuresReady = false;

// 배움 오솔길 문제은행 3단계(PRAC-09): 판다스 등 패키지는 코드가 불러올 때만 처음 한 번 받고, 연습 데이터는 data/ 폴더에 넣는다.
// 받는 동안은 화면에 「패키지 불러오는 중」을 알린다(실행 시간 제한도 그동안은 세지 않는다).
const written = new Set();
let httpPatched = false;
async function prepare(py, id, code, files) {
  py.runPython("import os, warnings\nwarnings.filterwarnings('ignore')\nos.environ['MPLBACKEND'] = 'agg'\nos.makedirs('/home/pyodide/data', exist_ok=True)\nos.chdir('/home/pyodide')\nos.path.exists('result.csv') and os.remove('result.csv')");
  const need = (files || []).filter((f) => /^[A-Za-z0-9_-]{1,60}\.(csv|json)$/.test(f) && !written.has(f));
  let imports = [];
  try { imports = py.pyodide_py.code.find_imports(code).toJs(); } catch { /* 문법 오류는 실행할 때 알려 준다 */ }
  const missing = imports.filter((m) => !(m in py.loadedPackages) && !["os", "sys", "math", "json", "re", "random", "time", "datetime", "collections", "itertools", "functools", "string"].includes(m));
  if (!need.length && !missing.length) return;
  self.postMessage({ id: "state", state: "packages" });
  try {
    for (const f of need) {
      const r = await fetch("/api/practice/bank/data/" + f, { credentials: "same-origin" });
      if (!r.ok) throw new Error("연습 데이터(" + f + ")를 받지 못했어요. 로그인했는지 확인해 보세요.");
      py.FS.writeFile("/home/pyodide/data/" + f, new Uint8Array(await r.arrayBuffer()));
      written.add(f);
    }
    if (missing.length) await py.loadPackagesFromImports(code, { messageCallback: () => {} });
    if (imports.includes("requests") && !httpPatched) {
      await py.loadPackage("pyodide-http", { messageCallback: () => {} });
      py.runPython("import pyodide_http\npyodide_http.patch_all()");
      httpPatched = true;
    }
  } finally {
    self.postMessage({ id: "state", state: "ready" });
  }
}

self.onmessage = async (e) => {
  const { id, code, checks } = e.data || {};
  if (checks) {
    try {
      const py = await boot();
      if (!featuresReady) { py.runPython(FEATURES); featuresReady = true; }
      const scope = py.globals.get("dict")();
      scope.set("_code", String(code)); scope.set("_checks", JSON.stringify(checks));
      try {
        const r = py.runPython("import json; json.dumps(failed(json.loads(_checks), _code))", { globals: py.globals, locals: scope });
        self.postMessage({ id, ok: true, failed: JSON.parse(r) });
      } finally { scope.destroy(); }
    } catch (err) { self.postMessage({ id, ok: false, error: String(err) }); }
    return;
  }
  if (id === "boot") {
    try { await boot(); self.postMessage({ id, ok: true }); } catch (err) { self.postMessage({ id, ok: false, error: String(err) }); }
    return;
  }
  let out = "";
  try {
    const py = await boot();
    await prepare(py, id, String(code), e.data.files);
    // 줄바꿈 없이 끝나는 print(end="")까지 받으려고 바이트를 그대로 받아 한글(UTF-8)로 푼다
    const dec = new TextDecoder();
    const write = (buf) => { if (out.length < 4000) out += dec.decode(buf, { stream: true }); return buf.length; };
    py.setStdout({ write });
    py.setStderr({ write });
    // 지난 실행의 변수가 남지 않게 매번 새 이름 공간에서 돈다
    const scope = py.globals.get("dict")();
    try { await py.runPythonAsync(String(code), { globals: scope }); } finally {
      scope.destroy();
      py.runPython("import sys\nsys.stdout.flush()\nsys.stderr.flush()"); // 줄바꿈 없이 남은 출력까지
      out += dec.decode();
    }
    self.postMessage({ id, ok: true, out });
  } catch (err) {
    // 파이썬 오류는 마지막 줄(예: NameError: name 'x' is not defined)만 보여 준다
    const msg = String(err && err.message ? err.message : err).trim().split("\n").filter(Boolean);
    const last = msg[msg.length - 1] || "실행하지 못했어요.";
    self.postMessage({ id, ok: false, out, error: /I\/O error/.test(last) && /input/.test(String(code)) ? "훈련장에서는 input()을 쓰지 않아요. 문제에 있는 값을 그대로 써 주세요." : last });
  }
};
