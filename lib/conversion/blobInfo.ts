import { head } from "@vercel/blob";

/**
 * 올린 파일의 크기 · 종류를 확인한다.
 * 2026-12-21 운영에서 @vercel/blob 의 head()가 「Access denied」로 실패해(PDF 올리기는 정상) PPT 변환이 전부 막혔다.
 * 공개(public) 파일이라 주소를 알면 HTTP HEAD로 같은 정보를 읽을 수 있으므로, 주소가 있으면 그쪽을 먼저 쓰고 안 되면 head()로 돌아간다.
 */
export async function blobInfo(pathname: string, url?: string | null): Promise<{ url: string; size: number; contentType: string }> {
  if (url) {
    try {
      // HEAD에 Content-Length가 빠지는 경우가 있어 1바이트 범위 요청으로 전체 크기(Content-Range의 /총크기)를 읽는다
      const r = await fetch(url, { headers: { Range: "bytes=0-0" }, cache: "no-store", signal: AbortSignal.timeout(8000) });
      const total = Number(/\/(\d+)$/.exec(r.headers.get("content-range") ?? "")?.[1] ?? (r.status === 200 ? r.headers.get("content-length") : NaN));
      await (r.status === 206 ? r.arrayBuffer() : r.body?.cancel()); // 1바이트라 끝까지 읽는다(본문을 취소하면 서버에서 응답이 멈춘 적이 있다)
      if ((r.status === 206 || r.status === 200) && Number.isFinite(total) && total > 0) return { url, size: total, contentType: (r.headers.get("content-type") ?? "").split(";")[0].trim() };
    } catch { /* 아래 head()로 */ }
  }
  const h = await head(url ?? pathname);
  return { url: h.url, size: h.size, contentType: h.contentType };
}

/** 같은 저장소에 있는 다른 파일 주소 — 원본 주소(https://<store>.public.blob.vercel-storage.com/…)의 앞부분을 빌린다 */
export function siblingUrl(knownUrl: string | undefined | null, pathname: string): string | null {
  try { return knownUrl ? `${new URL(knownUrl).origin}/${pathname}` : null; } catch { return null; }
}

export function isOwnBlobUrl(url: string | undefined, pathname: string): url is string {
  try { const u = new URL(url ?? ""); return u.protocol === "https:" && u.hostname.endsWith(".public.blob.vercel-storage.com") && u.pathname === `/${pathname}`; } catch { return false; }
}
