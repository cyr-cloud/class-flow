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

self.onmessage = async (e) => {
  const { id, code } = e.data || {};
  if (id === "boot") {
    try { await boot(); self.postMessage({ id, ok: true }); } catch (err) { self.postMessage({ id, ok: false, error: String(err) }); }
    return;
  }
  let out = "";
  try {
    const py = await boot();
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
