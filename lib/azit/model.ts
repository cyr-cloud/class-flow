// 유코의 아지트(azit.yuniq-coding.shop)와 이어지는 부분 (GAL-10). 화면·서버·시험이 함께 쓰는 값과 검사.
export const PROMPT_COURSE = 'prompt-share';
export const AZIT_URL = 'https://azit.yuniq-coding.shop';

export type ShowcaseState = 'off' | 'waiting' | 'shown' | 'declined';
export const SHOWCASE_LABEL: Record<ShowcaseState, string> = {
  off: '공개 안 함',
  waiting: '준비 중',
  shown: '공개 중',
  declined: '관리자가 내렸어요',
};
export const isShowcaseState = (v: unknown): v is ShowcaseState => typeof v === 'string' && Object.hasOwn(SHOWCASE_LABEL, v);

export interface AzitPrompt { code: string; title: string; prompt: string; needs: string }

// 아지트가 내보내는 prompts.json 검사. 이상한 항목은 버리고, 같은 코드는 한 번만.
export function parseAzitPrompts(raw: unknown): AzitPrompt[] {
  if (!Array.isArray(raw)) return [];
  const seen = new Set<string>();
  return raw.slice(0, 500).flatMap((r) => {
    if (!r || typeof r !== 'object') return [];
    const { code, title, prompt, needs } = r as Record<string, unknown>;
    if (typeof code !== 'string' || !/^p\d{7,8}$/.test(code) || seen.has(code)) return [];
    if (typeof title !== 'string' || !title.trim() || typeof prompt !== 'string' || !prompt.trim()) return [];
    seen.add(code);
    return [{ code, title: [...title.trim()].slice(0, 80).join(''), prompt: prompt.trim().slice(0, 6000), needs: typeof needs === 'string' ? needs.trim().slice(0, 60) : '' }];
  });
}

// 차시 코드(p2612281)로 아지트의 그 프롬프트 주소를 만든다. posted면 아지트가 새 결과를 바로 다시 읽고 안내를 띄운다.
export function azitPromptUrl(code: string | null | undefined, posted = false): string | null {
  const m = /^p(\d{2})(\d{2})(\d{2})([1-9]\d?)$/.exec(code ?? '');
  return m ? `${AZIT_URL}/prompts/20${m[1]}-${m[2]}-${m[3]}/${posted ? '?posted=1' : ''}#p${m[4]}` : null;
}

// 차시 안내글. 프롬프트 안에 ```가 있어도 코드 칸이 깨지지 않게 울타리를 더 길게 둔다.
export function promptGuide(p: AzitPrompt): string {
  const longest = Math.max(2, ...[...p.prompt.matchAll(/`+/g)].map((m) => m[0].length));
  const fence = '`'.repeat(longest + 1);
  return [
    p.needs && `**준비물** ${p.needs}`,
    '아래 프롬프트를 복사해서 챗GPT나 제미나이에 붙여 넣고, 나온 결과를 올려 주세요.',
    `${fence}\n${p.prompt}\n${fence}`,
    `[유코의 아지트에서 다른 프롬프트 보기](${AZIT_URL}/prompts/)`,
  ].filter(Boolean).join('\n\n');
}
