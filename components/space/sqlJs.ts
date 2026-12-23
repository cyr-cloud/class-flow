// 브라우저 안 SQLite(sql.js). 방탈출 사건 파일(GAME-270)과 골목 SQL 가게(GAME-280)가 같이 쓴다

type SqlJs = import("sql.js").SqlJsStatic;
let sqlJs: Promise<SqlJs> | null = null;
/** sql.js(SQLite 웹어셈블리)는 번들에 넣지 않고 public/sqljs 에서 SQL을 쓰는 창(사건 파일 · 탐정 사무소 · 퍼즐 카페)을 열 때만 받는다 */
export function loadSqlJs(): Promise<SqlJs> {
  sqlJs ??= new Promise<SqlJs>((resolve, reject) => {
    const w = window as unknown as { initSqlJs?: (c: { locateFile: () => string }) => Promise<SqlJs> };
    const go = () => w.initSqlJs!({ locateFile: () => "/sqljs/sql-wasm.wasm" }).then(resolve, reject);
    if (w.initSqlJs) return go();
    const el = document.createElement("script");
    el.src = "/sqljs/sql-wasm.js"; el.async = true; el.onload = go; el.onerror = () => { sqlJs = null; reject(new Error("load")); };
    document.head.appendChild(el);
  });
  return sqlJs;
}

export interface SqlOut { cols: string[]; rows: (string | number | null)[][]; err?: string }

/** 조회(SELECT)만 실행한다. 틀리면 무엇을 볼지 쉬운 말로 알려 준다 */
export function runSql(db: import("sql.js").Database, q: string): SqlOut {
  const bad = (err: string): SqlOut => ({ cols: [], rows: [], err });
  if (!/^\s*(select|with)\b/i.test(q)) return bad("SELECT로 시작해야 해요.");
  try {
    const r = db.exec(q)[0];
    return r ? { cols: r.columns, rows: r.values.slice(0, 300) as SqlOut["rows"] } : { cols: [], rows: [] };
  } catch (e) {
    const m = (e as Error).message, at = (re: RegExp) => re.exec(m)?.[1];
    const col = at(/no such column: (.+)/), table = at(/no such table: (.+)/), near = at(/near "(.+?)": syntax/), two = at(/ambiguous column name: (.+)/);
    return bad(col ? `「${col}」 칸이 없어요. 위의 표에서 칸 이름을 확인해 보세요.` : table ? `「${table}」 표가 없어요.` : two ? `「${two}」 칸이 두 표에 다 있어요. 앞에 표 이름을 붙여 주세요.`
      : near ? `「${near}」 근처의 순서나 글자를 다시 볼까요?` : /incomplete/.test(m) ? "쿼리가 끝나지 않았어요." : /misuse of aggregate/.test(m) ? "COUNT나 SUM 같은 계산은 WHERE에서 쓸 수 없어요. 묶은 뒤에 거르는 자리는 따로 있어요."
      : /HAVING clause/.test(m) ? "HAVING은 GROUP BY로 묶은 뒤에 써요." : `쿼리를 다시 볼까요? (${m})`);
  }
}
