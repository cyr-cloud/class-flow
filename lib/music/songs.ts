// 존별 노래(MUSIC-01). Suno Pro로 만든 곡(2026-12-02, 상업 이용 가능 요금제에서 생성 · LEGAL-18).
// 가사는 직접 쓴 것. 곡 정보·원본은 generated/music/ 아래 SONGS.md
export interface ZoneSong { id: string; title: string; src: string; lyrics: string }

export const OFFICE_SONG: ZoneSong = {
  id: "office",
  title: "오피스 출근송",
  src: "/music/office-song.mp3",
  lyrics: `[Verse 1]
아홉 시 오 분 전, 엘리베이터 문이 닫혀
커피 한 잔 들고 오늘도 로그인
기획은 포스트잇, 개발은 키보드
디자인은 색 고르다 벌써 점심때

[Pre-Chorus]
회의실은 또 꽉 찼대
메신저 알림 띠링띠링

[Chorus]
오피스 오피스, 우리 같이 일해요
모르는 건 물어봐, 옆자리 동료에게
오피스 오피스, 오늘도 한 걸음
퇴근 전에 한 줄만 더 커밋해

[Verse 2]
데이터는 그래프, PM은 일정표
마케터는 오늘도 새 아이디어 반짝
버그 하나 잡으면 모두 박수 짝짝
다 같이 모여서 하이파이브

[Bridge]
야근은 안 돼요, 공부는 꾸준히
내일 또 만나요, 같은 자리에서

[Chorus]
오피스 오피스, 우리 같이 일해요
모르는 건 물어봐, 옆자리 동료에게
오피스 오피스, 오늘도 한 걸음
퇴근 전에 한 줄만 더 커밋해`,
};

/** 가사를 [Verse 1] 같은 머리말 단위로 나눈다 */
export function lyricBlocks(lyrics: string): { head: string; lines: string[] }[] {
  const out: { head: string; lines: string[] }[] = [];
  for (const raw of lyrics.split(/\r?\n/)) {
    const line = raw.trim();
    if (!line) continue;
    const head = /^\[(.+)\]$/.exec(line);
    if (head) out.push({ head: head[1], lines: [] });
    else if (out.length) out[out.length - 1].lines.push(line);
    else out.push({ head: "", lines: [line] });
  }
  return out;
}
