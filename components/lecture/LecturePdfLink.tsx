"use client";

// 움직이는 교안으로 연 수업의 교안 PDF 내려받기 (CLS-47).
// 2026-12-07 사용자 「학생화면에서 pdf다운받을수있는게 없네」
// 교안 폴더에 lecture.pdf(원본 PPT를 PDF로 바꾼 것)가 있을 때만 단추가 보인다.

import { useEffect, useState } from "react";
import { lecturePassUrl } from "@/lib/lecture/passUrl";

export default function LecturePdfLink({ sessionId, deckUrl, title }: { sessionId: string; deckUrl: string; title: string }) {
  // 교안 파일은 통과증을 받고 연다(CLS-59)
  const href = lecturePassUrl(`${deckUrl.replace(/\/?$/, "/")}lecture.pdf`, { code: sessionId });
  const [ok, setOk] = useState(false);

  useEffect(() => {
    let alive = true;
    fetch(href, { method: "HEAD", cache: "no-store" })
      .then((res) => { if (alive) setOk(res.ok); })
      .catch(() => { if (alive) setOk(false); });
    return () => { alive = false; };
  }, [href]);

  if (!ok) return null;
  return (
    <a href={href} download={`${title || "교안"}.pdf`}
      className="rounded-full border border-line-strong px-4 py-2 text-sm text-ink-soft transition-colors hover:border-mocha hover:text-mocha">
      교안 PDF 다운로드
    </a>
  );
}
