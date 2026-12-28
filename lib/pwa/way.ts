// 홈 화면에 추가하는 방법을 기기마다 고른다(APP-01). 브라우저 이름만 보고 정하고 어디에도 저장하지 않는다.
import { detectInApp, deviceOs } from '../auth/inApp.ts';

export type InstallWay = 'inapp' | 'ios-safari' | 'ios-other' | 'android' | 'samsung' | 'desktop';

/** touch: 아이패드는 맥이라고 알려 와서 손가락 수로 가린다 */
export function installWay(ua: string, touch = 0): InstallWay {
  const os = /Macintosh/.test(ua) && touch > 1 ? 'ios' : deviceOs(ua);
  if (detectInApp(ua).inApp) return 'inapp';
  if (os === 'ios') return /CriOS|FxiOS|EdgiOS|OPT\//.test(ua) ? 'ios-other' : 'ios-safari';
  if (os === 'android') return /SamsungBrowser/.test(ua) ? 'samsung' : 'android';
  return 'desktop';
}

export const INSTALL_STEPS: Record<InstallWay, string[]> = {
  inapp: ['지금은 다른 앱 안에서 열려 있어요. 화면의 ⋯ 또는 공유 단추를 눌러 주세요.', '「다른 브라우저로 열기」나 「Safari로 열기」를 골라 주세요.', '새로 열린 화면 맨 아래에서 「홈 화면에 추가」를 다시 눌러 주세요.'],
  'ios-safari': ['Safari의 공유 단추(네모에서 화살표가 나온 모양)를 눌러 주세요. 안 보이면 ⋯ 를 먼저 눌러요.', '목록을 내려 「홈 화면에 추가」를 골라 주세요.', '「웹 앱으로 열기」가 보이면 켜 두고, 「추가」를 눌러 주세요.'],
  'ios-other': ['주소창 옆의 공유 단추(네모에서 화살표가 나온 모양)를 눌러 주세요.', '목록을 내려 「홈 화면에 추가」를 골라 주세요. 안 보이면 Safari에서 열어 주세요.', '「추가」를 눌러 주세요.'],
  android: ['브라우저 오른쪽 위의 ⋮ 를 눌러 주세요.', '「홈 화면에 추가」 또는 「앱 설치」를 골라 주세요.', '「설치」나 「추가」를 눌러 주세요.'],
  samsung: ['아래쪽의 ☰ 를 눌러 주세요.', '「현재 페이지 추가」에서 「홈 화면」을 골라 주세요.', '「추가」를 눌러 주세요.'],
  desktop: ['크롬이나 엣지에서 이 화면을 열어 주세요.', '주소창 오른쪽의 설치 단추(화면에 화살표가 있는 모양)를 눌러 주세요.', '「설치」를 누르면 바탕화면에서 바로 열 수 있어요.'],
};

/** 아래쪽 안내 카드를 먼저 보여 줄 화면. 수업 · 마을 · 로그인 · 문제 풀이 중에는 가리지 않는다 */
export const cardPath = (path: string) => path === '/' || path === '/me' || path === '/practice' || path === '/courses';
