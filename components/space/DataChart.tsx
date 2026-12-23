// 골목 꽃집 문제에서 쓰는 작은 그래프(GAME-275). 문제에 든 값을 그대로 그린다.
export interface ChartSpec { label: string; type: "line" | "bar" | "pie" | "scatter" | "number"; labels: string[]; values: number[]; min?: number; unit?: string; xs?: number[]; xname?: string }

const W = 420, H = 230, L = 34, R = 12, T = 22, B = 34;
const COLORS = ["#a47864", "#8ba475", "#d9a441", "#6f8fae", "#b98aa8", "#8d837b", "#c98f6b", "#5f8a7a"];

export default function DataChart({ chart }: { chart: ChartSpec }) {
  const { type, labels, values } = chart, n = values.length;
  const min = chart.min ?? 0, top = Math.max(...values, min + 1), max = top + (top - min) * 0.08;
  const y = (v: number) => H - B - ((v - min) / (max - min)) * (H - T - B);
  const slot = (W - L - R) / Math.max(1, n), x = (i: number) => L + slot * (i + 0.5);
  const skip = n > 12 ? 2 : 1;
  const text = { fontSize: n > 12 ? 9 : 12, fill: "#554d47" };
  const axis = <>
    <line x1={L} x2={W - R} y1={H - B} y2={H - B} stroke="#d6cabb" />
    <text x={L - 6} y={H - B + 4} textAnchor="end" fontSize={11} fill="#8d837b">{min}</text>
    <text x={L - 6} y={y(top) + 4} textAnchor="end" fontSize={11} fill="#8d837b">{top}</text>
  </>;
  return (
    <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`${chart.label}: ${type === "number" ? values[0] : labels.map((l, i) => `${l} ${values[i]}`).join(", ")}`} className="block h-auto w-full rounded-2xl bg-cream">
      {type === "number" && <text x={W / 2} y={H / 2 + 14} textAnchor="middle" fontSize={42} fontWeight={700} fill="#262626">{values[0].toLocaleString()}{chart.unit}</text>}
      {type === "bar" && <>{axis}{values.map((v, i) => <g key={i}>
        <rect x={x(i) - slot * 0.32} y={y(v)} width={slot * 0.64} height={Math.max(0, H - B - y(v))} rx={3} fill="#a47864" />
        {n <= 12 && <text x={x(i)} y={y(v) - 5} textAnchor="middle" {...text}>{v}</text>}
        {i % skip === 0 && <text x={x(i)} y={H - B + 16} textAnchor="middle" {...text}>{labels[i]}</text>}
      </g>)}</>}
      {type === "line" && <>{axis}<polyline points={values.map((v, i) => `${x(i)},${y(v)}`).join(" ")} fill="none" stroke="#a47864" strokeWidth={3} />
        {values.map((v, i) => <g key={i}><circle cx={x(i)} cy={y(v)} r={5} fill="#a47864" /><text x={x(i)} y={y(v) - 9} textAnchor="middle" {...text}>{v}</text><text x={x(i)} y={H - B + 16} textAnchor="middle" {...text}>{labels[i]}</text></g>)}</>}
      {type === "scatter" && chart.xs && (() => {
        const lo = Math.min(...chart.xs), hi = Math.max(...chart.xs), px = (v: number) => L + 16 + ((v - lo) / Math.max(1, hi - lo)) * (W - L - R - 32);
        return <>{axis}{values.map((v, i) => <circle key={i} cx={px(chart.xs![i])} cy={y(v)} r={6} fill="#a47864" fillOpacity={0.85} />)}
          <text x={px(lo)} y={H - B + 16} textAnchor="middle" {...text}>{lo.toLocaleString()}</text><text x={px(hi)} y={H - B + 16} textAnchor="middle" {...text}>{hi.toLocaleString()}</text>
          <text x={W / 2} y={H - 6} textAnchor="middle" {...text}>{chart.xname} →</text><text x={L} y={13} fontSize={12} fill="#554d47">↑ 송이</text></>;
      })()}
      {type === "pie" && (() => {
        const sum = values.reduce((a, b) => a + b, 0), cx = W / 2, cy = H / 2, r = 82;
        const at = values.map((_, i) => -Math.PI / 2 + (values.slice(0, i).reduce((a, b) => a + b, 0) / sum) * 2 * Math.PI);
        const p = (t: number, d: number) => `${(cx + d * Math.cos(t)).toFixed(1)},${(cy + d * Math.sin(t)).toFixed(1)}`;
        return values.map((v, i) => { const a = at[i], b = a + (v / sum) * 2 * Math.PI, m = (a + b) / 2, side = Math.cos(m); return <g key={i}>
          <path d={`M${cx},${cy}L${p(a, r)}A${r},${r} 0 ${b - a > Math.PI ? 1 : 0} 1 ${p(b, r)}Z`} fill={COLORS[i % COLORS.length]} stroke="#fff" strokeWidth={2} />
          <text x={cx + (r + 10) * side} y={cy + (r + 12) * Math.sin(m) + 4} textAnchor={side > 0.25 ? "start" : side < -0.25 ? "end" : "middle"} {...text}>{labels[i]}</text></g>; });
      })()}
    </svg>
  );
}
