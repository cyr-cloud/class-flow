// 마을 사진관 (GAME-93, 2026-12-05): 광장 게시판 옆 소품 · 📷 찍기 · 올리기/신고/지우기 · 탈퇴 정리 · 처리방침
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { CAPTION_MAX, PHOTO_DAILY, PHOTO_HIDE_AT, PHOTO_REASONS, isPhotoPlace, isPhotoReason } from '../lib/space/photos.ts';

const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');

test('사진관 값: 하루 10장 · 신고 3번 숨김 · 설명 60자 · 신고 이유 5가지(DB와 같아야 한다)', () => {
  assert.equal(PHOTO_DAILY, 10);
  assert.equal(PHOTO_HIDE_AT, 3);
  assert.equal(CAPTION_MAX, 60);
  assert.deepEqual(Object.keys(PHOTO_REASONS), ['spam', 'abuse', 'privacy', 'copyright', 'other']);
  assert.ok(isPhotoReason('privacy') && !isPhotoReason('nope'));
  assert.ok(isPhotoPlace('medieval') && !isPhotoPlace('moon'));
});

test('도서관 앞(책 가판대를 치운 자리)에 사진관 소품이 서고 그림 이름이 목록에 있다', () => {
  const world = read('lib/space/world.ts');
  assert.match(world, /\.\.\.at\('gallery', \[1220, 500\]\)/);
  assert.match(world, /export const GALLERY: Spot = \{ x: 1220, y: 500 \}/);
  assert.match(read('lib/characters/files.ts'), /'gallery'\]/);
});

test('마을 화면: 📷 찍기 단추 · 사진관 이름표 · E로 열기 · 두 창', () => {
  const room = read('components/space/SpaceRoom.tsx');
  assert.match(room, /aria-label="지금 화면 사진 찍기"/);
  assert.match(room, /📷 마을 사진관<\/button>/);
  assert.match(room, /if \(k === "gallery"\) setPhotosOpen\(true\)/);
  assert.match(room, /<PhotoDialog /);
  assert.match(room, /<CameraDialog /);
});

test('찍을 때 마을 바닥 안만 담고 유튜브 화면은 뺀다', () => {
  const cap = read('lib/space/capture.ts');
  assert.match(cap, /world\.contains\(n\) && n\.tagName !== "IFRAME"/);
});

test('API: 올리기는 출처 확인 · 형식 확인, 목록은 마을 API, 탈퇴하면 사진도 지운다', () => {
  const up = read('app/api/space/photo/route.ts');
  assert.match(up, /origin !== new URL/);
  assert.match(up, /detectImageType/);
  assert.match(up, /await removeFile\(path\)/);
  assert.match(read('app/api/space/[action]/route.ts'), /action !== 'photos'/);
  assert.match(read('app/api/profile/delete/route.ts'), /PHOTO_BUCKET/);
});

test('처리방침·약관에 마을 사진관이 적혀 있다', () => {
  assert.match(read('app/(legal)/privacy/page.tsx'), /마을 사진관<\/td>/);
  assert.match(read('app/(legal)/terms/page.tsx'), /마을 사진관<\/b>에 올릴 수 있어요/);
});
