"use client";
// 소셜 로그인 단추와 「앱 안에서 열려 있어요」 안내. 앱 안 브라우저에서는 구글이 로그인을 막아(403 disallowed_useragent) 구글 단추를 뺀다(AUTH-07c).
// 아이폰의 홈 화면 앱은 브라우저 이름이 앱 안 브라우저와 똑같다. 여기서는 다른 화면으로 나갔다 돌아올 수 있으니 그대로 다 보여 준다(APP-01).
import InAppNotice from "@/components/auth/InAppNotice";
import type { DeviceOs, InAppApp } from "@/lib/auth/inApp";
import { useStandalone } from "@/lib/pwa/store";
import OAuthButtons from "./OAuthButtons";

type Providers = Parameters<typeof OAuthButtons>[0]["providers"];
export default function LoginSocial({ providers, next, os, app, appLabel, openUrl, pageUrl }: { providers: Providers; next: string; os: DeviceOs; app: InAppApp | null; appLabel: string; openUrl: string | null; pageUrl: string }) {
  const home = useStandalone(), inApp = !!app && !(home && app === "webview");
  const list = inApp ? providers.filter((p) => p !== "google") : providers;
  return <>
    {inApp && <InAppNotice appLabel={appLabel} os={os} openUrl={openUrl} pageUrl={pageUrl} googleOn={providers.includes("google")} kakao={app === "kakao"} />}
    {list.length > 0 && <>
      <OAuthButtons providers={list} next={next} />
      <div className="mt-8 flex items-center gap-3 text-xs text-mute" aria-hidden>
        <span className="h-px flex-1 bg-line" />또는 이메일로<span className="h-px flex-1 bg-line" />
      </div>
    </>}
  </>;
}
