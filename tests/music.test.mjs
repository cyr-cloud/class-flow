// 존 노래 가사 나누기(MUSIC-01)
import test from "node:test";
import assert from "node:assert/strict";
import { OFFICE_SONG, lyricBlocks } from "../lib/music/songs.ts";

test("오피스 출근송 가사는 머리말 6개로 나뉜다", () => {
  const b = lyricBlocks(OFFICE_SONG.lyrics);
  assert.deepEqual(b.map((x) => x.head), ["Verse 1", "Pre-Chorus", "Chorus", "Verse 2", "Bridge", "Chorus"]);
  assert.equal(b[0].lines.length, 4);
  assert.ok(b.every((x) => x.lines.length > 0));
});

test("머리말 없는 가사와 빈 줄, CRLF도 처리한다", () => {
  assert.deepEqual(lyricBlocks("가\r\n\r\n나\n[후렴]\n다"), [{ head: "", lines: ["가", "나"] }, { head: "후렴", lines: ["다"] }]);
});

test("메인존 노래는 머리말이 빈 블록 없이 나뉜다", async () => {
  const { MAIN_SONG } = await import("../lib/music/songs.ts");
  const b = lyricBlocks(MAIN_SONG.lyrics);
  assert.equal(b[0].head, "Verse 1");
  assert.ok(b.every((x) => x.lines.length > 0));
  assert.equal(MAIN_SONG.src, "/music/main-song.mp3");
});

test("판타지 모험대 존 노래는 연주곡 파일로 연결된다", async () => {
  const { FANTASY_SONG } = await import("../lib/music/songs.ts");
  assert.equal(FANTASY_SONG.id, "fantasy");
  assert.equal(FANTASY_SONG.src, "/music/fantasy-song.mp3");
  assert.equal(lyricBlocks(FANTASY_SONG.lyrics)[0].head, "연주곡");
});
