import test from 'node:test';
import assert from 'node:assert/strict';
import { VIDEO_EXT, galleryVideoUrl, isOwnVideoPath, isVideoHead } from '../lib/gallery/model.ts';

const me = '00000000-0000-4000-8000-00000000000a', other = '00000000-0000-4000-8000-00000000000b';
test('영상 경로: 내 폴더의 mp4 · webm만', () => {
  assert.ok(isOwnVideoPath(`${me}/abcdef12.mp4`, me)); assert.ok(isOwnVideoPath(`${me}/abcdef12.webm`, me));
  for (const bad of [`${other}/abcdef12.mp4`, `${me}/abcdef12.mov`, `${me}/../x/abcdef12.mp4`, `${me}/abcdef12.mp4?x`, null, 3]) assert.equal(isOwnVideoPath(bad, me), false);
});
test('영상인지 파일 앞부분으로 확인', () => {
  const mp4 = Uint8Array.from([0, 0, 0, 32, 0x66, 0x74, 0x79, 0x70, 1]), webm = Uint8Array.from([0x1a, 0x45, 0xdf, 0xa3]);
  assert.ok(isVideoHead(mp4, 'mp4')); assert.ok(isVideoHead(webm, 'webm'));
  assert.equal(isVideoHead(mp4, 'webm'), false); assert.equal(isVideoHead(new TextEncoder().encode('<html><body>'), 'mp4'), false); assert.equal(isVideoHead(new Uint8Array(3), 'mp4'), false);
});
test('받는 형식과 공개 주소', () => {
  assert.deepEqual(Object.keys(VIDEO_EXT), ['video/mp4', 'video/webm']);
  assert.equal(galleryVideoUrl('https://x.supabase.co/', 'a/b.mp4'), 'https://x.supabase.co/storage/v1/object/public/gallery-video/a/b.mp4');
});
