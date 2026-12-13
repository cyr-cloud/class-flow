import { Solar } from "lunar-typescript";

import { SPIRIT_NAMES, type Spirit } from "./spiritBlessing.ts";

const ELEMENTS: Record<string, Spirit> = {
  甲: "wood", 乙: "wood", 丙: "fire", 丁: "fire", 戊: "earth", 己: "earth", 庚: "metal", 辛: "metal", 壬: "water", 癸: "water",
  子: "water", 丑: "earth", 寅: "wood", 卯: "wood", 辰: "earth", 巳: "fire",
  午: "fire", 未: "earth", 申: "metal", 酉: "metal", 戌: "earth", 亥: "water",
};
const MINUTE = 60_000;
const koreaOffset = new Intl.DateTimeFormat("en", { timeZone: "Asia/Seoul", timeZoneName: "longOffset" });

function offsetAt(instant: number) {
  const name = koreaOffset.formatToParts(instant).find(({ type }) => type === "timeZoneName")?.value ?? "";
  const match = /^GMT([+-])(\d{2}):(\d{2})(?::(\d{2}))?$/.exec(name);
  if (!match) throw new Error("한국 출생 시각을 확인할 수 없어요.");
  const [, sign, hours, minutes, seconds] = match;
  return (Number(hours) * 60 + Number(minutes) + Number(seconds ?? 0) / 60) * MINUTE * (sign === "-" ? -1 : 1);
}

function solarAt(instant: number, offsetMinutes: number) {
  const date = new Date(instant + offsetMinutes * MINUTE);
  return Solar.fromYmdHms(date.getUTCFullYear(), date.getUTCMonth() + 1, date.getUTCDate(),
    date.getUTCHours(), date.getUTCMinutes(), date.getUTCSeconds()).getLunar().getEightChar();
}

/** Korean civil birth time in, one five-element result out. No I/O.
 *  태어난 시각을 모르면(빈 값, 2026-12-13 사용자 요청) 낮 12시로 년·월·일 기둥만 세운 여섯 글자로 센다. */
export function strongestSpirit(birthDate: string, birthTime: string): Spirit | null {
  const timeless = birthTime === "";
  if (!/^\d{4}-\d{2}-\d{2}$/.test(birthDate) || (!timeless && !/^\d{2}:\d{2}$/.test(birthTime))) return null;
  const [year, month, day] = birthDate.split("-").map(Number);
  const [hour, minute] = timeless ? [12, 0] : birthTime.split(":").map(Number);
  if (year < 1900 || month < 1 || month > 12 || day < 1 || hour > 23 || minute > 59) return null;
  const wall = Date.UTC(year, month - 1, day, hour, minute);
  if (new Date(wall).getUTCDate() !== day) return null;
  // Check both offsets around a civil clock change. Use the earlier instant for an ambiguous time.
  const instant = [offsetAt(wall - 24 * 60 * MINUTE), offsetAt(wall + 24 * 60 * MINUTE)]
    .map((offset) => wall - offset)
    .filter((candidate) => candidate + offsetAt(candidate) === wall)
    .sort((a, b) => a - b)[0];
  if (instant === undefined || instant > Date.now()) return null;

  // The library's solar terms use UTC+8. Use Seoul's mean solar time for day/hour and the 23:00 day boundary.
  const solarTerms = solarAt(instant, 8 * 60);
  const localDay = solarAt(instant, 8 * 60 + 28);
  localDay.setSect(1);
  const counts: Record<Spirit, number> = { wood: 0, fire: 0, earth: 0, metal: 0, water: 0 };
  for (const character of solarTerms.getYear() + solarTerms.getMonth() + localDay.getDay() + (timeless ? "" : localDay.getTime())) {
    counts[ELEMENTS[character]] += 1;
  }
  const dayStem = ELEMENTS[localDay.getDayGan()];
  const monthBranch = ELEMENTS[solarTerms.getMonthZhi()];
  const candidates = [dayStem, monthBranch, ...Object.keys(SPIRIT_NAMES) as Spirit[]];
  return candidates.reduce((best, element) => counts[element] > counts[best] ? element : best);
}
