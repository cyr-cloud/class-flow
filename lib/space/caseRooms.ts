// 사건 현장 지도 자료: 골동품 가게(2안 「달빛 밤」, 2026-12-24 사용자 확정)
import type { CaseRoomMap } from './caseRoom.ts';

export const ANTIQUE_SHOP: CaseRoomMap = {
  id: 'antique', name: '다온 골동품 가게', img: '/space/escape/rooms/antique.webp', width: 1536, height: 1024,
  floor: [[215, 408], [1395, 408], [1445, 690], [1425, 748], [835, 748], [835, 935], [705, 935], [705, 748], [115, 748], [110, 700]],
  blocks: [[60, 480, 292, 212], [866, 610, 110, 72], [1000, 330, 85, 350], [1138, 392, 76, 52]],
  fronts: [
    { base: 690, shape: [[90, 440], [150, 436], [190, 482], [245, 470], [245, 392], [290, 378], [338, 440], [342, 490], [342, 600], [320, 684], [70, 684], [88, 560]] },
    { base: 676, shape: [[900, 455], [965, 468], [988, 556], [986, 592], [942, 614], [970, 676], [874, 678], [900, 614], [852, 588], [852, 548], [880, 532], [876, 490]] },
    { base: 678, shape: [[1007, 325], [1040, 325], [1077, 525], [1077, 674], [1034, 674], [1034, 548], [1014, 440]] },
    { base: 442, shape: [[1140, 340], [1205, 340], [1212, 440], [1134, 440]] },
    { base: 790, shape: [[610, 733], [645, 731], [700, 725], [768, 706], [838, 725], [890, 731], [920, 733], [920, 790], [882, 764], [652, 764], [610, 790]] },
  ],
  start: { x: 770, y: 890 },
  exits: [{ id: 'out', name: '가게 밖으로 나가기', at: { x: 770, y: 930 } }],
  stations: [
    { id: 'counter', name: '계산대', at: { x: 385, y: 590 }, crop: [70, 370, 310, 320], things: [
      { id: 'register', name: '금전 등록기', box: [90, 440, 105, 130] }, { id: 'lamp', name: '계산대 등', box: [245, 378, 95, 118] },
      { id: 'ledger', name: '방문 장부', box: [197, 498, 118, 75] }, { id: 'bell', name: '탁상 종', box: [280, 552, 30, 30] }, { id: 'lace', name: '레이스 깔개', box: [150, 575, 118, 38] }, { id: 'gap', name: '등 옆 빈자리', box: [316, 498, 56, 84] } ] },
    { id: 'window', name: '창가', at: { x: 250, y: 430 }, crop: [85, 85, 160, 370], things: [
      { id: 'latch', name: '창문', box: [122, 160, 55, 240] }, { id: 'curtain', name: '커튼', box: [172, 108, 48, 242] }, { id: 'ivy', name: '담쟁이', box: [198, 88, 40, 132] } ] },
    { id: 'case-l', name: '왼쪽 진열장', at: { x: 325, y: 416 }, crop: [235, 55, 175, 340], things: [
      { id: 'candle', name: '황동 촛대', box: [298, 120, 58, 95] }, { id: 'map', name: '옛 지도', box: [263, 226, 124, 98] } ] },
    { id: 'case-m', name: '가운데 진열장', at: { x: 545, y: 416 }, crop: [405, 35, 305, 365], things: [
      { id: 'shell', name: '자개함', box: [452, 122, 92, 58] }, { id: 'pocket', name: '회중시계', box: [570, 110, 65, 68] }, { id: 'cushion', name: '빨간 방석', box: [502, 218, 92, 44] },
      { id: 'music', name: '오르골', box: [447, 268, 94, 74] }, { id: 'top', name: '나무 팽이', box: [572, 272, 64, 66] }, { id: 'glass', name: '유리문 자물쇠', box: [672, 232, 38, 52] } ] },
    { id: 'case-r', name: '오른쪽 진열장', at: { x: 780, y: 416 }, crop: [695, 40, 175, 355], things: [
      { id: 'typewriter', name: '타자기', box: [728, 128, 108, 95] }, { id: 'vase', name: '청자 항아리', box: [748, 250, 70, 78] } ] },
    { id: 'dresser', name: '거울과 서랍장', at: { x: 935, y: 416 }, crop: [868, 60, 130, 338], things: [
      { id: 'mirror', name: '벽 거울', box: [882, 66, 108, 132] }, { id: 'flowers', name: '수국 꽃병', box: [878, 200, 72, 86] }, { id: 'books', name: '낡은 책', box: [951, 238, 38, 48] }, { id: 'drawer', name: '서랍', box: [895, 298, 92, 78] } ] },
    { id: 'table', name: '둥근 탁자', at: { x: 920, y: 706 }, crop: [838, 440, 164, 245], things: [
      { id: 'hydrangea', name: '탁자 위 꽃', box: [876, 456, 94, 118] }, { id: 'doily', name: '탁자 상판', box: [854, 574, 132, 34] } ] },
    { id: 'bench', name: '작업대', at: { x: 1112, y: 428 }, crop: [1035, 35, 360, 405], things: [
      { id: 'boxes', name: '둥근 상자', box: [1060, 66, 118, 48] }, { id: 'bottles', name: '유리병', box: [1108, 126, 70, 40] }, { id: 'fern', name: '늘어진 화분', box: [1186, 56, 72, 114] }, { id: 'bluepot', name: '무늬 항아리', box: [1292, 70, 52, 44] },
      { id: 'tools', name: '벽에 걸린 연장', box: [1182, 180, 154, 74] }, { id: 'worklamp', name: '작업등', box: [1062, 176, 114, 116] }, { id: 'spool', name: '빨간 실패', box: [1126, 280, 32, 36] }, { id: 'compass', name: '나침반', box: [1254, 250, 70, 62] },
      { id: 'stool', name: '둥근 의자', box: [1138, 338, 72, 100] }, { id: 'basket', name: '바구니', box: [1212, 328, 76, 66] } ] },
    { id: 'backdoor', name: '뒷문', at: { x: 1330, y: 500 }, crop: [1280, 145, 170, 345], things: [
      { id: 'door', name: '뒷문', box: [1366, 178, 74, 150] }, { id: 'knob', name: '문손잡이', box: [1412, 308, 26, 30] }, { id: 'rug', name: '깔개', box: [1288, 386, 144, 96] } ] },
    { id: 'hatch', name: '지하실 뚜껑', at: { x: 1285, y: 690 }, crop: [1172, 510, 222, 150], things: [
      { id: 'hinge', name: '경첩 나사', box: [1200, 522, 146, 42] }, { id: 'hatchlock', name: '숫자 자물쇠', box: [1262, 588, 50, 54] } ] },
    { id: 'front', name: '앞문', at: { x: 770, y: 800 }, crop: [560, 700, 415, 300], things: [
      { id: 'frontknob', name: '앞문 자물쇠', box: [612, 880, 44, 50] }, { id: 'mat', name: '현관 깔개', box: [692, 855, 152, 70] }, { id: 'arch', name: '문 위 장식', box: [700, 708, 140, 48] }, { id: 'lantern', name: '벽 등불', box: [938, 806, 37, 68] } ] },
  ],
};

export const ANTIQUE_CELLAR: CaseRoomMap = {
  id: 'cellar', name: '골동품 가게 지하실', img: '/space/escape/rooms/cellar.webp', width: 1536, height: 1024, dark: true,
  floor: [[262, 540], [1288, 540], [1300, 640], [1236, 882], [300, 882], [300, 640]], blocks: [], fronts: [],
  start: { x: 400, y: 600 },
  exits: [{ id: 'up', name: '사다리로 올라가기', at: { x: 400, y: 552 } }],
  stations: [
    { id: 'ivywall', name: '사다리 옆 벽', at: { x: 285, y: 575 }, crop: [130, 60, 370, 460], things: [
      { id: 'cellarwin', name: '지하실 창문', box: [140, 265, 66, 220] }, { id: 'cellarivy', name: '벽 덩굴', box: [178, 75, 118, 210] }, { id: 'rung', name: '사다리', box: [310, 340, 180, 165] } ] },
    { id: 'jars', name: '선반과 빈 상자', at: { x: 790, y: 565 }, crop: [525, 60, 560, 480], things: [
      { id: 'oil', name: '초록 병', box: [546, 72, 64, 104] }, { id: 'petal', name: '말린 꽃 병', box: [622, 78, 170, 96] }, { id: 'seeds', name: '작은 병', box: [812, 84, 60, 90] }, { id: 'potblue', name: '무늬 단지', box: [890, 84, 88, 90] }, { id: 'whitejar', name: '흰 꽃 병', box: [990, 80, 60, 94] },
      { id: 'redbox', name: '빈 상자', box: [668, 206, 246, 224] }, { id: 'floor', name: '상자 아래 바닥', box: [640, 452, 300, 80] } ] },
    { id: 'crates', name: '나무 상자', at: { x: 1170, y: 565 }, crop: [1055, 150, 220, 375], things: [
      { id: 'crate1', name: '맨 위 상자', box: [1120, 156, 124, 130] }, { id: 'crate2', name: '가운데 상자', box: [1096, 288, 160, 92] }, { id: 'crate3', name: '맨 아래 상자', box: [1062, 384, 206, 132] } ] },
    { id: 'barrelside', name: '나무통', at: { x: 330, y: 790 }, crop: [85, 600, 205, 295], things: [{ id: 'barrel', name: '나무통', box: [96, 612, 186, 276] }] },
    { id: 'rollside', name: '말아 둔 양탄자', at: { x: 1225, y: 800 }, crop: [1255, 525, 190, 362], things: [{ id: 'roll', name: '말아 둔 양탄자', box: [1262, 532, 178, 350] }] },
  ],
};

const R = '/space/escape/rooms/';
/** 자리별로 자세히 그린 그림(자리의 crop 과 같은 틀) */
export const CASE_FINE: Record<string, Record<string, string>> = {
  antique: Object.fromEntries(['counter', 'case-l', 'case-m', 'case-r', 'dresser', 'bench', 'backdoor', 'hatch'].map((k) => [k, `${R}antique-${k}.webp`])),
  cellar: { jars: `${R}cellar-jars.webp`, rollside: `${R}cellar-roll.webp` },
};
