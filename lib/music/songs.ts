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

// 마을 메인존 노래(2026-12-02 사용자 요청 「처음 접속하면 유코 강사 노래, 바꾸고 싶은 사람만 다음 버튼」). 4판 2안(윤하 느낌 감성 팝록)
export const MAIN_SONG: ZoneSong = {
  id: "main",
  title: "도파민 클래스",
  src: "/music/main-song.mp3",
  lyrics: `[Verse 1]
모니터 너머 낯선 단어들
나만 멈춰 선 것 같던 밤
누군가 건넨 작은 퀴즈 하나
그 하나에 불이 켜졌어

[Pre-Chorus]
맞혔다는 그 짧은 순간
심장이 먼저 알아챘어

[Chorus]
반짝, 내 안에 번지는 도파민
어제의 나보다 한 칸 더 멀리
틀려도 괜찮다고 웃어 준 그 수업
유코, 그 목소리를 따라 달려가

[Verse 2]
마지막 문제, 두 배의 기회
뒤에 서 있던 나도 빛날 수 있대
작은 알 하나 깨어날 때마다
나의 하루도 조금씩 자라

[Pre-Chorus]
한 문제만 더, 그 말이 좋아
끝나지 않길 바란 건 처음이야

[Chorus]
반짝, 내 안에 번지는 도파민
어제의 나보다 한 칸 더 멀리
틀려도 괜찮다고 웃어 준 그 수업
유코, 그 목소리를 따라 달려가

[Bridge]
어렵기만 하던 세상이
조금씩 내 언어가 될 때
나는 알게 됐어
배운다는 건 날아오르는 거란 걸

[Final Chorus]
반짝, 온 세상 번지는 도파민
어제의 나보다 훨씬 더 멀리
틀려도 괜찮다고 웃어 준 그 수업
유코, 다음 수업에서 또 만나

[Outro]
반짝, 도파민`,
};

/** 중세 왕국 존 노래(GAME-81, 2026-12-03 사용자 「웅장한 중세풍」「중세노래는 1안」). 가사 없는 연주곡 */
export const MEDIEVAL_SONG: ZoneSong = {
  id: "medieval",
  title: "중세 왕국의 아침",
  src: "/music/medieval-song.mp3",
  lyrics: `[연주곡]
성문이 열리고 나팔 소리가 울려요
가사 없이 웅장한 중세풍 연주만 흘러요`,
};

/** 판타지 모험대 존 노래(2026-12-14 사용자 「유코와 함께 하는 신비한 판타지체험」「2안으로」). 가사 없는 연주곡 */
export const FANTASY_SONG: ZoneSong = {
  id: "fantasy",
  title: "유코와 함께하는 신비한 숲",
  src: "/music/fantasy-song.mp3",
  lyrics: `[연주곡]
하프와 첼레스타가 반짝이는 신비한 숲
멀리서 들리는 합창과 함께 유코와 모험을 떠나요`,
};

/** 크리에이터 스튜디오 존 노래(2026-12-22 사용자 「수노로」「이번엔 가사있는곡이 낫지않나?」, 사용자가 다시 만든 「목록에서 두번째」 곡 9125a90e). 가사는 직접 씀 */
export const CREATOR_SONG: ZoneSong = {
  id: "creator",
  title: "오늘도 온 에어",
  src: "/music/creator-song.mp3",
  lyrics: `[Verse 1]
카메라 빨간 불 하나 켜지면
떨리는 손끝도 큐 사인에 맞춰
대본은 구겨져도 괜찮아
편집실에서 다시 이어 붙이면 돼

[Pre-Chorus]
셋, 둘, 하나
숨 한 번 크게 쉬고

[Chorus]
온 에어 온 에어, 오늘도 우리가 주인공
불이 꺼져도 서로의 얼굴이 보여
온 에어 온 에어, 실수도 장면이 돼
박수 한 번에 다시 켜지는 무대

[Verse 2]
녹음 부스 1초면 알아듣고
인터뷰엔 꼬리 질문 하나 더
내 채널 구독자 하나 둘
작은 화면 속 내가 조금 자라

[Bridge]
컷! 소리에 웃음이 터져도
그 장면이 제일 좋았대

[Chorus]
온 에어 온 에어, 오늘도 우리가 주인공
불이 꺼져도 서로의 얼굴이 보여
온 에어 온 에어, 실수도 장면이 돼
박수 한 번에 다시 켜지는 무대`,
};

/** 골목 마을 존 노래(MUSIC-04, 2026-12-23 사용자 「연주곡」「시티팝 저녁 골목」「낮 노래 1안, 밤 노래 2안」). 가사 없는 연주곡 */
export const GOLMOK_SONG: ZoneSong = {
  id: "golmok",
  title: "가로등이 켜지는 골목",
  src: "/music/golmok-song.mp3",
  lyrics: `[연주곡]
해가 지고 가로등이 하나씩 켜지는 골목
따뜻한 시티팝을 들으며 천천히 걸어요`,
};

/** 골목 야시장 밤 모드(금 · 토 · 일 저녁) 노래 */
export const GOLMOK_NIGHT_SONG: ZoneSong = {
  id: "golmok-night",
  title: "네온이 켜지는 야시장",
  src: "/music/golmok-night-song.mp3",
  lyrics: `[연주곡]
네온 간판이 깜빡이고 야시장이 열려요
반짝이는 신시사이저를 따라 노점을 둘러봐요`,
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
