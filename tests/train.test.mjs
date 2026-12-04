import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { nearTrain, splitBlanks, TRAIN_DAILY_CAP, TRAIN_STAGES } from '../lib/space/trainRules.ts';

test('훈련장 빈칸 코드는 글과 빈칸 번호로 나뉜다', () => {
  assert.deepEqual(splitBlanks('for i in [[1]](1, [[2]]):\n    print(i)'), ['for i in ', 1, '(1, ', 2, '):\n    print(i)']);
  assert.deepEqual(splitBlanks('print(1)'), ['print(1)']);
});

test('훈련장 발자국은 단계마다 2·4·8, 훈련만의 상한 없이 하루 1000까지(DB train_reward · 0030과 같다)', () => {
  assert.deepEqual(TRAIN_STAGES.map((s) => s.reward), [2, 4, 8]);
  assert.equal(TRAIN_DAILY_CAP, 1000);
});

test('훈련장 입구는 무기 거치대 앞에서만 열린다', () => {
  assert.ok(nearTrain({ x: 4200, y: 760 }));
  assert.ok(!nearTrain({ x: 2700, y: 620 }));
});

test('훈련 정답(풀이 코드)은 공개 저장소에 없다 — DB에만 둔다', () => {
  const files = ['public/py-worker.js', 'components/space/TrainRoom.tsx', 'components/space/TrainDialog.tsx', 'lib/space/train.ts', 'lib/space/trainRules.ts'];
  for (const f of files) {
    const src = readFileSync(new URL(`../${f}`, import.meta.url), 'utf8');
    for (const leak of ['견습 기사 아서', 'FOR THE KINGDOM', 'heal(30, 2)']) assert.ok(!src.includes(leak), `${f}: ${leak}`);
  }
  assert.ok(!readdirSync(new URL('../supabase/', import.meta.url), { recursive: true }).some((f) => String(f).includes('python_training')));
});
