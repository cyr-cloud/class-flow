import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';

// 친구 스티커(GAME-245, 2026-12-22 사용자 「다른 학생들도 자기 스티커를 그려서 업로드할수있게 만들고, 팔릴때마다 발자국 50프로 쉐어해줘」)
const MIGRATION = join(process.env.YUCO_STORE ?? join(homedir(), 'Desktop', 'yuniqcoding', 'yuco-store'), 'server', 'supabase', 'migrations', '202612230010_user_stickers.sql');

test('친구 스티커 id(u<번호>)는 붙인 값에 실리고, 모르는 이름이어도 앞에 붙는 꾸미기로 보인다', async () => {
  const { decodeDeco, encodeDeco, decoItem, decoImage, isFriendDeco, registerFriendDecos } = await import('../lib/space/decoList.ts');
  assert.ok(isFriendDeco('u12') && !isFriendDeco('u') && !isFriendDeco('star') && !isFriendDeco('u12x'));
  const list = decodeDeco('star:10:20:30:0,u12:-5:40:45:15');
  assert.deepEqual(list.map((d) => d.id), ['star', 'u12']);
  assert.equal(encodeDeco(list), 'star:10:20:30:0,u12:-5:40:45:15');
  assert.equal(decoItem('u12')?.layer, 'front');
  assert.equal(decoItem('u12')?.name, '친구 스티커');
  registerFriendDecos([{ id: 'u12', name: '반짝 별', price: 20 }]);
  assert.equal(decoItem('u12')?.name, '반짝 별');
  assert.equal(decoItem('u12')?.price, 20);
  assert.match(decoImage('u12'), /\/storage\/v1\/object\/public\/deco-user\/u12\.webp$/);
  assert.equal(decoImage('star'), '/space/deco/star.webp');
});

test('올린 그림 머리 읽기: webp(VP8X · VP8L) · png의 가로세로, 다른 형식은 거절', async () => {
  const { webpSize } = await import('../lib/space/stickerFile.ts');
  const riff = (tag, body) => new Uint8Array([...Buffer.from('RIFF'), 0, 0, 0, 0, ...Buffer.from('WEBP'), ...Buffer.from(tag), 0, 0, 0, 0, ...body]);
  // VP8X: 플래그 4바이트 뒤 가로-1, 세로-1(24비트)
  assert.deepEqual(webpSize(riff('VP8X', [0x10, 0, 0, 0, 199, 0, 0, 99, 0, 0])), { w: 200, h: 100, type: 'image/webp' });
  // VP8L: 서명 0x2f 뒤 14비트씩
  const v = (255) | (127 << 14);
  assert.deepEqual(webpSize(riff('VP8L', [0x2f, v & 255, (v >> 8) & 255, (v >> 16) & 255, (v >> 24) & 255, 0, 0, 0, 0, 0])), { w: 256, h: 128, type: 'image/webp' });
  const png = new Uint8Array([0x89, ...Buffer.from('PNG'), 13, 10, 26, 10, 0, 0, 0, 13, ...Buffer.from('IHDR'), 0, 0, 1, 0, 0, 0, 0, 64]);
  assert.deepEqual(webpSize(png), { w: 256, h: 64, type: 'image/png' });
  assert.equal(webpSize(new Uint8Array([0xff, 0xd8, 0xff, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0])), null);
});

test('DB: 값 10 · 20 · 50, 나눔 50%, 자기 것 · 몰아주기 막기, 신고 3명이면 내림, 반복 위반 막기', { skip: !existsSync(MIGRATION) && 'yuco-store 폴더가 없는 PC' }, async () => {
  const sql = readFileSync(MIGRATION, 'utf8');
  const { FRIEND_PRICES } = await import('../lib/space/decoList.ts');
  assert.match(sql, new RegExp(`price in \\(${FRIEND_PRICES.join(', ')}\\)`));
  assert.match(sql, /share := cost \/ 2;/);
  assert.match(sql, /it\.maker = uid then raise exception '내가 만든 스티커는/);
  assert.match(sql, /interval '7 days'\) >= 3/);
  assert.match(sql, /if n >= 3 then perform public\.deco_user_take_down/);
  assert.match(sql, /down_reason in \('reports', 'admin'\)\) >= 2/);
  assert.match(sql, /interval '24 hours'\) >= 3/);
  const { STICKER_MAX_BYTES } = await import('../lib/space/stickerFile.ts');
  assert.match(sql, new RegExp(`true, ${STICKER_MAX_BYTES}, array\\['image/webp', 'image/png'\\]`));
});
