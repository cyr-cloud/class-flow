"use client";

// 사건 파일의 GA4, 태그 관리자 연습 화면(GAME-368). 2027-01-03에 실제 화면을 열어 메뉴 이름, 칸 이름, 배치를 맞췄다.
// 실제 상표 그림은 쓰지 않는다. 이 사건에 자료가 없는 메뉴도 실제 자리에 그대로 보여 주고, 누르면 안내만 한다
import { useState } from "react";
import type { DeskFmt, DeskPage, DeskRow, DeskTable } from "@/lib/space/caseEngine";
import css from "./CaseTools.module.css";

export interface ToolProps { ui: "ga4" | "gtm"; prop: string; acct: string; code?: string; period: string; pages: DeskPage[]; page: DeskPage; go: (id: string) => void; many: boolean; pick: string[]; toggle: (id: string) => void; say: (text: string) => void }
const COLORS = ["#1a73e8", "#7cb342", "#e52592", "#f9ab00", "#3949ab"], n0 = (v: number) => v.toLocaleString("ko-KR"), OFF = "이 사건에는 자료가 없는 메뉴예요. 실제 화면에는 이 자리에 있어요.";
const show = (v: string | number, f?: DeskFmt) => (typeof v === "string" ? v : f === "won" ? `₩${n0(v)}` : f === "d2" ? v.toLocaleString("ko-KR", { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : f === "pct" ? `${v.toFixed(2)}%` : n0(v));
const ICON: Record<string, string> = { home: "M4 11 12 4l8 7v9h-5v-6H9v6H4z", reports: "M4 4h16v16H4z M8 17v-5 M12 17V8 M16 17v-3", explore: "M12 4a8 8 0 1 0 0 16 8 8 0 0 0 0-16z M8 14l3-3 2 2 4-5", ads: "M12 4a8 8 0 1 0 8 8 M12 8a4 4 0 1 0 4 4 M12 12l8 3-3 1-1 3z", admin: "M12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6z M12 3v3 M12 18v3 M3 12h3 M18 12h3 M5.6 5.6l2.2 2.2 M16.2 16.2l2.2 2.2 M18.4 5.6l-2.2 2.2 M7.8 16.2l-2.2 2.2" };
const Ico = ({ k }: { k: string }) => <svg viewBox="0 0 24 24" aria-hidden fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d={ICON[k]} /></svg>;

type Tree = { head?: string; items: { name: string; kids?: string[] }[] }[];
const REPORTS: Tree = [
  { items: ["보고서 개요", "실시간 개요", "실시간 페이지", "실시간 기여 분석"].map((name) => ({ name })) },
  { head: "비즈니스 목표", items: [
    { name: "리드 생성", kids: ["개요", "잠재고객", "사용자 획득", "트래픽 획득", "리드 획득", "방문 페이지", "사용자 획득 동질 집단", "리드 부적격 및 손실"] },
    { name: "판매 촉진", kids: ["개요", "전자상거래 구매", "프로모션", "구매 여정", "결제 여정", "거래"] },
    { name: "웹 또는 앱 트래픽 파악", kids: ["개요", "인구통계 세부정보", "페이지 및 화면"] },
    { name: "사용자 참여 발생 시간 및 유지율 보기", kids: ["개요", "이벤트", "페이지 및 화면"] }] },
  { head: "사용자", items: [{ name: "사용자 속성", kids: ["개요", "인구통계 세부정보", "잠재고객"] }, { name: "기술", kids: ["개요", "기술 세부정보"] }] }];
const ADMIN: Tree = [
  { items: [{ name: "관리" }, { name: "내 환경설정" }] }, { head: "계정 설정", items: [{ name: "계정", kids: ["계정 정보", "계정 액세스 관리", "계정 변경 내역"] }] },
  { head: "속성 설정", items: [
    { name: "속성", kids: ["속성 세부정보", "속성 액세스 관리", "속성 변경 내역"] },
    { name: "데이터 수집 및 수정", kids: ["데이터 스트림", "데이터 수집", "데이터 가져오기", "데이터 보관", "데이터 필터", "데이터 삭제 요청", "동의 설정"] },
    { name: "데이터 표시", kids: ["이벤트", "잠재고객", "맞춤 정의", "DebugView"] }, { name: "제품 링크", kids: ["Google Ads 링크", "Search Console 링크"] }] }];

function Nav({ tree, pages, page, go, say, name }: { tree: Tree; pages: DeskPage[]; page: DeskPage; go: (id: string) => void; say: (t: string) => void; name: string }) {
  const at = (topic: string, item: string) => pages.find((p) => (p.topic ?? "") === topic && p.name === item);
  const [shut, setShut] = useState<Record<string, boolean>>({});
  const line = (topic: string, item: string, deep: boolean) => { const p = at(topic, item); return <button key={topic + item} type="button" className={css.item} data-deep={deep || undefined} data-off={!p || undefined} aria-current={p && p.id === page.id ? "page" : undefined} onClick={() => (p ? go(p.id) : say(OFF))}>{item}</button>; };
  return <nav className={css.tree} aria-label={name}>{tree.map((g, i) => <div key={i} className={css.group}>{g.head && <small>{g.head}</small>}{g.items.map((it) => {
    if (!it.kids) return line("", it.name, false);
    const has = it.kids.some((k) => at(it.name, k)), open = shut[it.name] === undefined ? has : !shut[it.name];
    return <div key={it.name}><button type="button" className={css.topic} aria-expanded={open} onClick={() => setShut({ ...shut, [it.name]: open })}><i aria-hidden>{open ? "▾" : "▸"}</i>{it.name}</button>{open && it.kids.map((k) => line(it.name, k, true))}</div>; })}</div>)}</nav>;
}

/** 실제 보고서처럼 값 축이 오른쪽에 있는 선 그래프 */
function Chart({ line, title }: { line: NonNullable<DeskPage["line"]>; title?: string }) {
  const [at, setAt] = useState<number | null>(null), n = line.labels.length, top = Math.max(1, ...line.series.flatMap(([, v]) => v)) * 1.08, x = (i: number) => 10 + (i * 930) / Math.max(1, n - 1), y = (v: number) => 150 - (v / top) * 135, k = at ?? n - 1, step = n > 16 ? 3 : n > 9 ? 2 : 1;
  return <figure className={css.chart}>{title && <h3>{title}</h3>}
    <svg viewBox="0 0 1000 176" role="img" aria-label={line.series.map(([t, v]) => `${t}: ${line.labels.map((l, i) => `${l} ${v[i]}`).join(", ")}`).join(" / ")} onPointerMove={(e) => { const r = e.currentTarget.getBoundingClientRect(); setAt(Math.max(0, Math.min(n - 1, Math.round((((e.clientX - r.left) / r.width) * 1000 - 10) / (930 / Math.max(1, n - 1)))))); }} onPointerLeave={() => setAt(null)}>
      {[0, 0.5, 1].map((f) => <g key={f}><line x1="10" x2="945" y1={y((top / 1.08) * f)} y2={y((top / 1.08) * f)} stroke="#e8eaed" /><text x="992" y={y((top / 1.08) * f) + 4} textAnchor="end">{n0(Math.round((top / 1.08) * f))}</text></g>)}
      {line.labels.map((l, i) => i % step === 0 && <text key={l} x={x(i)} y="170" textAnchor={i ? "middle" : "start"}>{l}</text>)}
      <line x1={x(k)} x2={x(k)} y1="12" y2="150" stroke="#bdc1c6" strokeDasharray="3 3" />
      {line.series.map(([t, v], i) => <g key={t}><polyline points={v.map((a, j) => `${x(j)},${y(a)}`).join(" ")} fill="none" stroke={COLORS[i % 5]} strokeWidth="2.5" strokeDasharray={t === "이전 기간" ? "5 5" : undefined} /><circle cx={x(k)} cy={y(v[k])} r="4" fill={COLORS[i % 5]} /></g>)}
    </svg><figcaption><em>{line.labels[k]}</em>{line.series.map(([t, v], i) => <span key={t}><i style={{ background: COLORS[i % 5] }} />{t} <b>{n0(v[k])}</b></span>)}</figcaption></figure>;
}

const Check = ({ r, many, pick, toggle }: { r: DeskRow; many: boolean; pick: string[]; toggle: (id: string) => void }) => <input type="checkbox" checked={pick.includes(r.id)} disabled={!many} onChange={() => toggle(r.id)} aria-label={`${r.cells[0]} 고르기`} />;

/** 보고서 표: 칸 머리를 눌러 정렬하고, 검색하고, 쪽을 넘긴다. 합계 줄과 총계 대비 비율도 실제와 같다 */
function Report({ t, many, pick, toggle, free }: { t: DeskTable; many: boolean; pick: string[]; toggle: (id: string) => void; free?: boolean }) {
  const [sort, setSort] = useState<[number, boolean]>([t.sort ?? -1, true]), [find, setFind] = useState(""), [size, setSize] = useState(free ? 100 : 10), [from, setFrom] = useState(0);
  const rows = t.rows.filter((r) => String(r.cells[0]).toLowerCase().includes(find.trim().toLowerCase())), [c, down] = sort;
  if (c >= 0) rows.sort((a, b) => { const p = a.cells[c], q = b.cells[c], d = typeof p === "number" && typeof q === "number" ? p - q : String(p).localeCompare(String(q), "ko", { numeric: true }); return down ? -d : d; });
  const list = rows.slice(from, from + size), by = (i: number) => { setSort([i, c === i ? !down : i > 0]); setFrom(0); };
  return <div className={css.report}>
    <div className={css.bar}><label><span aria-hidden>🔍</span><input value={find} placeholder="검색..." aria-label="표에서 찾기" onChange={(e) => { setFind(e.target.value.slice(0, 40)); setFrom(0); }} /></label>
      <span className={css.pager}><label>{free ? "표시 행 수:" : "페이지당 행 수:"} <select value={size} onChange={(e) => { setSize(+e.target.value); setFrom(0); }}>{[10, 25, 50, 100, 250].map((x) => <option key={x}>{x}</option>)}</select></label>
        <button type="button" aria-label="앞 쪽" disabled={!from} onClick={() => setFrom(Math.max(0, from - size))}>‹</button>{rows.length ? `${from + 1}~${Math.min(rows.length, from + size)} / ${rows.length}` : "0 / 0"}<button type="button" aria-label="다음 쪽" disabled={from + size >= rows.length} onClick={() => setFrom(from + size)}>›</button></span></div>
    <div className={css.scroll} tabIndex={0} aria-label="보고서 표"><table><thead><tr><th className={css.box} /><th className={css.no} />{t.heads.map((h, i) => <th key={h} data-num={i > 0 || undefined} aria-sort={c === i ? (down ? "descending" : "ascending") : undefined}><button type="button" onClick={() => by(i)}>{c === i && <b aria-hidden>{down ? "↓" : "↑"} </b>}{h}</button></th>)}</tr></thead>
      <tbody>{t.total && !find && <tr className={css.sum}><td /><td />{t.total.map((v, i) => <td key={i} data-num={i > 0 || undefined}>{i ? <><b>{show(v, t.fmt?.[i])}</b>{v !== "" && <small>{t.share?.includes(i) ? "총계 대비 100%" : "평균과 동일"}</small>}</> : "합계"}</td>)}</tr>}
        {list.map((r, k) => <tr key={r.id} data-on={pick.includes(r.id) || undefined}><td className={css.box}><Check {...{ r, many, pick, toggle }} /></td><td className={css.no}>{from + k + 1}</td>{r.cells.map((v, i) => { const all = t.total?.[i]; return <td key={i} data-num={i > 0 || undefined}>{i === 0 ? <label className={css.dim} onClick={() => many && toggle(r.id)}>{v}</label> : <>{show(v, t.fmt?.[i])}{t.share?.includes(i) && typeof v === "number" && typeof all === "number" && all > 0 && <span> ({+((v / all) * 100).toFixed(2)}%)</span>}</>}</td>; })}</tr>)}</tbody></table></div></div>;
}

function Funnel({ t, many, pick, toggle }: { t: DeskTable; many: boolean; pick: string[]; toggle: (id: string) => void }) {
  const v = t.rows.map((r) => Number(r.cells[1]));
  return <><div className={css.funnel}>{t.rows.map((r, i) => <div key={r.id}><p><small>단계 {i + 1}</small><b>{r.cells[0]}</b><em>{((v[i] / v[0]) * 100).toFixed(1)}%</em></p><div><i style={{ height: `${(v[i] / v[0]) * 100}%` }} /></div><small>{i < v.length - 1 ? <>이탈수 <b>{n0(v[i] - v[i + 1])}</b></> : " "}</small></div>)}</div>
    <div className={css.scroll} tabIndex={0} aria-label="유입경로 표"><table><thead><tr><th className={css.box} /><th>단계</th><th data-num>활성 사용자(1단계의 비율)</th><th data-num>완료율</th><th data-num>이탈수</th><th data-num>이탈률</th></tr></thead><tbody>{t.rows.map((r, i) => { const out = i < v.length - 1 ? v[i] - v[i + 1] : null; return <tr key={r.id} data-on={pick.includes(r.id) || undefined}><td className={css.box}><Check {...{ r, many, pick, toggle }} /></td><td><label className={css.dim} onClick={() => many && toggle(r.id)}>{i + 1}. {r.cells[0]}</label></td><td data-num>{n0(v[i])} <span>({((v[i] / v[0]) * 100).toFixed(1)}%)</span></td><td data-num>{out === null ? "-" : `${((v[i + 1] / v[i]) * 100).toFixed(2)}%`}</td><td data-num>{out === null ? "-" : n0(out)}</td><td data-num>{out === null ? "-" : `${((out / v[i]) * 100).toFixed(2)}%`}</td></tr>; })}</tbody></table></div></>;
}

/** 다른 창에 띄워 둔 스프레드시트 */
function Sheet({ t, many, pick, toggle }: { t: DeskTable; many: boolean; pick: string[]; toggle: (id: string) => void }) {
  return <div className={css.sheet} tabIndex={0} aria-label={`${t.name} 시트`}><table><thead><tr><th />{t.heads.map((_, i) => <th key={i}>{"ABCDEFGH"[i]}</th>)}</tr></thead><tbody><tr><th>1</th>{t.heads.map((h) => <td key={h}><b>{h}</b></td>)}</tr>{t.rows.map((r, k) => <tr key={r.id} data-on={pick.includes(r.id) || undefined}><th>{k + 2}</th>{r.cells.map((v, i) => <td key={i} data-num={typeof v === "number" || undefined}>{i === 0 ? <label className={css.dim}>{many && <Check {...{ r, many, pick, toggle }} />} {show(v)}</label> : show(v)}</td>)}</tr>)}</tbody></table></div>;
}

function Ga4(p: ToolProps) {
  const { page, pages, go, say, many, pick, toggle, period } = p, at = page.at ?? "reports", [menu, setMenu] = useState(false), t = page.tables[0], own = { many, pick, toggle };
  const rail = (k: string, label: string) => { const first = pages.find((x) => !x.win && (x.at ?? "reports") === k); return <button key={k} type="button" aria-label={label} title={label} aria-current={at === k ? "page" : undefined} data-off={!first || undefined} onClick={() => (first ? go(first.id) : say(OFF))}><Ico k={k} /></button>; };
  const head = <div className={css.crumb}><span className={css.pill}><i>모</i> 모든 사용자</span><span className={css.date}>{period} <i aria-hidden>▾</i></span></div>;
  return <div className={css.ga}>
    <header className={css.appbar}><b className={css.logo} data-ui="ga4"><i /><i /><i /></b><span>애널리틱스</span><p><small>모든 계정 › {p.acct}</small><strong>{p.prop} ▾</strong></p></header>
    <div className={css.main} data-at={at}>
      <div className={css.rail} role="group" aria-label="애널리틱스 큰 메뉴">{rail("home", "홈")}{rail("reports", "보고서")}{rail("explore", "탐색")}{rail("ads", "광고")}<span />{rail("admin", "관리")}</div>
      {(at === "reports" || at === "admin") && <div className={css.side} data-open={menu || undefined}><button type="button" className={css.burger} aria-expanded={menu} onClick={() => setMenu(!menu)}>☰ {page.topic ? `${page.topic} › ` : ""}{page.name}</button><Nav tree={at === "admin" ? ADMIN : REPORTS} pages={pages.filter((x) => (x.at ?? "reports") === at && !x.win)} page={page} go={(id) => { setMenu(false); go(id); }} say={say} name={at === "admin" ? "관리 메뉴" : "보고서 메뉴"} /></div>}
      {at === "explore" && page.conf && <div className={css.conf}><section><h3>변수</h3><dl><dt>탐색 분석 이름:</dt><dd>{page.name}</dd><dt>기간</dt><dd>{period}</dd><dt>측정기준</dt>{page.conf.dims.map((x) => <dd key={x} data-chip="d">{x}</dd>)}<dt>측정항목</dt>{page.conf.vals.map((x) => <dd key={x} data-chip="v">{x}</dd>)}</dl></section>
        <section><h3>설정</h3><dl><dt>기법</dt><dd data-chip="">{page.conf.tech}</dd>{page.conf.steps ? <><dt>단계</dt>{page.conf.steps.map((x) => <dd key={x} data-chip="">{x}</dd>)}</> : <><dt>행</dt>{page.conf.rows?.map((x) => <dd key={x} data-chip="d">{x}</dd>)}{page.conf.cols && <><dt>열</dt>{page.conf.cols.map((x) => <dd key={x} data-chip="d">{x}</dd>)}</>}<dt>값</dt>{page.conf.vals.map((x) => <dd key={x} data-chip="v">{x}</dd>)}</>}{page.conf.filter && <><dt>필터</dt><dd data-chip="">{page.conf.filter}</dd></>}</dl></section></div>}
      <div className={css.view} key={page.id}>
        {at === "home" && <><h2>홈</h2><div className={css.card}><dl className={css.metrics}>{page.cards?.map(([a, b, d]) => <div key={a}><dt>{a} ▾</dt><dd>{b}</dd>{d && <small data-down={d.startsWith("↓") || undefined}>{d}</small>}</div>)}</dl>{page.line && <Chart line={page.line} />}<p className={css.foot}>{period}</p></div>{page.note && <div className={css.card}><h3>통계 및 추천</h3><p className={css.lead}>{page.note}</p></div>}</>}
        {at === "reports" && page.view === "live" && <>{<div className={css.crumb}><span className={css.pill}><i>모</i> 모든 사용자</span></div>}<h2>실시간 개요</h2><div className={css.card}><dl className={css.metrics}>{page.cards?.map(([a, b]) => <div key={a}><dt>{a}</dt><dd>{b}</dd></div>)}</dl></div><div className={css.tiles}>{page.tables.map((x) => <section key={x.name} className={css.card}><h3>{x.name}</h3><table><thead><tr><th>{x.heads[0]}</th><th data-num>{x.heads[1]}</th></tr></thead><tbody>{x.rows.map((r) => <tr key={r.id}><td>{r.cells[0]}<i style={{ width: `${(Number(r.cells[1]) / Math.max(...x.rows.map((a) => Number(a.cells[1])))) * 100}%` }} /></td><td data-num>{r.cells[1]}</td></tr>)}</tbody></table></section>)}</div></>}
        {at === "reports" && page.view !== "live" && t && <>{head}<h2>{page.name}: {t.heads[0]}</h2><div className={css.card}>{page.line && <Chart line={page.line} title={`시간 경과에 따른 ${t.heads[0]}별 ${t.heads[t.sort ?? 1]}`} />}<Report key={page.id} t={t} {...own} /></div></>}
        {at === "explore" && t && <><div className={css.tabs} role="group" aria-label="탐색 분석">{pages.filter((x) => x.at === "explore" && !x.win).map((x) => <button key={x.id} type="button" aria-pressed={x.id === page.id} onClick={() => go(x.id)}>{x.name}</button>)}</div><div className={css.card}>{page.view === "funnel" ? <Funnel t={t} {...own} /> : <Report t={t} {...own} free />}</div></>}
        {at === "admin" && page.view === "keys" && t && <><h2>이벤트</h2><p className={css.lead}>주요 이벤트는 구매, 뉴스레터 가입 등 비즈니스에 중요한 이벤트입니다.</p><p className={css.info}>이벤트를 주요 이벤트로 표시하려면 이벤트 이름 옆의 별표를 선택합니다.</p><div className={css.card}><p className={css.tab}><b>최근 활동</b></p><table className={css.keys}><thead><tr><th>주요 이벤트</th><th>이벤트 이름</th><th>{t.heads[2]}</th></tr></thead><tbody>{t.rows.map((r) => <tr key={r.id}><td><span data-on={r.cells[0] === "★" || undefined} role="img" aria-label={r.cells[0] === "★" ? "주요 이벤트" : "주요 이벤트 아님"}>{r.cells[0] === "★" ? "★" : "☆"}</span></td><td>{r.cells[1]}</td><td>{r.cells[2]}</td></tr>)}</tbody></table></div></>}
        {at === "admin" && page.view === "form" && t && <><h2>{page.name}</h2><div className={css.card}>{t.rows.map((r) => <div key={r.id} className={css.field} data-on={pick.includes(r.id) || undefined}><label onClick={() => many && toggle(r.id)}>{r.cells[0]}</label><p>{many && <Check {...{ r, ...own }} />}<span>{r.cells[1]}</span></p>{r.more?.map(([a, b]) => <small key={a}>{b}</small>)}</div>)}</div></>}
        {at === "admin" && page.view === "table" && t && <><h2>{page.name}</h2><div className={css.card}><div className={css.scroll}><table><thead><tr>{t.heads.map((h) => <th key={h}>{h}</th>)}</tr></thead><tbody>{t.rows.map((r) => <tr key={r.id}>{r.cells.map((v, i) => <td key={i}>{v}</td>)}</tr>)}</tbody></table></div></div></>}
      </div></div></div>;
}

const WORK = ["개요", "설정", "태그", "트리거", "변수", "폴더", "템플릿"], KIND: Record<string, string> = { 태그: "태그 구성", 트리거: "트리거 구성", 변수: "변수 구성" };
function Preview({ page }: { page: DeskPage }) {
  const log = page.log ?? [], [k, setK] = useState(log.length - 1), [tab, setTab] = useState("태그"), e = log[k];
  const list = (title: string, l: [string, string][]) => <section className={css.card}><h3>{title}</h3>{l.length ? <ul>{l.map(([a, b]) => <li key={a}><b>{a}</b><small>{b}</small></li>)}</ul> : <p>없음</p>}</section>;
  return <div className={css.preview}><aside><p>요약</p><ol reversed>{log.map((_, i) => log.length - 1 - i).map((i) => <li key={i}>{(i === log.length - 1 || log[i + 1].page !== log[i].page) && <small>{log[i].page}</small>}<button type="button" aria-pressed={i === k} onClick={() => setK(i)}><em>{i + 1}</em> {log[i].name}</button></li>)}</ol></aside>
    <div><p className={css.ptabs}>{["태그", "변수", "데이터 영역"].map((x) => <button key={x} type="button" aria-pressed={tab === x} onClick={() => setTab(x)}>{x}</button>)}</p><h2>{e.name}</h2>
      {tab === "태그" && <>{list("실행된 태그 수", e.fired)}{list("태그 실행 안 됨", e.not)}</>}
      {tab === "변수" && <section className={css.card}><table><thead><tr><th>변수</th><th>변수 유형</th><th>값</th></tr></thead><tbody>{e.vars.map(([a, b, c]) => <tr key={a}><td>{a}</td><td>{b}</td><td>{c}</td></tr>)}</tbody></table></section>}
      {tab === "데이터 영역" && <section className={css.card}><pre>{e.data}</pre></section>}</div></div>;
}

function Gtm(p: ToolProps) {
  const { page, pages, go, say, many, pick, toggle } = p, [open, setOpen] = useState(""), at = page.at ?? "work", row = page.tables.flatMap((t) => t.rows).find((r) => r.id === open), jump = (name: string) => { const x = pages.find((a) => a.name === name); if (x) { setOpen(""); go(x.id); } else say(OFF); };
  const live = page.view === "ver" ? page.tables[0].rows[0] : null;
  if (page.view === "preview") return <div className={css.gtm}><header className={css.appbar}><b className={css.logo} data-ui="gtm"><i /></b><span>Tag Assistant</span><p><small>{p.code}</small><strong>{p.prop}</strong></p><em>연결됨</em><button type="button" className={css.ghost} onClick={() => jump("태그")}>미리보기 나가기</button></header><Preview page={page} /></div>;
  return <div className={css.gtm}>
    <header className={css.appbar}><b className={css.logo} data-ui="gtm"><i /></b><span>태그 관리자</span><p><small>모든 계정 › {p.acct}</small><strong>{p.prop} ▾</strong></p></header>
    <div className={css.top}><button type="button" aria-current={at === "work" ? "page" : undefined} onClick={() => jump("태그")}>작업공간</button><button type="button" aria-current={at === "ver" ? "page" : undefined} onClick={() => jump("버전")}>버전</button><button type="button" data-off onClick={() => say(OFF)}>관리자</button><span><b>{p.code}</b><small>작업공간의 변경사항 수: 0</small><button type="button" className={css.ghost} onClick={() => jump("미리보기")}>미리보기</button><button type="button" className={css.blue} onClick={() => say("연습 화면이라 제출할 수 없어요. 무엇을 고쳐야 하는지만 찾아 주세요.")}>제출</button></span></div>
    <div className={css.main} data-at={at}>{at === "work" && <nav className={css.work} aria-label="작업공간 메뉴">{WORK.map((x) => <button key={x} type="button" aria-current={x === page.name ? "page" : undefined} data-off={!pages.some((a) => a.name === x) || undefined} onClick={() => jump(x)}>{x}</button>)}</nav>}
      <div className={css.view} key={page.id}>
        {live && <div className={css.live}><p><small>{p.prop} {p.code}</small><b>{live.cells[0]} 버전이 게시되었습니다.</b><small>게시자: {live.cells[5]}, 게시일: {live.cells[4]}</small></p></div>}
        {page.tables.map((t) => <section key={t.name} className={css.card}><h3>{t.name}</h3><div className={css.scroll} tabIndex={0} aria-label={`${t.name} 목록`}><table><thead><tr>{at === "work" && <th className={css.box} />}{t.heads.map((h) => <th key={h}>{h}</th>)}</tr></thead><tbody>{t.rows.map((r, k) => <tr key={r.id} data-on={pick.includes(r.id) || undefined} data-live={(live && k === 0) || undefined}>{at === "work" && <td className={css.box}><Check {...{ r, many, pick, toggle }} /></td>}{r.cells.map((v, i) => <td key={i}>{i === 0 && r.more ? <button type="button" className={css.link} onClick={() => setOpen(r.id)}>{v}</button> : t.heads[i] === "실행 트리거" && v ? <span className={css.trig}>{v}</span> : v}</td>)}</tr>)}</tbody></table></div></section>)}
      </div>
      {row && <div className={css.drawer} role="dialog" aria-label={`${row.cells[0]} 자세히`}><header><button type="button" aria-label="닫기" onClick={() => setOpen("")}>✕</button><b>{row.cells[0]}</b><button type="button" disabled>저장</button></header><div><section className={css.card}><h3>{KIND[page.name]}</h3><dl>{row.more?.filter(([a]) => !a.startsWith("@")).map(([a, b]) => <div key={a}><dt>{a}</dt><dd>{b}</dd></div>)}</dl></section>{row.more?.filter(([a]) => a.startsWith("@")).map(([a, b]) => <section key={a} className={css.card}><h3>{a.slice(1)}</h3><p>{b}</p></section>)}{many && <button type="button" className={css.blue} onClick={() => { toggle(row.id); setOpen(""); }}>{pick.includes(row.id) ? "증거에서 빼기" : "이 줄을 증거로 고르기"}</button>}</div></div>}
    </div></div>;
}

export default function CaseTools(p: ToolProps) {
  const wins = [...new Set(p.pages.map((x) => x.win ?? ""))], main = p.ui === "ga4" ? "애널리틱스" : "태그 관리자";
  return <div className={css.tool}>{wins.length > 1 && <div className={css.wins} role="group" aria-label="열어 둔 창">{wins.map((w) => <button key={w} type="button" aria-pressed={(p.page.win ?? "") === w} onClick={() => p.go(p.pages.find((x) => (x.win ?? "") === w)!.id)}>{w || main}</button>)}</div>}
    {p.page.win ? <div className={css.other}><h2>{p.page.name}</h2>{p.page.note && <p>{p.page.note}</p>}{p.page.cards && <dl className={css.metrics}>{p.page.cards.map(([a, b]) => <div key={a}><dt>{a}</dt><dd>{b}</dd></div>)}</dl>}{p.page.tables[0] && <Sheet t={p.page.tables[0]} many={p.many} pick={p.pick} toggle={p.toggle} />}</div> : p.ui === "ga4" ? <Ga4 {...p} /> : <Gtm {...p} />}</div>;
}
