// 갤러리·채팅에 보일 닉네임 규칙 (AUTH-03).
// DB(profiles_display_name_shape)도 2~20자·앞뒤 공백 없음을 검사한다. 여기는 그보다 엄격하게 거른다.

export const NICKNAME_MIN = 2;
export const NICKNAME_MAX = 20;

// 운영자·강사로 오해할 수 있는 이름은 막는다(대소문자·공백 무시, 포함 여부로 판단).
const RESERVED = ['관리자', '운영자', '운영팀', 'admin', 'administrator', '유니크코딩', 'yuniqcoding', 'classflow', '클래스플로우', '강사', '유코'];

export type NicknameResult = { ok: true; value: string } | { ok: false; message: string };

export function normalizeNickname(raw: unknown): string {
  if (typeof raw !== 'string') return '';
  return raw.normalize('NFC').replace(/\s+/g, ' ').trim();
}

/** staff: 관리자 본인은 «유코» 같은 운영자 이름도 쓸 수 있다(DB 규칙과 같음) */
export function checkNickname(raw: unknown, staff = false): NicknameResult {
  const value = normalizeNickname(raw);
  const length = [...value].length;
  if (length < NICKNAME_MIN) return { ok: false, message: `닉네임은 ${NICKNAME_MIN}자 이상으로 적어주세요.` };
  if (length > NICKNAME_MAX) return { ok: false, message: `닉네임은 ${NICKNAME_MAX}자까지 쓸 수 있어요.` };
  // \p{L} 같은 유니코드 속성 정규식은 빌드 변환에서 깨질 수 있어 범위를 직접 쓴다(한글 음절·자모, 영문, 숫자).
  if (!/^[가-힣ㄱ-ㆎa-zA-Z0-9 ._-]+$/.test(value)) return { ok: false, message: '한글, 영문, 숫자와 공백, 점(.), 밑줄(_), 하이픈(-)만 쓸 수 있어요.' };
  if (!/[가-힣ㄱ-ㆎa-zA-Z0-9]/.test(value)) return { ok: false, message: '글자나 숫자를 하나 이상 넣어주세요.' };
  const squashed = value.toLowerCase().replace(/[\s._-]/g, '');
  if (!staff && RESERVED.some((word) => squashed.includes(word))) return { ok: false, message: '운영자로 오해할 수 있는 이름은 쓸 수 없어요.' };
  return { ok: true, value };
}

// 수업 채팅에서 학생이 강사인 척하는 이름인지. 로그인 없이 쓰는 이름이라 닉네임 규칙보다 느슨하게,
// 띄어쓰기·기호를 빼고 남은 글자가 통째로 강사 호칭일 때만 막는다('강사랑' 같은 실제 이름은 통과).
export function isReservedChatName(raw: string): boolean {
  const squashed = raw.normalize('NFKC').replace(/[^가-힣ㄱ-ㆎa-zA-Z0-9]/g, '');
  return /^(?:(?:강사|선생|관리자|운영자|유코)(?:님|쌤)?)+$/.test(squashed);
}

// 소셜 로그인이 준 별명·이름으로 입력칸을 미리 채운다. 규칙에 안 맞으면 빈칸.
export function suggestNickname(meta: Record<string, unknown> | null | undefined): string {
  for (const key of ['nickname', 'name', 'full_name']) {
    const result = checkNickname(meta?.[key]);
    if (result.ok) return result.value;
  }
  return '';
}

// 가입할 때 닉네임 칸을 채워 줄 귀여운 랜덤 이름(2026-12-03 사용자 「랜덤 닉넴으로 추천」). 「🎲 다른 이름」으로 다시 뽑는다.
// 실명(구글 이름)을 미리 채우지 않는다 — 마을·채팅에 실명이 그대로 보이지 않게.
const NICK_FRONT = ['코딩하는', '공부하는', '졸린', '배고픈', '반짝이는', '수줍은', '용감한', '느긋한', '씩씩한', '말랑한', '꼼꼼한', '신난', '조용한', '포근한', '똑똑한', '부지런한', '엉뚱한', '행복한', '궁금한', '빛나는'];
const NICK_BACK = ['곰', '수달', '고양이', '강아지', '판다', '토끼', '다람쥐', '펭귄', '여우', '햄스터', '부엉이', '고래', '오리', '코알라', '알파카', '거북이', '병아리', '라쿤', '돌고래', '사막여우'];
export function randomNickname(rand: () => number = Math.random): string {
  const pick = (list: string[]) => list[Math.min(list.length - 1, Math.floor(rand() * list.length))];
  return `${pick(NICK_FRONT)} ${pick(NICK_BACK)}${Math.floor(rand() * 90) + 10}`;
}

// 닉네임이 없으면 로그인 직후 닉네임 화면을 거쳐 원래 가려던 곳으로 간다.
export function nicknameSetupPath(next: string): string {
  return '/me/nickname?next=' + encodeURIComponent(next);
}
