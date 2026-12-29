/** 사건이 열리는 존: 가야 하는 존 가운데 가장 나중에 열리는 곳(2026-12-29 사용자 「사건 수첩에도 어떤 존에서 열리는지 같이 적어주면 좋을듯」) */
const ZONE_ORDER = ['village', 'office', 'medieval', 'fantasy', 'creator', 'golmok'];
export const caseZone = (zones: readonly string[]) => zones.reduce((a, z) => (ZONE_ORDER.indexOf(z) > ZONE_ORDER.indexOf(a) ? z : a), zones[0] ?? 'village');
