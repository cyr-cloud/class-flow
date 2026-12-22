'use client';

import { useEffect, useRef, useState } from 'react';

// HTML 결과물(GAL-09)을 안쪽 스크롤 없이 통째로 보여 준다.
// 미리보기 응답 끝에 붙인 작은 스크립트가 문서 높이를 postMessage로 알려 주면 그 높이로 맞춘다.
// iframe은 sandbox(allow-same-origin 없음)라 높이를 직접 읽을 수 없어서 이 방법을 쓴다.
const MIN = 420;
const MAX = 20000; // 100vh를 쓰는 페이지가 커지기만 하는 일을 막는 상한

export default function HtmlFrame({ src, title }: { src: string; title: string }) {
  const ref = useRef<HTMLIFrameElement>(null);
  const [height, setHeight] = useState(640);

  useEffect(() => {
    function onMessage(e: MessageEvent) {
      if (e.source !== ref.current?.contentWindow) return; // 이 iframe이 보낸 것만
      const d = e.data as { type?: unknown; h?: unknown } | null;
      if (!d || d.type !== 'cf-html-height' || typeof d.h !== 'number' || !Number.isFinite(d.h)) return;
      const next = Math.min(MAX, Math.max(MIN, Math.ceil(d.h)));
      setHeight((prev) => (Math.abs(prev - next) > 2 ? next : prev));
    }
    window.addEventListener('message', onMessage);
    return () => window.removeEventListener('message', onMessage);
  }, []);

  return (
    <iframe ref={ref} title={title} src={src} scrolling="no" style={{ height }}
      sandbox="allow-scripts allow-popups allow-modals allow-forms" referrerPolicy="no-referrer"
      className="block w-full overflow-hidden rounded-2xl border border-line bg-white" />
  );
}
