// 움직이는 교안(HTML 웹교안) 파일을 같은 사이트 주소로 내준다 (CLS-44).
// 실시간 수업 화면이 이 주소를 iframe으로 띄우므로, 다른 화면과 달리 «같은 사이트 안에서만» 끼워 넣기를 허용한다.
// 파일은 content/lectures/ 에 있고 저작권 자료라 git에 올리지 않는다(LEGAL-21). 검색엔진에는 노출하지 않는다.

import { readFile, stat } from "node:fs/promises";
import path from "node:path";

const ROOT = path.join(process.cwd(), "content", "lectures");

const TYPES: Record<string, string> = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".gif": "image/gif",
  ".mp4": "video/mp4",
  ".webm": "video/webm",
  ".mp3": "audio/mpeg",
  ".woff2": "font/woff2",
  // 교안 PDF 내려받기(CLS-47)
  ".pdf": "application/pdf",
};

function notFound() {
  return new Response("교안을 찾지 못했어요.", { status: 404, headers: { "Content-Type": "text/plain; charset=utf-8", "X-Robots-Tag": "noindex" } });
}

export async function GET(_request: Request, { params }: { params: Promise<{ path: string[] }> }) {
  const parts = (await params).path ?? [];
  // 점으로 시작하는 이름(.., .env 등)과 이상한 글자는 받지 않는다
  if (!parts.length || parts.some((p) => !/^[A-Za-z0-9_][A-Za-z0-9_.-]{0,120}$/.test(p))) return notFound();
  let file = path.join(ROOT, ...parts);
  if (!file.startsWith(ROOT + path.sep)) return notFound();
  try {
    if ((await stat(file)).isDirectory()) file = path.join(file, "index.html");
    const type = TYPES[path.extname(file).toLowerCase()];
    if (!type) return notFound();
    const body = await readFile(file);
    return new Response(body, {
      headers: {
        "Content-Type": type,
        "Cache-Control": "no-store",
        "X-Robots-Tag": "noindex, nofollow",
        "X-Content-Type-Options": "nosniff",
        "X-Frame-Options": "SAMEORIGIN",
        "Content-Security-Policy": "frame-ancestors 'self'",
      },
    });
  } catch {
    return notFound();
  }
}
