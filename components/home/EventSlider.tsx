"use client";

// 메인 이벤트 배너 (2026-12-02 사용자 요청). 소개 영상 자리에 놓고, 마을 소식과 이벤트를 자동으로 넘겨 보여 준다.
// - 6초마다 넘어간다. 마우스를 올리거나 안에 초점이 있으면, 다른 탭에 있으면, 「멈춤」을 누르면 멈춘다
// - 움직임 줄이기를 켠 사람에게는 저절로 넘기지 않는다
// - 배너 안에는 단추를 두지 않는다(마을로 가기는 제목 옆 VillageButton 하나, 2026-12-02 사용자 결정). 마을이 닫힌 회원에게는 소개 영상만 보인다
// - 마을 소식 배너는 눌러도 마을로 간다(2026-12-03 사용자 「배너 눌렀을때도 마을 소식이면 마을로 이동」). 로그인 전이면 로그인을 거쳐서. 손가락으로 밀어 넘긴 것은 누른 것으로 치지 않는다
// - 숫자는 실제 규칙 그대로(출석: DB village_visit, 꼬마 AI: chat-server/bot.mjs·village_catch, 대결: lib/duel/model DUEL_STAKES)
// - 그림은 로컬 시험 마을에서 찍은 실제 화면과 마을 그림(public/home)

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import PromoVideo from "@/components/PromoVideo";
import { accountStatus } from "@/lib/auth/statusStore";
import { fresh, liveNews, monthDay } from "@/lib/home/news";

interface Slide { id: string; /** 배너를 올린 날(한국 시간) */ posted: string; /** 상시 안내·기간 이벤트라 일주일이 지나도 둔다 */ keep?: boolean; tag: string; title: string; text: string; chips?: string[]; tone: string; dark?: boolean; art: React.ReactNode; village?: boolean; /** 마을이 아닌 곳으로 가는 소식이면 그 주소 */ href?: string; /** 이때만 보인다 */ when?: () => boolean }

/** 2026년 12월(한국 시간) */
const january2027 = () => new Date(Date.now() + 9 * 3600 * 1000).toISOString().startsWith("2027-01-");
const december2026 = () => { const k = new Date(Date.now() + 9 * 3600 * 1000); return k.getUTCFullYear() === 2026 && k.getUTCMonth() === 11; };

// 2026-12-07 사용자 「모서리에 올린 날짜도 작게 적어두고, 일주일 지난건 내려」 → posted·keep, lib/home/news.ts
/** 「NEW 맞짱」 → 「NEW 12/7 맞짱」 (2026-12-07 사용자 「그냥 NEW 옆에 12/7 정도로만」). NEW, EVENT, VIDEO로 시작하지 않으면 끝에 붙인다 */
const tagWithDate = (tag: string, date: string) => (/^(NEW|EVENT|VIDEO) /.test(tag) ? tag.replace(" ", ` ${date} `) : `${tag} (${date})`);

const SLIDES: Slide[] = [
  {
    // SQL 빈칸 뽑기와 새 사건(GAME-362, GAME-270, 2027-01-03 사용자 「공지와 메인 배너 둘 다」). 숫자는 DB golmok_shop_reward, case_files gm01 그대로
    id: "golmok-blank", posted: "2027-01-03", tag: "NEW 골목 마을", title: "빈칸을 맞히고 사건도 풀어요", village: true, tone: "bg-[#fbe6dc]",
    text: "탐정 사무소 옆 빨간 뽑기에서 SQL 빈칸에 들어갈 말을 골라요. 골동품 가게의 다온은 사라진 찻잔을 찾아 줄 탐정을 기다리고 있어요.",
    chips: ["🔮 하루 세 문제, 맞히면 2개", "🏮 골목 캐릭터가 대표면 4개", "🍵 새 사건을 풀면 발자국 120개"],
    art: <Image src="/home/golmok-blank.webp" alt="탐정 사무소 옆 빨간 뽑기와 골동품 가게 주인 다온" width={880} height={478} className="h-full w-full object-cover" />,
  },
  {
    // 골목 시장실 가로등과 단골 도장(GAME-360, 2027-01-02 사용자 「공지와 메인 배너 둘 다」). 숫자는 DB golmok_lights, my_golmok_stamps 그대로. 가로등 기준은 사람 수에 따라 바뀌어 적지 않는다
    id: "golmok-lamps", posted: "2027-01-02", tag: "NEW 골목 마을 시장실", title: "골목 가로등을 함께 켜 주세요", village: true, tone: "bg-[#fdf0cf]",
    text: "골목 가게 문제와 길고양이 퀴즈를 맞히면 가로등이 하나씩 켜져요. 아홉 개가 모두 켜지면 로아의 시장실에서 발자국 5개를 받아요. 가게마다 단골 도장도 모을 수 있어요.",
    chips: ["🏮 가로등 9개", "⭐ 하루 두 문제 맞히면 도장 하나", "🎁 도장 5개면 팔지 않는 물건"],
    art: <Image src="/home/golmok-lamps.webp" alt="가로등에 불이 켜진 골목 시장실과 단골 도장으로 받는 모자들" width={880} height={478} className="h-full w-full object-cover" />,
  },
  {
    // 붉은 양 마을 개편(GAME-359, 2027-01-01 사용자 「공지와 메인 배너 둘 다」). 그림은 실제 마을 그림을 지도 자리대로 놓은 것. 건물은 1월에만이라 1월에만 보인다
    id: "village-renew", posted: "2027-01-02", keep: true, tag: "NEW 마을 새 단장", title: "마을이 붉은 양 마을로 바뀌었어요", village: true, tone: "bg-[#e9f5d8]", when: january2027,
    text: "도서관, 오피스, 자습관, 라이브 강의실, 무대가 양털 지붕과 금빛 뿔을 달았어요. 바닥과 나무, 벤치와 책상도 모두 새로 바뀌었어요. 건물 자리와 길은 그대로예요.",
    chips: ["🐑 양털 지붕과 금빛 뿔", "🌸 분수 앞 꽃무늬 바닥", "🏮 야시장은 금, 토, 일 저녁 6시"],
    art: <Image src="/home/village-renew.webp" alt="양털 지붕과 금빛 뿔을 단 오피스와 붉은 양이 뛰어다니는 마을" width={880} height={478} className="h-full w-full object-cover" />,
  },
  {
    // 골목 마을 소개영상(ZONE-VID-05). 길이와 제목은 ZoneOpenDialog ZONE_INFO.golmok, 여는 조건은 lib/characters/model.ts openCollections 그대로. 손님이 누구인지는 적지 않는다
    id: "golmok-video", posted: "2026-12-31", tag: "NEW 골목 마을 소개영상", title: "종이별만 두고 가는 손님, 누구일까요?", village: true, tone: "bg-[#f6ead9]",
    text: "골목 마을 소개영상 「CHAPTER 5. 마지막 손님」이 나왔어요. 골목에 들어가면 바로 볼 수 있어요. 크리에이터 스튜디오 기본 캐릭터 8명을 모두 모으거나 골목 마을 캐릭터가 한 명이라도 있으면 골목이 열려요.",
    chips: ["🎬 3분 11초", "🏮 골목 주민 16명 등장", "▶ 언제든 다시 보기", "AI로 만든 영상, 목소리, 노래"],
    art: <Image src="/home/golmok-chapter5.webp" alt="꽃집 앞에서 노란 종이별을 보는 골목 주민 세 사람" fill sizes="(min-width: 768px) 50vw, 100vw" unoptimized className="object-cover object-[50%_10%]" />,
  },
  // 최신 소식이 앞에(2026-12-03 사용자 「지금까지 작업한거 메인페이지 배너에도 최신거위주로」)
  // 2026-12-05 사용자 「큰 기능 나올 때마다 공지 및 배너에 반영」 — 12/3~12/5에 나온 것 6장. 숫자는 실제 규칙 그대로
  // (운세: lib/space/fortune · 집중왕: DB award_village_mvp 100 · 훈련장: lib/space/trainRules · OX: lib/space/ox · 드래곤: lib/space/pets)
  {
    // 서비스 발사대(GAL-18, 2026-12-31 사용자 「공지와 메인 배너 둘 다」). 숫자는 lib/launch/model.ts와 DB launch_save, launch_review 그대로
    id: "launch-pad", posted: "2026-12-31", tag: "NEW 서비스 발사대", title: "내가 만든 서비스를 자랑해요", href: "/launch", tone: "bg-[#e3eaf6]",
    text: "서비스 주소와 화면을 올리면 누구나 써 볼 수 있어요. 다른 사람의 서비스를 3분만 써 보고 어디서 멈칫했는지 알려 주세요. 후기를 쓰면 연료를 받고, 그 연료로 내 서비스의 후기를 부탁할 수 있어요.",
    chips: ["🚀 처음 올리면 후기 3개 바로 부탁", "⛽ 후기 하나에 연료 1개", "👀 보기는 누구나, 후기는 회원만"],
    art: <div className="relative flex h-full items-end justify-center gap-2 px-3 pb-3"><Image src="/space/fx/comet.webp" alt="" width={200} height={200} unoptimized className="absolute left-[8%] top-[4%] h-auto w-[24%] object-contain" /><Image src="/home/rare-089.webp" alt="빈" width={300} height={360} unoptimized className="relative h-auto max-h-[82%] w-[38%] object-contain object-bottom drop-shadow-md" /><Image src="/home/rare-057.webp" alt="베타" width={300} height={360} unoptimized className="relative h-auto max-h-[68%] w-[32%] object-contain object-bottom drop-shadow-md" /></div>,
  },
  {
    // 룸메이트와 팀 통화(GAME-287, 357, 358, 2026-12-31 사용자 「공지와 메인 배너 둘 다」). 월세 반은 HOUSE_RENT의 절반, 통화 10명은 chat-server/call.mjs
    id: "roommate", posted: "2026-12-31", tag: "NEW 룸메이트", title: "룸메이트와 한집에서 함께 살아요", village: true, tone: "bg-[#fdeee4]",
    text: "집주인은 룸메이트를 한 명 초대해서 월세를 반씩 낼 수 있어요. 집이 없어도 친구 집에서 함께 살 수 있어요. 마을 게시판의 「룸메 구해요」에 글을 올려 보세요. 오피스 팀 구역에서는 마이크, 카메라, 화면을 켜고 팀 통화도 할 수 있어요.",
    chips: ["🤝 룸메이트 한 명까지", "👣 한 주에 중세 750개, 판타지 900개씩", "📋 게시판 「룸메 구해요」", "📞 팀 통화 10명까지"],
    art: <div className="flex h-full items-end justify-center px-3 pb-3"><Image src="/home/rare-010.webp" alt="온유" width={240} height={300} unoptimized className="relative z-10 -mr-[7%] h-auto max-h-36 w-[24%] object-contain drop-shadow-md" /><Image src="/space/houses/mhouse-4.webp" alt="함께 사는 집" width={300} height={300} unoptimized className="h-auto min-w-0 w-[50%] object-contain" /><Image src="/home/rare-057.webp" alt="베타" width={240} height={300} unoptimized className="relative z-10 -ml-[7%] h-auto max-h-36 w-[24%] object-contain drop-shadow-md" /></div>,
  },
  {
    // 희귀 캐릭터 스킬(GAME-333, GAME-334, GAME-342, 2026-12-31 사용자 「공지와 메인 배너 둘 다」). 키와 스킬 이름은 lib/space/skills.ts 그대로. 조선 캐릭터는 학생에게 공개하기 전이라 뺀다
    id: "rare-skill", posted: "2026-12-31", tag: "NEW 희귀 스킬", title: "희귀 캐릭터 모두 스킬이 생겼어요", village: true, tone: "bg-[#e6f1ec]",
    text: "희귀 캐릭터를 고르고 마을에서 8번을 눌러 보세요. 가장 가까운 한 사람에게 걸려요. 레벨 업 판을 띄우거나, 친구를 영웅처럼 착지시키거나, 웜홀에 쏙 넣었다 꺼낼 수 있어요.",
    chips: ["퀀트: 아하! 주문", "베타: 레벨 업!", "마루: 영웅 착지", "제로: 마지막 조각", "빈: 웜홀 여행", "온유: 참 잘했어요"],
    art: <div className="flex h-full items-end justify-center gap-1 px-3 pb-4">{[["041", "퀀트", "bulb"], ["057", "베타", "uparrow"], ["060", "마루", "dust"], ["077", "제로", "puzzle"], ["089", "빈", "portal"], ["010", "온유", "stamp"]].map(([n, name, icon]) => <span key={n} className="flex min-w-0 flex-1 flex-col items-center"><Image src={`/space/fx/${icon}.webp`} alt="" width={64} height={64} unoptimized className="mb-1 h-8 w-8 object-contain sm:h-10 sm:w-10" /><Image src={`/home/rare-${n}.webp`} alt={name} width={240} height={300} unoptimized className="h-auto max-h-36 w-full object-contain drop-shadow-md" /></span>)}</div>,
  },
  {
    // 새해 붉은 양(GAME-335). 확률은 DB open_sheep_box, 창(XmasBoxDialog)과 같다. 1월에만 보인다
    id: "sheep2027", posted: "2027-01-01", keep: true, tag: "1월 한정 새해 선물", title: "붉은 양을 잡으면 복주머니가 열려요", village: true, tone: "bg-[#fbe0d8]", when: january2027,
    text: "새해 장식을 단 마을에 붉은 양 떼가 돌아다녀요. 달아나는 양을 쫓아가 잡으면 하루 한 번 복주머니에서 선물이 나와요. 오피스부터 골목 마을까지 80명의 캐릭터를 만날 수 있어요.",
    chips: ["🎉 캐릭터 20%", "👗 의상 10%", "🐾 발자국 40%", "💨 꽝 30%"],
    art: <Image src="/home/sheep2027.webp" alt="청사초롱과 복주머니 나무가 있는 마을 광장을 돌아다니는 붉은 양 떼" width={880} height={478} className="h-full w-full object-cover" />,
  },
  {
    // 전설 전용 스킬(GAME-326, 2026-12-30 사용자 「이대로 만들어」). 키와 스킬 이름은 lib/space/skills.ts 그대로. 도화와 설화는 학생에게 공개하기 전이라 뺀다
    id: "legend-skill", posted: "2026-12-30", tag: "NEW 전설 스킬", title: "전설 캐릭터만 쓰는 스킬이 생겼어요", village: true, tone: "bg-[#fbf0d3]",
    text: "마을에서 8번을 누르면 캐릭터마다 다른 스킬이 나와요. 가까운 사람에게도 효과가 걸려요.",
    chips: ["🕶️ 태오: 모두 선글라스", "⭐ 도하: 오늘의 별점", "🎉 로지: 모두 「샀어요!」", "👑 레오: 내 말을 따라 해요", "🌹 루네: 장미 길과 화관", "🎤 스텔라: 다 같이 춤"],
    art: <div className="flex h-full items-end justify-center gap-1 px-3 pb-4">{[["014", "태오", "🕶️"], ["015", "도하", "⭐"], ["016", "로지", "🎉"], ["030", "레오", "👑"], ["031", "루네", "🌹"], ["032", "스텔라", "🎤"]].map(([n, name, icon]) => <span key={n} className="flex min-w-0 flex-1 flex-col items-center"><span className="text-xl sm:text-2xl" aria-hidden="true">{icon}</span><Image src={`/home/legend-${n}.webp`} alt={name} width={240} height={300} unoptimized className="h-auto max-h-36 w-full object-contain drop-shadow-md" /></span>)}</div>,
  },
  {
    // 신수 각성에 따라 세지는 가호(GAME-303, 2026-12-29 사용자 「신수가 업그레이드 될때 정령 가호도 강화됐으면 좋겠대」 → 12-30 「신수부터 만들어」). 숫자는 lib/space/guide.ts 정령 공방 · DB 가호 함수 그대로
    id: "guardian-blessing", posted: "2026-12-30", tag: "NEW 신수 가호", title: "신수가 각성하면 가호도 세져요", village: true, dark: true, tone: "bg-[#1f2a3a]",
    text: "내 정령과 같은 속성의 신수를 모시고 함께 공부해 보세요. ★2, ★3으로 각성할 때마다 가호가 더 강해져요. 데리고 다니지 않을 때도 그대로 적용되고, 친구에게 나눠 준 가호도 똑같이 세요.",
    chips: ["🌳 나무: 정답마다 발자국 최대 3개 더", "🔥 불: 이동 속도 최대 20% 빠르게", "⚔️ 쇠: 오답 보기 최대 2개 지움", "🎁 하루 3번 나눠 주기"],
    art: <div className="flex h-full items-end justify-center gap-1 px-4 pb-4">{[["baekho", "백호", "w-[24%]"], ["cheongryong", "청룡", "w-[32%]"], ["jujak", "주작", "w-[28%]"]].map(([id, name, w]) => <Image key={id} src={`/media/guardians/pet-stand-${id}.webp`} alt={name} width={320} height={320} unoptimized className={`h-auto ${w} object-contain drop-shadow-lg`} />)}</div>,
  },
  {
    // 사건 파일 공개(GAME-292, 2026-12-28 사용자 「세 개 먼저 공개」). 발자국은 DB case_files.reward(30 · 60 · 100), 메달은 lib/space/caseEngine.ts 그대로
    id: "case-files", posted: "2026-12-28", tag: "NEW 사건 파일", title: "의뢰인의 사건을 맡아 풀어요", village: true, tone: "bg-[#f6efe4]",
    text: "마을 위쪽 「🗂️ 사건」을 누르면 도움이 필요한 의뢰인이 기다려요. 현장에서 증거를 찾고, 사람들 말의 앞뒤를 맞춰 진짜 문제를 밝혀요. 쉬운 맛보기 사건부터 하나씩 열리고, 직무별 사건도 계속 늘어나요.",
    chips: ["🔍 증거 찾기, 심문, 추리", "🧩 스도쿠 같은 쉬어 가는 퍼즐", "👣 사건마다 발자국 30~120개", "🏷️ 사건 칭호"],
    art: <div className="flex h-full items-center justify-center gap-3 px-4">{[["ax00/bg", "-rotate-3"], ["wk01/bg", "rotate-2"], ["ax01/bg-stock", "-rotate-2"]].map(([id, turn]) => <Image key={id} src={`/space/case/${id}.webp`} alt="사건 현장" width={480} height={320} unoptimized className={`h-auto w-[30%] rounded-xl border-4 border-white object-cover shadow-md ${turn}`} />)}</div>,
  },
  {
    // 그림으로 말해요(GAME-253, 2026-12-22 사용자 「그림으로 말해요 게임 개발해보자 … 어느 존에서든 가능하게」). 숫자는 chat-server/draw.mjs · DB draw_reward 그대로
    id: "draw-game", posted: "2026-12-22", tag: "NEW 그림으로 말해요", title: "그림 그리고 맞히는 게임이 생겼어요", village: true, tone: "bg-[#eef3fb]",
    text: "위쪽 「🎮 게임」에서 어느 존에서든 열어요. 한 명씩 돌아가며 제시어를 그리고 나머지는 채팅으로 맞혀요. 10문제가 끝나면 1~3등은 발자국을 받고, 꼴등은 모두가 얼굴에 낙서해서 6시간 동안 그대로 다녀요. 숨바꼭질도 이제 어느 존에서든 참가해요.",
    chips: ["🎨 3~8명, 10문제", "🐾 1등 30개, 2등 20개, 3등 10개", "😵 꼴등은 얼굴 낙서 6시간", "🙈 숨바꼭질도 어느 존에서든"],
    art: <div className="grid h-full place-items-center text-[88px] leading-none" aria-hidden="true">🎨🖍️</div>,
  },
  {
    // 크리에이터 스튜디오 공개(GAME-250, 2026-12-22 사용자 「이제 오픈해, 판타지 모험대 기본캐 다 모은 사람들한테」). 조건은 lib/characters/model.ts 컬렉션 규칙 · DB creator_open_for_me,
    // 레벨 캐릭터는 DB claim_level_characters(Lv.55~114), 꾸미기 59개는 lib/space/decoList.ts, 2배는 DB studio_creator_bonus 그대로
    id: "creator-open", posted: "2026-12-22", tag: "NEW 크리에이터 스튜디오", title: "크리에이터 스튜디오가 열렸어요", village: true, tone: "bg-[#fdf0f3]",
    text: "판타지 모험대 기본 캐릭터 8명을 모두 모으면 마을 동쪽 끝 아치로 스튜디오에 들어가요. 오늘 촬영, 편집실, 녹음, 인터뷰, 매니저 데스크에서 취업 준비 문제를 풀고, 분장실에서 스티커로 얼굴을 꾸며요. 이제 레벨이 오르면 판타지, 크리에이터 캐릭터도 받아요.",
    chips: ["🎬 판타지 기본 8명이면 입장", "⭐ 레벨로 캐릭터 33~64", "🎥 크리에이터 캐릭터면 발자국 2배", "✨ 얼굴 꾸미기 59가지"],
    art: <div className="flex h-full items-end justify-center gap-2 px-4 pb-3">{["ear-cat", "hat-crown", "star", "stache-curl"].map((id) => <Image key={id} src={`/space/deco/${id}.webp`} alt="얼굴 꾸미기 스티커" width={160} height={160} unoptimized className="h-auto w-1/5 max-w-[120px] object-contain drop-shadow" />)}</div>,
  },
  {
    // 집 방 나누기 · 프린세스 세트 · 화장실 · 주방(GAME-212, 2026-12-21 사용자 「지금 올려」). 숫자는 lib/space/houseRoom.ts · furniture.ts 그대로(세트 9개 × 50개 · 3등급부터 방이 나뉨)
    id: "house-rooms", posted: "2026-12-21", tag: "NEW 공주방", title: "집이 커지면 방이 나뉘어요", village: true, tone: "bg-[#f6eefa]",
    text: "등급을 올리면 침실, 거실, 주방, 화장실로 방이 나뉘어요. 반짝이는 프린세스 세트가 새로 나왔고, 세트마다 욕조, 세면대, 아일랜드 조리대와 친구 방석, 큰 둥지까지 50가지로 늘었어요.",
    chips: ["🏠 등급별 방 구조", "👑 프린세스 세트", "🛁 화장실, 주방 가구", "🐉 친구 방석, 큰 둥지"],
    art: <div className="flex h-full items-end justify-center gap-2 px-4 pb-3">{["sr-bed", "sr-garland", "sr-bathtub", "sr-nest"].map((id) => <Image key={id} src={`/space/furniture/${id}.webp`} alt="프린세스 세트 가구" width={300} height={300} unoptimized className="h-auto min-w-0 object-contain" style={{ width: "22%" }} />)}</div>,
  },
  {
    // 세트 가구 · 모델하우스(GAME-212 · 225, 2026-12-20 사용자 「올려」). 숫자는 lib/space/furniture.ts 그대로(세트 8개 × 40개 · 바닥 · 벽지 14종 · 세트 칭호)
    id: "furniture-sets", posted: "2026-12-20", tag: "NEW 세트 가구", title: "세트 가구로 집을 한 벌로 꾸며요", village: true, tone: "bg-[#eef3e2]",
    text: "화이트 우드, 핑크 드림, 중세 성, 요정 숲, 바닷가 마린, 우주 별빛, 카페 레트로, 다다미 세트가 있어요. 세트마다 침대부터 벽난로, 식탁, 커튼 창문까지 40가지가 같은 무늬로 맞춰져 있어요. 세트와 짝인 바닥, 벽지도 생겼고, 한 세트를 다 모으면 세트 칭호를 받아요. 빈 집에 들어가면 세트로 꾸민 모델하우스를 구경할 수 있어요.",
    chips: ["🛋️ 세트 8개, 40가지씩", "🎨 짝 바닥, 벽지", "🏅 다 모으면 세트 칭호", "🏡 빈 집은 모델하우스"],
    art: <div className="flex h-full items-end justify-center gap-2 px-4 pb-3">{["sf-sofa", "sp-bed", "sc-fireplace", "sm-armchair"].map((id) => <Image key={id} src={`/space/furniture/${id}.webp`} alt="세트 가구" width={300} height={300} unoptimized className="h-auto min-w-0 object-contain" style={{ width: "22%" }} />)}</div>,
  },
  {
    // 빈 집 분양(GAME-211, 2026-12-17 사용자 「올려」). 숫자는 lib/space/houses.ts 그대로(월세 중세 1,500 · 판타지 1,800 / 등급 5단계 / 마당 3등급부터 / 인사말 30자)
    id: "house", posted: "2026-12-17", tag: "NEW 내 집", title: "마을에 내 집이 생겨요", village: true, tone: "bg-[#f3ead9]",
    text: "중세 왕국과 판타지 모험대의 빈 집에 「입주자 구함」 팻말이 섰어요. 발자국으로 한 주씩 빌리면 문패에 내 이름이 걸리고, 등급을 올리면 집이 커져요. 문 앞에 가면 집 안으로 들어가고, 등급이 오를수록 방이 넓어져요. 집 안은 가구 430가지와 바닥, 벽지로 꾸밀 수 있고, 책상 위에 모니터, 화분 같은 작은 물건도 올릴 수 있고, 산 가구는 집을 비워도 내 것으로 남아요. 집 출입은 누구나, 나만, 초대받은 사람만 중에 고를 수 있어요. 3등급부터는 마당에 내 드래곤과 신수를 둘 수 있어요. 월세는 한 주마다 자동으로 빠지고, 모자라면 집이 바로 비워지니 발자국을 챙겨 두세요.",
    chips: ["🏠 한 주 월세 중세 1,500개, 판타지 1,800개", "⬆️ 등급 5단계, 3등급부터 마당", "💬 문패 아래 한 줄 인사말", "🚪 출입: 누구나, 나만, 초대"],
    art: <div className="flex h-full items-end justify-center gap-2 px-4 pb-3">{[1, 3, 5].map((g) => <Image key={g} src={`/space/houses/mhouse-${g}.webp`} alt={`중세 왕국 ${g}등급 집`} width={300} height={300} unoptimized className="h-auto min-w-0 object-contain" style={{ width: `${22 + g * 4}%` }} />)}</div>,
  },
  {
    // 방명록 · 좋아요 · 댓글(GAME-210, 2026-12-17 사용자 「올려」). 숫자는 lib/space/guestbook 그대로(방명록 100자·하루 10개 · 댓글 100자·하루 30개 · 신고 3번 숨김)
    id: "guestbook", posted: "2026-12-17", tag: "NEW 방명록", title: "마을에 한 줄 남기고, 좋아요와 댓글을 나눠요", village: true, tone: "bg-[#faf1e4]",
    text: "마을 게시판에 「✍️ 방명록」 탭이 생겼어요. 누구나 한 줄을 남길 수 있고, 방명록 글과 사진관 사진에 서로 좋아요와 댓글을 달 수 있어요. 불편한 글은 신고할 수 있고, 신고가 3번 쌓이면 저절로 숨겨져요.",
    chips: ["✍️ 방명록: 한 줄 100자, 하루 10개", "❤️ 좋아요: 한 사람 한 번", "💬 댓글: 100자, 하루 30개"],
    art: <div className="flex h-full items-center justify-center gap-3"><span aria-hidden="true" className="text-[80px] leading-none">✍️</span><span aria-hidden="true" className="text-[96px] leading-none motion-safe:animate-bounce">❤️</span><span aria-hidden="true" className="text-[80px] leading-none">💬</span></div>,
  },
  {
    // 마을 칭호(GAME-213, 2026-12-17 사용자 「올려」). 숫자는 lib/space/titles.ts 그대로(지금 보이는 칭호 322개 · 등급 일반 · 희귀 · 전설)
    id: "titles", posted: "2026-12-17", tag: "NEW 칭호", title: "이름표 위에 칭호를 달아요", village: true, tone: "bg-[#f8edc9]",
    text: "퀴즈, 대결, 출석, 집중, 배움 오솔길, 경주처럼 마을에서 한 일이 쌓이면 칭호를 얻어요. 마을 「내 모습」의 칭호 칸에서 모은 칭호와 남은 조건을 보고, 누르면 바로 이름표 위 리본으로 달려요.",
    chips: ["🎀 칭호 322개", "👀 「내 모습」에서 모아 보기", "⚡ 누르면 바로 갈아 끼우기"],
    art: <div className="flex h-full items-center justify-center gap-3"><span aria-hidden="true" className="text-[80px] leading-none">🎓</span><span aria-hidden="true" className="text-[96px] leading-none motion-safe:animate-bounce">🎀</span><span aria-hidden="true" className="text-[80px] leading-none">🏆</span></div>,
  },
  {
    // 팀 대결(GAME-206, 2026-12-17 사용자 「만들어」). 숫자는 DB 함수 team_duel 그대로(걸기 1·2·5·10 · 퀴즈 5문제 3점 먼저 · 타격 15초)
    id: "team-duel", posted: "2026-12-17", tag: "NEW 팀 대결", title: "다른 팀과 발자국을 걸고 겨뤄요", village: true, tone: "bg-[#f3e4dc]",
    text: "마을에서 다른 팀 사람의 캐릭터를 누르고 「⚔️ 팀 대결」에서 퀴즈나 타격을 골라 신청해요. 상대 팀이 받으면 40초 동안 참가할 사람이 모이고, 참가한 사람이 각자 같은 발자국을 걸어요. 진 팀이 건 발자국은 이긴 팀 참가자가 똑같이 나눠요.",
    chips: ["🧠 퀴즈: 5문제, 3점 먼저", "🥊 타격: 15초 동안 6번으로", "🐾 한 사람 1개, 2개, 5개, 10개"],
    art: <div className="flex h-full items-center justify-center gap-3"><span aria-hidden="true" className="text-[80px] leading-none">🧠</span><span aria-hidden="true" className="text-[96px] leading-none motion-safe:animate-bounce">⚔️</span><span aria-hidden="true" className="text-[80px] leading-none">🥊</span></div>,
  },
  {
    // 1월 의상 인기투표 결과(GAME-205, 2026-12-17 사용자 「배너도 넣어」). 숫자는 DB 그대로(costume_releases sheep2027: 발자국 100 · 공개 2027-01-01, 선물은 open_sheep_vote_letter). 붉은 양 그림은 1월 1일 전 비공개라 그림 대신 이모지
    id: "sheep-vote", posted: "2026-12-17", tag: "NEW 의상 투표 결과", title: "1월 의상 인기투표 결과가 나왔어요", href: "/me/characters", tone: "bg-[#fbe6e1]",
    text: "1~3위만이 아니라 표를 받은 7명(별이, 이현, 토리, 현, 대시, 유안, 루네)의 붉은 양 의상을 만들어요. 1월 1일부터 발자국 상점에서 그 캐릭터를 가진 사람이 살 수 있고, 투표해 준 분께는 투표한 캐릭터의 의상을 쪽지로 선물해요.",
    chips: ["🗳️ 표 받은 7명 모두 제작", "🐾 1월 1일부터 발자국 100", "🎁 투표한 분께 의상 선물"],
    art: <div className="flex h-full items-center justify-center gap-3"><span aria-hidden="true" className="text-[96px] leading-none motion-safe:animate-bounce">🗳️</span><span aria-hidden="true" className="text-[80px] leading-none">🐑</span></div>,
  },
  {
    // 중세 왕국 드래곤 경마장(GAME-202, 2026-12-16 사용자 「공지·배너 올려」). 숫자는 DB 함수 dragon_race 그대로(5분마다 · 여섯 마리 · 10개부터 · 배당 1.5~9배). 그림은 경기장 건물 그대로
    id: "race", posted: "2026-12-16", tag: "NEW 드래곤 경마장", title: "드래곤 경마장이 열렸어요", village: true, tone: "bg-[#f6ecd2]",
    text: "중세 왕국 시장 옆에 경마장이 생겼어요. 5분마다 드래곤 여섯 마리가 달려요. 1등 할 드래곤에게 발자국을 걸고, 맞히면 건 만큼 × 배당을 받아요. 틀리면 건 발자국을 잃어요.",
    chips: ["🐉 5분마다 한 판", "👣 10개부터 가진 만큼", "🏆 배당 1.5~9배"],
    art: <div className="flex h-full items-center justify-center" aria-hidden="true"><Image src="/space/racecourse.webp" alt="" width={960} height={729} className="h-[86%] w-auto object-contain" /></div>,
  },
  {
    // 배움 오솔길 공개(NOTI-01, 2026-12-16 사용자 「배움 오솔길 오픈한것도 공지랑 배너에 띄워주고」). 새 화면 문구라 이모지 없이, 그림은 오솔길 띠 그림(Codex) 그대로
    id: "trail", posted: "2026-12-16", tag: "NEW 배움 오솔길", title: "배움 오솔길이 열렸어요", href: "/practice", tone: "bg-[#eef3e2]",
    text: "읽기 자료를 읽고 문제를 차례로 풀면서 발자국을 모아요. 파이썬 기초와 「프롬프트 설계 기초」, 「검증과 구조화 출력」, 「RAG 기초」, 「보안과 명세」 과목이 열려 있어요. 위쪽 「배움 오솔길」 탭에서 시작해요.",
    chips: ["읽기 자료 → 문제 차례로", "틀린 문제는 오답 노트에", "집중 타이머 함께"],
    art: <div className="relative h-full w-full" aria-hidden="true"><Image src="/ui/trail/meadow.webp" alt="" width={1400} height={788} className="h-full w-full object-cover" /><div className="absolute inset-0 flex items-end justify-center gap-[5%] pb-[10%]"><Image src="/ui/trail/foot.webp" alt="" width={51} height={96} className="h-[22%] w-auto -rotate-12 opacity-80" /><Image src="/ui/trail/foot.webp" alt="" width={51} height={96} className="mb-[4%] h-[22%] w-auto rotate-12 opacity-80" /><Image src="/ui/trail/sign.webp" alt="" width={115} height={120} className="h-[46%] w-auto" /><Image src="/ui/trail/flag.webp" alt="" width={108} height={140} className="mb-[6%] h-[50%] w-auto" /></div></div>,
  },
  {
    // 마을 숨바꼭질(GAME-189, 2026-12-15). 숫자는 chat-server/hide.mjs 그대로(3~12명 · 모으기 20초 · 숨기 30초 · 찾기 3분)
    id: "hide", posted: "2026-12-15", tag: "NEW 숨바꼭질", title: "어느 존에서든 숨바꼭질을 해요", village: true, tone: "bg-[#e4ecdf]",
    text: "위쪽 「🎮 게임」에서 숨바꼭질을 열면 지금 있는 존에서 3명부터 시작돼요. 참가한 사람은 모두 그 존으로 모여요. 숨는 사람은 30초 동안 이름표가 사라진 채로 숨고, 술래는 3분 동안 돌아다니며 6번(🥊)으로 쳐서 찾아요.",
    chips: ["🙈 숨는 사람은 이름표가 안 보여요", "🔦 술래는 6번으로 찾기", "👥 3~12명, 찾기 3분"],
    art: <div className="flex h-full items-center justify-center gap-3"><span aria-hidden="true" className="text-[96px] leading-none motion-safe:animate-bounce">🙈</span><span aria-hidden="true" className="text-[80px] leading-none">🔦</span></div>,
  },
  {
    // 발자국 상점에 판타지 모험대 캐릭터(GAME-181, 2026-12-14). 숫자는 DB 그대로(character_sale 33~48: 200 · 500 · 1500, 중세 왕국을 연 사람만 202612140260)
    id: "fantasy-sale", posted: "2026-12-14", tag: "NEW 발자국 상점", title: "상점에서 판타지 모험대 캐릭터를 데려와요", village: true, tone: "bg-[#e3efe6]",
    text: "중세 왕국을 연 사람은 발자국 상점 「캐릭터」 칸에서 판타지 모험대 캐릭터를 데려올 수 있어요. 한 명만 데려와도 판타지 모험대 존이 열려요.",
    chips: ["🏰 중세 왕국을 열면 진열", "🐾 기본 200, 희귀 500, 전설 1500", "🗺️ 한 명만 있어도 판타지 입장"],
    art: <div className="flex h-full items-center justify-center gap-3"><span aria-hidden="true" className="text-[96px] leading-none motion-safe:animate-bounce">🛒</span><span aria-hidden="true" className="text-[80px] leading-none">🧙</span></div>,
  },
  {
    // 드래곤 모습 고르기(GAME-180, 2026-12-14). 자란 단계까지의 모습 중 하나로 데리고 다닌다(DB user_pets.look 202612140250)
    id: "dragon-look", posted: "2026-12-14", tag: "NEW 드래곤 모습", title: "다 큰 드래곤을 아기 모습으로도 데리고 다녀요", village: true, tone: "bg-[#f6e3dd]",
    text: "마을 아래 「👕 내 모습」의 드래곤 칸에서 지금까지 자란 모습 중 하나를 골라 저장해요. 언제든 다시 바꿀 수 있고, 키운 단계는 그대로예요. 아기, 꼬마, 청소년 모습일 때는 탈 수 없어요.",
    chips: ["🐉 자란 모습 중에서 고르기", "🔁 언제든 바꾸기", "🍼 키운 단계는 그대로"],
    art: <div className="flex h-full items-end justify-center gap-[6%] px-4 pb-3" aria-hidden="true"><Image src="/home/dragon3.webp" alt="" width={280} height={410} className="min-w-0 max-w-[34%] object-contain object-bottom" style={{ height: "92%" }} /><span className="self-center text-[44px] leading-none">⇄</span><Image src="/home/dragon0.webp" alt="" width={280} height={410} className="min-w-0 max-w-[24%] object-contain object-bottom" style={{ height: "46%" }} /></div>,
  },
  {
    // 마을 팀 · 팀 의뢰 · 팀 텔레파시(GAME-167, 2026-12-14). 숫자는 DB 그대로(팀 10명 202612140210 · 의뢰 30 · 모두 +50 202612140220 · 텔레파시 하루 3판 202612140230)
    id: "team", posted: "2026-12-14", tag: "NEW 팀", title: "친구와 팀을 맺고 팀 의뢰를 해요", village: true, tone: "bg-[#e6eefb]",
    text: "마을에서 친구를 눌러 「👥 팀 초대」를 보내요. 팀이 생기면 의뢰판에 「👥 팀 의뢰」가 열리고, 매주 3개를 팀원 기록을 합쳐서 끝내요. 판타지 모험대 작전본부 의자에 앉으면 팀원을 부르고 「🔮 팀 텔레파시」도 할 수 있어요.",
    chips: ["👥 팀은 10명까지", "📜 매주 팀 의뢰 3개, 의뢰마다 🐾 30", "🔮 텔레파시 발자국 하루 5판"],
    art: <div className="flex h-full items-center justify-center gap-3"><span aria-hidden="true" className="text-[96px] leading-none motion-safe:animate-bounce">👥</span><span aria-hidden="true" className="text-[80px] leading-none">🔮</span></div>,
  },
  {
    // 판타지 모험대 공개 + 날개(GAME-178·179, 2026-12-14). 숫자는 DB 그대로(fantasy_open_for_me: 중세 기본 8명 또는 판타지 캐릭터 1명 · buy_wing 발자국 500)
    id: "fantasy-wings", posted: "2026-12-14", tag: "NEW 판타지 모험대", title: "판타지 모험대가 열렸어요, 날개를 달고 날아 봐요", village: true, tone: "bg-[#e9e4f7]",
    text: "중세 왕국 기본 캐릭터 8명을 모두 모았거나 판타지 캐릭터가 있으면 중세 왕국 아래 나무 아치로 판타지 모험대에 들어가요. 숲의 「루루의 날개 상점」에서 발자국 500으로 날개를 사서 달면 어느 존에서나 Z로 날아요.",
    chips: ["🗺️ 중세 기본 8명 모으면 입장", "🪽 날개 발자국 500", "⌨️ Z로 이륙, 착지"],
    art: <div className="flex h-full items-center justify-center gap-2" aria-hidden="true">{["sun-feather", "firefly", "crescent"].map((k) => <Image key={k} src={`/test-wings/${k}-open.webp`} alt="" width={180} height={64} unoptimized className="h-auto w-[30%] max-w-[180px] motion-safe:animate-bounce" />)}</div>,
  },
  {
    // 마을 7번 춤(GAME-161, 2026-12-11). 캐릭터·의상마다 성격에 맞는 4박자 춤. 걷거나 앉으면 멈춘다
    id: "dance", posted: "2026-12-11", tag: "NEW 춤추기", title: "마을에서 7번을 누르면 춤을 춰요", village: true, tone: "bg-[#fbe9ef]",
    text: "마을에서 키보드 7번이나 아래 💃 버튼을 누르면 내 캐릭터가 춤을 춰요. 캐릭터마다 성격에 맞는 춤이 다르고, 입은 옷 그대로 춰요. 한 번 더 누르거나 움직이면 멈춰요.",
    chips: ["⌨️ 7번 키나 💃 버튼", "🎭 캐릭터마다 다른 춤", "👕 입은 옷 그대로"],
    art: <div className="flex h-full items-end justify-center gap-1 pb-4" aria-hidden="true">{["007", "030", "097", "011"].map((k) => <Image key={k} src={`/home/dance-${k}.webp`} alt="" width={150} height={150} unoptimized className="h-auto w-[22%] max-w-[150px]" />)}</div>,
  },
  {
    // 내 옆으로 부르기(GAME-158, 2026-12-11). 숫자는 chat-server/space.mjs 그대로(답 기다리기 1분)
    id: "summon", posted: "2026-12-11", tag: "NEW 친구 부르기", title: "친구를 내 옆으로 불러요", village: true, tone: "bg-[#e8f1e1]",
    text: "마을에서 친구를 눌러 「📣 내 옆으로 부르기」를 고르면 친구에게 부르기 카드가 떠요. 친구가 「수락」을 누르면 내 옆으로 바로 와요.",
    chips: ["📣 친구 카드에서 부르기", "🙋 수락해야 와요", "⏱️ 1분 안에 답하기"],
    art: <div className="flex h-full items-center justify-center gap-3"><span aria-hidden="true" className="text-[96px] leading-none motion-safe:animate-bounce">📣</span><span aria-hidden="true" className="text-[80px] leading-none">🙋</span></div>,
  },
  {
    // 맞짱 타격 대결(GAME-103, 2026-12-07). 판정은 마을 서버, 정산은 DB duel_strike_settle. 대결왕에는 퀴즈만
    id: "strike", posted: "2026-12-07", tag: "NEW 맞짱", title: "10초 동안 더 많이 때리면 이겨요", village: true, tone: "bg-[#fdecd8]",
    text: "마을에서 친구를 눌러 「⚔️ 대결」 → 「🥊 타격」을 고르면 맞짱이 시작돼요. 10초 동안 6번(🥊)으로 상대를 치고, 움직여서 피하세요. 발자국을 걸고 겨뤄요(대결왕 순위는 퀴즈 대결만).",
    chips: ["🥊 6번으로 치기", "🏃 움직여서 피하기", "🐾 발자국 1개, 2개, 5개 걸기"],
    art: <div className="flex h-full items-center justify-center gap-3"><span aria-hidden="true" className="text-[88px] leading-none motion-safe:animate-bounce">🥊</span><span aria-hidden="true" className="text-[56px] font-black leading-none text-[#d97a00]">VS</span><span aria-hidden="true" className="text-[88px] leading-none">🥊</span></div>,
  },
  {
    // 오피스 팀 방 잠그기·팀 화면 공유(GAME-101, 2026-12-07). 숫자는 chat-server/team.mjs 그대로(보는 사람 6명)
    id: "teamroom", posted: "2026-12-07", tag: "NEW 오피스 팀플", title: "팀 방을 잠그고 화면을 같이 봐요", village: true, tone: "bg-[#e6eef6]",
    text: "오피스 팀 구역 안에서 「🔒 잠그기」를 누르면 지금 있는 팀원만 드나들어요. 「🖥️ 화면 공유」로 내 화면을 같은 팀 구역 사람에게 보여 줄 수 있어요(PC에서).",
    chips: ["🔒 팀원만 들어와요", "🖥️ 같은 구역에만 공유", "👀 6명까지 보기"],
    art: <div className="flex h-full items-center justify-center gap-2"><span aria-hidden="true" className="text-[96px] leading-none">🖥️</span><span aria-hidden="true" className="text-[72px] leading-none motion-safe:animate-bounce">🔒</span></div>,
  },
  {
    // 오늘의 의뢰판(GAME-99, 2026-12-06). 보상은 DB claim_guild_quest 그대로(의뢰마다 15, 셋 다 20 더)
    id: "quest", posted: "2026-12-06", tag: "NEW 오늘의 의뢰판", title: "매일 바뀌는 오늘의 의뢰 3개", village: true, tone: "bg-[#f3ead6]",
    text: "마을 집중 자습관 왼쪽에 의뢰판이 생겼어요. 매일 의뢰 3개가 바뀌고, 다 한 의뢰는 「보상 받기」를 눌러 발자국을 받아요. 셋 다 끝내면 보너스도 있어요.",
    chips: ["📜 매일 새 의뢰 3개", "🐾 의뢰마다 발자국 15", "🎉 셋 다 하면 20 더"],
    art: <div className="flex h-full items-center justify-center py-3"><Image src="/home/questboard.webp" alt="마을 의뢰판" width={420} height={350} className="h-full max-h-[240px] w-auto object-contain" /></div>,
  },
  {
    // 희귀·전설 캐릭터 티 나게(GAME-94, 2026-12-06). 확률은 선물상자 규칙 그대로(전설 5%)
    id: "grade", posted: "2026-12-06", tag: "NEW 희귀와 전설 캐릭터", title: "희귀와 전설 캐릭터는 이름표부터 달라요", village: true, tone: "bg-[#fff6d8]",
    text: "희귀 캐릭터는 은색, 전설 캐릭터는 금색 이름표 테두리가 생겨요. 전설은 걸을 때 발밑이 반짝이고, 선물상자에서 새로 뽑으면 마을 전체에 축하가 떠요.",
    chips: ["🥈 희귀는 은색 테두리", "🥇 전설은 금색 테두리", "🎉 전설 뽑기 축하"],
    art: <div className="flex h-full flex-col items-center justify-center gap-4 py-6" aria-hidden="true">
      <span className="rounded-full border-2 border-[#a9b3bf] bg-white px-5 py-1.5 text-lg font-bold shadow-[0_0_0_1px_#ffffffb0,0_1px_4px_#6b778440]">희귀 캐릭터</span>
      <span className="rounded-full border-2 border-[#d9a520] bg-white px-5 py-1.5 text-xl font-bold shadow-[0_0_0_1px_#fff6d8,0_0_10px_#f0c43a99]">전설 캐릭터</span>
    </div>,
  },
  {
    // 마을 사진관(GAME-93, 2026-12-05)
    id: "photos", posted: "2026-12-05", tag: "NEW 마을 사진관", title: "찰칵! 마을 사진을 찍어 걸어 두세요", village: true, tone: "bg-cream",
    text: "마을 아래 📷 단추로 지금 화면을 찍고, 도서관 앞 마을 사진관에 올려요. 친구들과 함께 집중한 순간을 남겨 보세요.",
    chips: ["📷 화면 그대로 찍기", "🖼️ 광장 마을 사진관", "💾 내 기기에 저장"],
    art: <div className="flex h-full items-center justify-center py-3"><Image src="/home/gallery.webp" alt="사진이 걸린 마을 사진관" width={349} height={360} className="h-full max-h-[260px] w-auto object-contain" /></div>,
  },
  {
    id: "fortune", posted: "2026-12-05", tag: "NEW 소원 분수 오늘의 운세", title: "분수에 동전을 던지면 오늘의 운세가!", village: true, tone: "bg-[#dcefee]",
    text: "마을 광장 아래 소원 분수를 눌러 보세요. 별점과 한마디, 공부 운, 행운의 색, 숫자, 장소까지 알려 줘요. 운세는 하루에 한 번 바뀌어요.",
    chips: ["⛲ 광장 아래 분수", "⭐ 별점 1~5", "🍀 행운의 색, 숫자, 장소"],
    art: <div className="flex h-full items-center justify-center py-3"><Image src="/media/fountain-coin-end.jpg" alt="분수에 동전이 떨어진 모습" width={480} height={480} className="h-full max-h-[260px] w-auto rounded-3xl object-cover shadow-[0_6px_24px_#0002]" /></div>,
  },
  {
    id: "focus", posted: "2026-12-05", tag: "NEW 명예의 전당 집중왕", title: "이번 달 가장 오래 집중한 사람은?", village: true, tone: "bg-mocha-tint",
    text: "마을에서 「📖 집중하기」로 집중한 시간이 쌓여요. 매달 집중왕 1위는 발자국 1,000, 2위 500, 3위 300을 다음 달 1일에 받아요. 광장 게시판에서 순위를 볼 수 있어요.",
    chips: ["⏱️ 집중한 시간(분)", "🏆 1위 1,000개, 2위 500개, 3위 300개", "📋 게시판 상위 3명"],
    art: <div className="flex h-full items-center justify-center gap-2"><span aria-hidden="true" className="text-[110px] leading-none">🏆</span><span aria-hidden="true" className="text-[72px] leading-none motion-safe:animate-bounce">⏱️</span></div>,
  },
  {
    id: "train", posted: "2026-12-05", tag: "NEW 중세 훈련장", title: "파이썬을 단계별로 훈련해요", village: true, tone: "bg-cream",
    text: "중세 왕국 훈련장에서 빈칸 채우기 → 한 줄 쓰기 → 코드 전부 쓰기 순서로 풀어요. 앞 단계를 풀면 다음 단계가 열리고, 단계가 높을수록 발자국을 더 받아요.",
    chips: ["✏️ 빈칸 +2", "📝 한 줄 +4", "💻 코드 전부 +8"],
    art: <div className="flex h-full items-end justify-center gap-6 pb-6"><Image src="/home/dummy.webp" alt="훈련장 허수아비" width={136} height={200} className="h-[62%] w-auto object-contain" /><Image src="/home/target.webp" alt="" width={220} height={156} className="h-[44%] w-auto object-contain" /></div>,
  },
  {
    id: "ox", posted: "2026-12-05", tag: "NEW 중세 왕국 OX 퀴즈존", title: "왕좌에 앉으면 5분 동안 왕이 돼요", village: true, tone: "bg-[#fff1cf]",
    text: "왕이 된 사람은 OX 문제를 낼 수 있어요. 다른 사람들은 O 또는 X 칸으로 달려가 답하고, 맞히면 발자국 2개를 받아요.",
    chips: ["👑 왕은 5분", "⭕❌ 칸으로 이동", "🐾 맞히면 +2"],
    art: <div className="flex h-full flex-col items-center justify-center"><Image src="/home/crown.webp" alt="" width={176} height={116} className="h-auto w-[90px] object-contain motion-safe:animate-bounce" /><Image src="/home/throne.webp" alt="중세 왕국의 왕좌" width={235} height={320} className="h-[62%] w-auto object-contain" /></div>,
  },
  {
    id: "dragon", posted: "2026-12-05", tag: "NEW 용 둥지 아기 드래곤", title: "아기 드래곤을 키워서 타고 다녀요", village: true, tone: "bg-[#f6e3dd]",
    text: "중세 왕국 용 둥지에서 드래곤 알을 데려오세요(발자국 1,500). 영양제를 먹이면 아기 → 꼬마 → 청소년 → 성인으로 자라고, 다 자라면 등에 타고 다닐 수 있어요.",
    chips: ["🥚 알 1,500", "🍼 영양제 500", "🐉 4단계 성장", "🏇 성인은 타기"],
    art: <div className="flex h-full items-end justify-center gap-[2%] px-4 pb-3">{[0, 1, 2, 3].map((i) => <Image key={i} src={`/home/dragon${i}.webp`} alt={i === 3 ? "아기부터 성인까지 자라는 드래곤" : ""} width={280} height={410} className="min-w-0 max-w-[24%] object-contain object-bottom" style={{ height: `${46 + i * 14}%` }} />)}</div>,
  },
  {
    id: "medieval", posted: "2026-12-05", tag: "NEW 중세 왕국 존", title: "중세 왕국 존이 열렸어요", village: true, tone: "bg-gardenia",
    text: "중세 왕국 컬렉션 캐릭터가 있으면 마을 아래 문으로 들어갈 수 있어요. 성, 왕립 도서관, 훈련장, 시장, 용 둥지를 둘러보세요.",
    chips: ["🏰 성과 왕좌", "📚 왕립 도서관", "🗡️ 훈련장", "🐉 용 둥지"],
    art: <div className="flex h-full items-end justify-center pb-2"><Image src="/home/castle.webp" alt="중세 왕국의 성" width={440} height={434} className="h-[88%] w-auto object-contain" /><Image src="/home/knight.webp" alt="" width={245} height={300} className="-ml-10 h-[48%] w-auto object-contain" /></div>,
  },
  {
    id: "lunch", posted: "2026-12-03", tag: "NEW 오피스 점심 룰렛", title: "오늘 점심 뭐 먹지? 룰렛에 맡겨요", village: true, tone: "bg-[#fff1cf]",
    text: "오피스 룰렛 앞에서 E를 누르면 메뉴 37가지 중 하나를 추천해요. 지금 있는 동네를 적으면 근처 밥집도 지도에서 바로 찾아요.",
    chips: ["🎡 메뉴 37가지", "📍 근처 밥집 찾기", "💬 오피스 사람들과 공유"],
    art: <div className="flex h-full items-center justify-center py-3"><Image src="/home/roulette.webp" alt="음식 아이콘이 그려진 점심 메뉴 룰렛판" width={359} height={420} className="h-full max-h-[280px] w-auto object-contain" /></div>,
  },
  {
    id: "office", posted: "2026-12-03", tag: "NEW 마을 오피스", title: "팀끼리 모이는 오피스가 열렸어요", village: true, tone: "bg-cream",
    text: "팀 구역 안에서 한 말은 우리 팀에게만, 복도에서 한 말은 오피스 모두에게 보여요. 팀 이름을 바꾸고, 회의실에 모이고, 미니맵으로 길을 찾아요. 오피스 컬렉션 캐릭터가 있으면 들어갈 수 있어요.",
    chips: ["👥 팀 구역 11개", "✏️ 팀 이름 바꾸기", "🚪 자동문 게이트", "🗺️ 오피스 미니맵"],
    art: <Image src="/home/office.webp" alt="팀 책상, 점심 룰렛, 회의실이 있는 마을 오피스" width={880} height={563} className="h-full w-full object-cover" />,
  },
  {
    id: "village", posted: "2026-12-02", keep: true, tag: "같이 공부하기 마을", title: "내 캐릭터로 모여서 같이 공부해요", village: true, dark: true, tone: "bg-mocha-deep",
    text: "광장에서 친구들과 이야기하고, 벤치나 책상에 앉아 25분 같이 집중해요.",
    chips: ["🪑 같이 집중", "🐶 강아지 퀴즈", "⚔️ 퀴즈 대결", "✨ 꼬마 AI"],
    art: <Image src="/home/village.webp" alt="크리스마스 트리가 있는 마을 광장에 캐릭터와 강아지가 있는 모습" width={880} height={496} priority className="h-full w-full object-cover" />,
  },
  {
    // 12월에 첫 알을 연 회원에게 그 캐릭터의 크리스마스 의상을 준다(DB xmas2026_mine, 2026-12-01 사용자 결정)
    id: "xmas", posted: "2026-12-02", keep: true, tag: "12월 한정 크리스마스 의상 선물", title: "12월에 첫 캐릭터를 만나면 크리스마스 옷까지!", village: true, tone: "bg-[#f6e3dd]", when: december2026,
    text: "12월 31일까지 마이페이지에서 첫 캐릭터 알을 열면, 그 캐릭터의 크리스마스 의상을 선물로 드려요. 옷장에서 갈아입고 마을을 걸어 보세요.",
    chips: ["🎄 12월 31일까지", "🎁 첫 알 캐릭터 의상", "👗 옷장에서 갈아입기"],
    art: <div className="flex h-full items-end justify-center px-4 pb-2"><Image src="/home/xmas2.webp" alt="" width={360} height={360} className="h-auto max-h-[72%] w-[30%] max-w-[190px] object-contain" /><Image src="/home/xmas1.webp" alt="크리스마스 의상을 입은 캐릭터들" width={360} height={360} className="-mx-[3%] h-auto max-h-[92%] w-[40%] max-w-[260px] object-contain" /><Image src="/home/xmas3.webp" alt="" width={360} height={360} className="h-auto max-h-[72%] w-[30%] max-w-[190px] object-contain" /></div>,
  },
  {
    id: "box", posted: "2026-12-02", keep: true, tag: "12월 한정 매일 선물상자", title: "트리 밑 선물상자를 매일 열어 보세요", village: true, tone: "bg-[#f6e3dd]", when: december2026,
    text: "마을 크리스마스 트리 밑 선물상자를 하루 한 번 열 수 있어요. 새 캐릭터, 내 캐릭터의 의상, 발자국, 아니면 꽝! 이미 있는 캐릭터가 나오면 발자국으로 바꿔 줘요.",
    chips: ["🎉 캐릭터 20%", "👗 의상 10%", "🐾 발자국 40%", "💨 꽝 30%"],
    art: <div className="flex h-full items-center justify-center"><span aria-hidden="true" className="text-[120px] leading-none motion-safe:animate-bounce">🎁</span></div>,
  },
  {
    id: "visit", posted: "2026-12-02", keep: true, tag: "EVENT 매일 출석 도장", title: "마을에 들어오면 도장이 쾅!", village: true, tone: "bg-mocha-tint",
    text: "하루 한 번 출석하면 발자국 2개. 도장 7개마다 5개, 한 달을 모두 채우면 20개를 더 받아요.",
    chips: ["📅 매일 +2", "🎁 7개마다 +5", "🏅 개근 +20"],
    art: <div className="flex h-full items-end justify-center overflow-hidden pt-6"><Image src="/home/calendar.webp" alt="12월 출석 달력에 발자국 도장이 찍힌 모습" width={420} height={460} className="h-auto w-[78%] max-w-[300px] rounded-t-2xl shadow-[0_6px_24px_#0002]" /></div>,
  },
  {
    id: "bot", posted: "2026-12-02", keep: true, tag: "EVENT 꼬마 AI를 잡아라", title: "4시간마다 꼬마 AI가 나타나요", village: true, tone: "bg-gardenia",
    text: "마을 어딘가에 나타난 꼬마 AI에게 가까이 가서 잡아 보세요. 가장 먼저 잡은 사람이 발자국 50개!",
    chips: ["⏰ 4시간마다", "🏃 먼저 잡으면 +50", "📢 등장 알림"],
    art: <div className="relative flex h-full items-center justify-center"><span aria-hidden="true" className="absolute h-40 w-40 rounded-full bg-paper/70 blur-2xl" /><Image src="/home/bot.webp" alt="마을을 돌아다니는 꼬마 AI" width={240} height={320} className="relative h-[82%] w-auto object-contain motion-safe:animate-bounce" /></div>,
  },
  {
    id: "duel", posted: "2026-12-02", keep: true, tag: "EVENT 퀴즈 대결", title: "친구에게 퀴즈 대결 신청!", village: true, tone: "bg-cream",
    text: "AI 기초나 트렌드 문제를 먼저 맞히면 이겨요. 발자국 1개, 2개, 5개 중 골라 걸어요.",
    chips: ["⚔️ 1:1", "🐾 1개, 2개, 5개 걸기", "🏆 WIN / LOSE"],
    art: <div className="flex h-full items-end justify-center gap-1 pb-2"><Image src="/home/yuko.webp" alt="" width={360} height={360} className="h-[78%] w-auto object-contain" /><b aria-hidden="true" className="mb-[30%] rounded-full bg-ink px-3 py-1 text-lg font-black italic text-white">VS</b><Image src="/home/rival.webp" alt="" width={360} height={360} className="h-[78%] w-auto -scale-x-100 object-contain" /></div>,
  },
  {
    id: "video", posted: "2026-12-02", keep: true, tag: "VIDEO ClassFlow 1분 소개", title: "보여주는 수업에서, 함께하는 수업으로", tone: "bg-paper",
    text: "강사가 슬라이드를 넘기면 학생 화면도 같이 넘어가고, 퀴즈, 투표, 실습 결과물까지 한 화면에서 이어져요.",
    art: <PromoVideo variant="slide" />,
  },
];
const EVERY = 6000;

const QUERY = "(prefers-reduced-motion: reduce)";
const reduced = () => window.matchMedia(QUERY).matches;
const followReduced = (tell: () => void) => { const m = window.matchMedia(QUERY); m.addEventListener("change", tell); return () => m.removeEventListener("change", tell); };

export default function EventSlider() {
  const status = useSyncExternalStore(accountStatus.subscribe, accountStatus.read, accountStatus.server);
  const still = useSyncExternalStore(followReduced, reduced, () => true);
  const closed = !!status?.signedIn && !status.game;
  const slides = liveNews(SLIDES.filter((s) => !(closed && s.village) && (!s.when || s.when())));
  const [at, setAt] = useState(0);
  const [stopped, setStopped] = useState(false);
  const [hold, setHold] = useState(false);
  const n = slides.length, now = at % n;
  const go = (i: number) => setAt(((i % n) + n) % n);

  useEffect(() => {
    if (n < 2 || stopped || hold || still) return;
    const id = setTimeout(() => { if (document.visibilityState === "visible") setAt((a) => (a + 1) % n); }, EVERY);
    return () => clearTimeout(id);
  }, [at, n, stopped, hold, still]);

  // 손가락으로 밀어 넘기기
  const from = useRef<number | null>(null);
  const swiped = useRef(false);
  const villageHref = status && !status.signedIn ? "/login?next=%2Fspace" : "/space";
  return (
    // 헤더처럼 화면 전체 너비 (2026-12-02 사용자 요청). 글은 사이트 공통 여백(page-x)에 맞춰 머리글과 왼쪽 끝이 같다 (LAY-01)
    <section aria-roledescription="carousel" aria-label="마을 소식과 이벤트" className="relative overflow-hidden border-b border-line"
      onMouseEnter={() => setHold(true)} onMouseLeave={() => setHold(false)}
      onFocus={() => setHold(true)} onBlur={(e) => { if (!e.currentTarget.contains(e.relatedTarget)) setHold(false); }}
      onPointerDown={(e) => { swiped.current = false; if (e.pointerType !== "mouse") from.current = e.clientX; }}
      onPointerUp={(e) => { if (from.current === null) return; const d = e.clientX - from.current; from.current = null; swiped.current = Math.abs(d) > 50; if (swiped.current) go(now + (d < 0 ? 1 : -1)); }}
      onPointerCancel={() => { from.current = null; }}>
      <div className="flex transition-transform duration-500 ease-out motion-reduce:transition-none" style={{ transform: `translateX(-${now * 100}%)` }}>
        {slides.map((s, i) => (
          <div key={s.id} role="group" aria-roledescription="slide" aria-label={`${i + 1} / ${n}: ${s.title}`} aria-hidden={i !== now} inert={i !== now}
            className={`w-full shrink-0 ${s.tone} ${s.dark ? "text-white" : "text-ink"}`}>
            <Slot village={s.village || !!s.href} href={s.href ?? villageHref} label={`${s.title} — ${s.href ? "바로 가기" : "마을로 가기"}`} onClick={(e) => { if (swiped.current) { e.preventDefault(); swiped.current = false; } }}
              className="page-x grid w-full grid-rows-[11rem_1fr] md:min-h-[320px] md:grid-cols-[1.05fr_1fr] md:grid-rows-1">
              <div className="relative min-h-0 overflow-hidden md:order-last"><div className="absolute inset-0">{s.art}</div></div>
              <div className="flex flex-col justify-center pb-16 pt-6 md:py-10 md:pb-16 md:pr-8">
                <p className={`text-xs font-bold tracking-wide ${s.dark ? "text-[#ffcf6b]" : "text-mocha-deep"}`}>{tagWithDate(fresh(s) ? s.tag : s.tag.replace(/^NEW /, ""), monthDay(s.posted))}</p>
                <h2 className="mt-2 text-2xl font-bold leading-snug break-keep sm:text-[28px]">{s.title}</h2>
                <p className={`mt-2 text-sm leading-6 break-keep ${s.dark ? "text-white/80" : "text-ink-soft"}`}>{s.text}</p>
                {s.chips && (
                  <ul className="mt-3 flex flex-wrap gap-1.5">
                    {s.chips.map((c) => <li key={c} className={`rounded-full px-2.5 py-1 text-xs font-semibold ${s.dark ? "bg-white/15" : "bg-paper/80 text-ink"}`}>{c}</li>)}
                  </ul>
                )}
              </div>
            </Slot>
          </div>
        ))}
      </div>

      {n > 1 && (
        <div className="pointer-events-none absolute inset-x-0 bottom-3">
          <div className="page-x pointer-events-auto flex w-full items-center gap-1">
            <button type="button" aria-label="이전 소식" onClick={() => go(now - 1)} className="grid h-8 w-8 place-items-center rounded-full bg-paper/90 text-ink shadow-sm hover:bg-paper">‹</button>
            <div role="group" aria-label="소식 고르기" className="flex items-center gap-1 rounded-full bg-paper/90 px-2.5 py-3 shadow-sm">
              {slides.map((s, i) => (
                <button key={s.id} type="button" aria-label={`${i + 1}번째 소식: ${s.title}`} aria-current={i === now} onClick={() => go(i)}
                  className={`h-2 rounded-full transition-all ${i === now ? "w-6 bg-mocha" : "w-2 bg-line-strong hover:bg-mute"}`} />
              ))}
            </div>
            <button type="button" aria-label="다음 소식" onClick={() => go(now + 1)} className="grid h-8 w-8 place-items-center rounded-full bg-paper/90 text-ink shadow-sm hover:bg-paper">›</button>
            {!still && (
              <button type="button" aria-label={stopped ? "자동 넘기기 다시 켜기" : "자동 넘기기 멈추기"} aria-pressed={stopped} onClick={() => setStopped((v) => !v)}
                className="grid h-8 w-8 place-items-center rounded-full bg-paper/90 text-[11px] text-ink shadow-sm hover:bg-paper">{stopped ? "▶" : "❚❚"}</button>
            )}
          </div>
        </div>
      )}
    </section>
  );
}

/** 마을 소식(또는 갈 곳이 있는 소식)이면 배너 전체가 링크, 아니면 그냥 상자 */
function Slot({ village, href, label, onClick, className, children }: { village?: boolean; href: string; label: string; onClick: (e: React.MouseEvent) => void; className: string; children: React.ReactNode }) {
  if (!village) return <div className={className}>{children}</div>;
  return <Link href={href} aria-label={label} onClick={onClick} draggable={false} className={`${className} cursor-pointer`}>{children}</Link>;
}
