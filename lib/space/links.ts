// 마을 대화의 링크 (2026-12-02 사용자 요청: 누르면 바로 들어가게, 안전 확인 필수).
// - http·https 주소만 링크로 만든다. javascript:·data: 같은 것은 글자 그대로 둔다
// - 아이디·비밀번호가 붙은 주소(https://a:b@…)는 링크로 만들지 않는다(진짜 주소를 숨기는 데 쓰인다)
// - 보여 줄 때는 브라우저가 고친 주소(URL.href)를 쓴다. 다른 나라 글자로 흉내 낸 도메인은 xn-- 로 드러난다
// - 화면은 글자로만 그린다(HTML로 넣지 않는다)

export type Part = { text: string } | { text: string; href: string; host: string; inside: boolean };

const FIND = /https?:\/\/[^\s<>"'`]+|www\.[^\s<>"'`]+/gi;
// 문장 끝에 붙은 문장부호·닫는 괄호는 주소에서 뺀다
const TAIL = /[.,!?;:…~)\]}>。、！？」』]+$/;

/** 우리 사이트 주소인가(이 주소는 확인 없이 연다) */
export function isOurs(host: string, here: string): boolean {
  return host === here || host === 'yuniq-coding.shop' || host.endsWith('.yuniq-coding.shop');
}

/** 주소로 쓸 수 있으면 { href, host }, 아니면 null */
export function safeLink(raw: string): { href: string; host: string } | null {
  try {
    const u = new URL(/^www\./i.test(raw) ? `https://${raw}` : raw);
    if (u.protocol !== 'http:' && u.protocol !== 'https:') return null;
    if (u.username || u.password || !u.hostname.includes('.')) return null;
    return { href: u.href, host: u.hostname };
  } catch {
    return null;
  }
}

/** 한 줄을 글자와 링크로 나눈다 */
export function splitLinks(text: string, here = ''): Part[] {
  const out: Part[] = [];
  let at = 0;
  for (const m of text.matchAll(FIND)) {
    const start = m.index ?? 0;
    const word = m[0], cut = word.replace(TAIL, '');
    const link = cut.length > 4 ? safeLink(cut) : null;
    if (!link) continue;
    if (start > at) out.push({ text: text.slice(at, start) });
    out.push({ text: cut, href: link.href, host: link.host, inside: isOurs(link.host, here) });
    at = start + cut.length;
  }
  if (at < text.length) out.push({ text: text.slice(at) });
  return out;
}
