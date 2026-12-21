// 움직이는 교안(HTML 웹교안) 파일을 같은 사이트 주소로 내준다 (CLS-44).
// 실시간 수업 화면이 이 주소를 iframe으로 띄우므로, 다른 화면과 달리 «같은 사이트 안에서만» 끼워 넣기를 허용한다.
// 파일은 content/lectures/ 에 있고 저작권 자료라 git에 올리지 않는다(LEGAL-21). 검색엔진에는 노출하지 않는다.
// 운영에는 디스크에 파일이 없어 비공개 저장소에서 통과증 있는 사람에게만 꺼내 준다(CLS-59, 아래 fromStorage).

import { readFile, stat } from "node:fs/promises";
import path from "node:path";
import { createClient } from "@supabase/supabase-js";
import { checkPass, passCookieName } from "@/lib/lecture/pass";
import { isTeacherDeck, PATH_PASS_RE, TEACHER_DECK_CSP } from "@/lib/lecture/teacherDeck";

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

const HEADERS = {
  "X-Robots-Tag": "noindex, nofollow",
  "X-Content-Type-Options": "nosniff",
  "X-Frame-Options": "SAMEORIGIN",
  "Content-Security-Policy": "frame-ancestors 'self'",
};

// 운영(CLS-59): 교안 파일은 git에 없어서 서버 디스크에 없다 → 비공개 저장소(Supabase Storage lecture-decks)에서 꺼낸다.
// 통과증 쿠키(/api/lecture-pass가 줌)가 있는 사람에게만. 로컬은 디스크 파일을 그대로 내준다(LECTURE_FILES=storage면 로컬도 저장소로 시험)
async function fromStorage(request: Request, parts: string[]): Promise<Response> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const secret = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const deck = parts[0];
  if (!url || !secret || !/^[a-z0-9][a-z0-9-]{0,60}$/.test(deck)) return notFound();
  const cookie = (request.headers.get("cookie") ?? "").split(/;\s*/).find((c) => c.startsWith(`${passCookieName(deck)}=`));
  if (!checkPass(secret, deck, cookie?.slice(cookie.indexOf("=") + 1))) {
    return new Response("수업에 들어온 사람만 교안을 볼 수 있어요. 실시간 수업 화면이나 과정 일자 페이지에서 다시 열어 주세요.", {
      status: 403, headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-store", ...HEADERS },
    });
  }
  const rel = parts.length === 1 ? [deck, "index.html"] : parts;
  const type = TYPES[path.extname(rel[rel.length - 1]).toLowerCase()];
  if (!type) return notFound();
  const admin = createClient(url, secret, { auth: { persistSession: false, autoRefreshToken: false } });
  const { data, error } = await admin.storage.from("lecture-decks").download(rel.join("/"));
  if (error || !data) return notFound();
  return new Response(await data.arrayBuffer(), {
    headers: { "Content-Type": type, "Cache-Control": "private, max-age=3600", ...HEADERS },
  });
}

// 강사가 올린 교안(t-…): 주소 안 통과증(~…)으로만 열고, 응답은 CSP sandbox로 격리한다 (lib/lecture/teacherDeck.ts)
async function teacherDeck(parts: string[]): Promise<Response> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const secret = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const deck = parts[0];
  const pass = PATH_PASS_RE.exec(parts[1] ?? "")?.[1];
  const sandboxed = { ...HEADERS, "Content-Security-Policy": TEACHER_DECK_CSP };
  if (!url || !secret || !pass || !checkPass(secret, deck, pass)) {
    return new Response("수업에 들어온 사람만 교안을 볼 수 있어요. 실시간 수업 화면이나 과정 일자 페이지에서 다시 열어 주세요.", {
      status: 403, headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-store", ...sandboxed },
    });
  }
  const rest = parts.slice(2);
  const rel = [deck, ...(rest.length ? rest : ["index.html"])];
  const type = TYPES[path.extname(rel[rel.length - 1]).toLowerCase()];
  if (!type) return notFound();
  const admin = createClient(url, secret, { auth: { persistSession: false, autoRefreshToken: false } });
  const { data, error } = await admin.storage.from("lecture-decks").download(rel.join("/"));
  if (error || !data) return notFound();
  // 올릴 때마다 새 이름(t-…)이 생기므로 오래 저장해도 옛 화면이 남지 않는다. 통과증이 주소에 있어 남과 나눠 쓰지 않게 private
  return new Response(await data.arrayBuffer(), { headers: { "Content-Type": type, "Cache-Control": "private, max-age=3600", ...sandboxed } });
}

export async function GET(request: Request, { params }: { params: Promise<{ path: string[] }> }) {
  const parts = (await params).path ?? [];
  if (isTeacherDeck(parts[0])) {
    if (parts.slice(2).some((p) => !/^[A-Za-z0-9_][A-Za-z0-9_.-]{0,120}$/.test(p))) return notFound();
    return teacherDeck(parts);
  }
  // 점으로 시작하는 이름(.., .env 등)과 이상한 글자는 받지 않는다
  if (!parts.length || parts.some((p) => !/^[A-Za-z0-9_][A-Za-z0-9_.-]{0,120}$/.test(p))) return notFound();
  if (process.env.LECTURE_FILES === "storage") return fromStorage(request, parts);
  let file = path.join(ROOT, ...parts);
  if (!file.startsWith(ROOT + path.sep)) return notFound();
  try {
    if ((await stat(file)).isDirectory()) file = path.join(file, "index.html");
  } catch {
    return fromStorage(request, parts);
  }
  try {
    const type = TYPES[path.extname(file).toLowerCase()];
    if (!type) return notFound();
    const body = await readFile(file);
    return new Response(body, { headers: { "Content-Type": type, "Cache-Control": "no-store", ...HEADERS } });
  } catch {
    return notFound();
  }
}
