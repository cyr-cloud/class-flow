import { handleUpload, type HandleUploadBody } from "@vercel/blob/client";
import { ConversionQueue, conversionEnabled } from "@/lib/conversion/queue";
import { storeIdOf } from "@/lib/live/periods";
import { isTeacher, readSession, validId } from "@/lib/live/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// PPT 원본(암호화본) 올리기 토큰 — PDF 올리기(/api/slides)와 같은 handleUpload 방식.
// 2026-12-21 운영에서 미리 만든 토큰으로 put 하던 예전 방식이 「Vercel Blob: Access denied」로 실패해서 바꿨다.
export async function POST(request: Request) {
  if (!conversionEnabled()) return Response.json({ error: "서버 PPT 변환을 준비 중이에요. PDF를 올려 주세요." }, { status: 503 });
  try {
    const body = await request.json() as HandleUploadBody;
    const result = await handleUpload({ request, body,
      onBeforeGenerateToken: async (pathname, payload) => {
        const { sessionId, id } = JSON.parse(payload ?? "{}") as { sessionId?: string; id?: string };
        if (!sessionId || !validId(sessionId) || typeof id !== "string") throw new Error("수업 코드를 확인해 주세요.");
        const session = await readSession(sessionId, true);
        if (!session || !isTeacher(session, request.headers.get("x-teacher-token") ?? "")) throw new Error("강사 권한이 필요합니다.");
        const job = await new ConversionQueue().get(id);
        if (!job || job.sessionId !== storeIdOf(sessionId) || job.status !== "uploading" || pathname !== job.sourcePath) throw new Error("잘못된 업로드 요청이에요.");
        return { allowedContentTypes: ["application/octet-stream"], maximumSizeInBytes: job.inputBytes, addRandomSuffix: false, allowOverwrite: true, validUntil: Date.now() + 15 * 60_000 };
      },
    });
    return Response.json(result);
  } catch (e) {
    return Response.json({ error: e instanceof Error ? e.message : "업로드를 준비하지 못했어요." }, { status: 400 });
  }
}
