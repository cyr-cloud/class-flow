#!/usr/bin/env node
// PRAC-11(2026-12-14): 배움 오솔길 정답 키 → DB practice_bank_keys. 발자국을 줄 때 DB가 다시 채점하는 데 쓴다.
//
//   node scripts/sync-practice-keys.mjs --ref=<프로젝트 ref> [--dry]
//
// 서버 전용 JSON(content/practice/*.json)에서 키를 만들어 임시 파일 하나로 `npx supabase db query`에 넘기고 바로 지운다.
// 정답이 담긴 SQL을 저장소·public에 남기지 않는다. --dry는 줄 수만 센다(DB 접속 없음).
// 운영 DB(classflow-prod)는 --prod를 함께 줘야만 쓴다(사용자 승인 뒤에만).
import { readFileSync, writeFileSync, rmSync, mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { randomBytes } from 'node:crypto';
import { execFileSync } from 'node:child_process';

const ROOT = new URL('..', import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1');
const read = (f) => JSON.parse(readFileSync(join(ROOT, 'content/practice', f), 'utf8'));
const arg = (n) => process.argv.find((a) => a.startsWith(`--${n}=`))?.slice(n.length + 3);
const REF = arg('ref');
const DRY = process.argv.includes('--dry');
const PROD = 'xytojvrpsksavwjfhwwh';
// supabase CLI 버전 고르기: --cli=3.6.0 → npx supabase@3.6.0 (새 버전 실행 파일이 PC 앱 제어 정책에 막힐 때, 2026-12-18)
const CLI = arg('cli') ? `supabase@${arg('cli').replace(/[^0-9.]/g, '')}` : 'supabase';
// 운영에서 숨긴 과목(lib/practice/tree.ts draft)은 키도 넣지 않는다: --skip-subject=prompt-design (쉼표로 여러 개)
const SKIP = new Set((arg('skip-subject') ?? '').split(',').filter(Boolean));
if (!DRY && !REF) throw new Error('--ref=<프로젝트 ref>가 필요해요');
if (REF === PROD && !process.argv.includes('--prod')) throw new Error('운영 DB는 --prod를 함께 줘야 해요(사용자 승인 뒤에만)');

/** [problem_id, stage, kind, answer] */
export function practiceKeys() {
  const rows = [];
  const course = read('course.json').items.filter((i) => !SKIP.has(i.subject));
  for (const it of course) {
    if (it.kind === 'pick') rows.push([it.id, 1, 'pick', it.correct]);
    else if (it.kind === 'fill') rows.push([it.id, 1, 'write', it.blanks]); // write = 단답형, 발자국 2개(PRAC-45). 채점은 fill과 같다
    // PRAC-42: DB 함수를 바꾸지 않으려고 있는 채점을 그대로 쓴다. 줄 찾기 = 고르기, 순서·짝맞추기 = 자리마다 번호 글자 하나인 빈칸
    else if (it.kind === 'spot') rows.push([it.id, 1, 'pick', it.correct]);
    else if (it.kind === 'order' || it.kind === 'match') rows.push([it.id, 1, 'fill', it.correct.map((c) => [String(c)])]);
  }
  const steps = [...Object.entries(read('steps.json').items), ...course.filter((i) => i.step).map((i) => [i.id, i.step])];
  for (const [id, s] of steps) rows.push([id, 1, 'blanks', s.blanks], [id, 2, 'output', s.expected], [id, 3, 'output', s.expected]);
  // 코드 고치기(PRAC-48): 단계가 하나라 1단계 output 키 하나(train_reward(1) = 2개). 공개 플래그(fix.json open)가 꺼져 있으면 키도 넣지 않는다
  // 「1단계가 output」인 키는 코드 고치기뿐이다. 2배 SQL(docs/sql/20270103_practice_fix_bonus.sql)이 이 모양으로 코드 고치기를 알아본다
  const fix = read('fix.json');
  if (fix.open === true) for (const it of fix.items.filter((i) => !SKIP.has(i.subject))) rows.push([it.id, 1, 'output', it.fix.expected]);
  for (const p of read('python-basics.json').problems.filter((x) => !x.locked)) rows.push([p.id, 1, 'blanks', p.blanks], [p.id, 2, 'output', p.expected], [p.id, 3, 'output', p.expected]);
  return rows;
}

const rows = practiceKeys();
const tag = `k${randomBytes(6).toString('hex')}`;
const lit = (v) => { const s = JSON.stringify(v); if (s.includes(`$${tag}$`)) throw new Error('따옴표 표시가 겹쳐요'); return `$${tag}$${s}$${tag}$::jsonb`; };
const sql = ['begin;', 'delete from public.practice_bank_keys;',
  ...rows.map(([id, st, kind, ans]) => `insert into public.practice_bank_keys(problem_id, stage, kind, answer) values ('${id.replace(/[^A-Za-z0-9-]/g, '')}', ${st}, '${kind}', ${lit(ans)});`),
  'commit;', 'select kind, count(*) from public.practice_bank_keys group by kind order by kind;'].join('\n');

const count = rows.reduce((m, r) => ({ ...m, [r[2]]: (m[r[2]] ?? 0) + 1 }), {});
console.log(`정답 키 ${rows.length}줄`, count);
if (DRY) process.exit(0);

const dir = mkdtempSync(join(tmpdir(), 'pkeys-'));
const file = join(dir, 'keys.sql');
try {
  writeFileSync(file, sql);
  const cwd = arg('server') ?? join(ROOT, '..', 'yuco-store', 'server'); // 워크트리에서 돌릴 때는 --server=<yuco-store/server 경로>
  const out = execFileSync('npx', [CLI, 'db', 'query', `--remote=${REF}`, '--yes', '-f', file], { cwd, encoding: 'utf8', shell: true, maxBuffer: 1 << 24 });
  console.log(out.replace(/[\s\S]*?("rows"|\[)/, '$1').slice(0, 600));
} finally {
  rmSync(dir, { recursive: true, force: true });
}
