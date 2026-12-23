"use client";

// 앱 안 브라우저 안내 판(AUTH-07b, 2026-12-23 사용자 결정: 아이폰은 「안내 판 + 주소 복사」).
// 카톡·안드로이드 앱은 크롬·기본 브라우저로 한 번 자동으로 넘기고, 단추도 남겨 둔다.
// 아이폰의 다른 앱(인스타·스레드 등)은 자동으로 넘길 방법이 없어 ⋯ 메뉴 안내와 주소 복사를 보여 준다.
// 여기서도 네이버·이메일 로그인은 그대로 된다고 함께 알려 준다.

import { useEffect, useRef, useState } from "react";
import { track } from "@/lib/analytics";
import type { DeviceOs } from "@/lib/auth/inApp";

const AUTO_KEY = "cf-inapp-auto-open";

export default function InAppNotice({ appLabel, os, openUrl, pageUrl, googleOn, kakao = false }: {
  appLabel: string; os: DeviceOs; openUrl: string | null; pageUrl: string; googleOn: boolean; kakao?: boolean;
}) {
  const [copied, setCopied] = useState<"" | "ok" | "fail">("");
  const field = useRef<HTMLInputElement>(null);

  // 넘길 수 있는 앱이면 이 탭에서 한 번만 자동으로 넘긴다(돌아오면 다시 넘기지 않는다)
  useEffect(() => {
    if (!openUrl) return;
    try {
      if (sessionStorage.getItem(AUTO_KEY)) return;
      sessionStorage.setItem(AUTO_KEY, "1");
    } catch { return; }
    track("login_escape", { how: "auto" });
    window.location.href = openUrl;
  }, [openUrl]);

  async function copy() {
    track("login_escape", { how: "copy" });
    try {
      await navigator.clipboard.writeText(pageUrl);
      setCopied("ok");
    } catch {
      // 앱 안 브라우저는 클립보드를 막기도 한다 → 주소 칸을 골라 두어 길게 눌러 복사하게
      field.current?.select();
      setCopied("fail");
    }
  }

  const browser = os === "ios" ? "Safari" : "Chrome";
  // 카톡은 휴대폰의 기본 브라우저로 연다(안드로이드는 크롬이 아닐 수도 있다)
  const openLabel = kakao && os !== "ios" ? "다른 브라우저에서 열기" : `${browser}에서 열기`;
  return (
    <section aria-labelledby="inapp-title" className="mt-6 rounded-2xl border border-mocha/40 bg-mocha-tint px-5 py-4 text-sm leading-relaxed text-ink-soft">
      <h2 id="inapp-title" className="font-bold text-ink">지금은 {appLabel} 안에서 열려 있어요</h2>
      <p className="mt-1">
        {googleOn ? <>Google 로그인은 {browser} 같은 브라우저에서만 돼요. </> : null}
        <b className="text-ink">네이버나 이메일 인증번호</b>로는 여기서 바로 로그인할 수 있어요.
      </p>
      {openUrl ? (
        <a href={openUrl} onClick={() => track("login_escape", { how: "open" })}
          className="mt-3 flex w-full items-center justify-center rounded-full bg-ink px-5 py-3 text-sm font-semibold text-white hover:bg-mocha-deep">
          {openLabel}
        </a>
      ) : (
        <ol className="mt-3 list-decimal space-y-1 pl-5">
          <li>화면 위나 아래의 <b className="text-ink">⋯</b> 또는 <b className="text-ink">공유</b> 단추를 눌러요</li>
          <li><b className="text-ink">Safari로 열기</b>(또는 「외부 브라우저로 열기」)를 골라요</li>
        </ol>
      )}
      <div className="mt-3 flex items-center gap-2">
        <input ref={field} readOnly value={pageUrl} aria-label="이 화면 주소"
          className="min-w-0 flex-1 rounded-xl border border-line-strong bg-paper px-3 py-2 text-xs text-ink-soft" />
        <button type="button" onClick={() => void copy()}
          className="shrink-0 rounded-full border border-line-strong bg-paper px-4 py-2 text-xs font-semibold text-ink hover:border-mocha">
          주소 복사
        </button>
      </div>
      <p role="status" aria-live="polite" className="mt-2 min-h-4 text-xs text-mocha-deep">
        {copied === "ok" ? `복사했어요. ${browser} 앱을 열고 주소창에 붙여 넣어 주세요.` : copied === "fail" ? "주소를 골라 두었어요. 길게 눌러 복사해 주세요." : ""}
      </p>
    </section>
  );
}
