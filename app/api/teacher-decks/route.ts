// 강사가 웹교안 zip을 올려 차시에 붙인다 — 2026-12-21 사용자 「이 설계로 만들어」
//  1) prepare: 내 수업 · 내 차시인지 확인하고, 비공개 저장소 _staging/<id>.zip 에 바로 올릴 1회용 주소를 준다(서버로는 zip이 지나가지 않는다)
//  2) commit : 그 zip을 풀어 검사하고(lib/lecture/teacherDeckUpload.ts), t-<12자>/… 로 저장한 뒤 차시 「웹교안 주소」를 바꾼다.
//     예전에 올린 교안(t-…)은 지운다. 올릴 때마다 새 이름이라 브라우저에 남은 옛 화면이 보이지 않는다
// 올린 교안은 격리해서 띄운다(lib/lecture/teacherDeck.ts).

import { randomBytes, randomUUID } from "node:crypto";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { z } from "zod";
import { checkAdmin } from "@/lib/auth/admin";
import { canTeach, parseDate } from "@/lib/course/days";
import { getDay, getManagedCourse } from "@/lib/course/dayStore";
import { SLUG_PATTERN } from "@/lib/course/model";
import { createUserClient } from "@/lib/supabase/server";
import { TEACHER_DECK_LIMITS } from "@/lib/lecture/teacherDeck";
import { checkDeckZip } from "@/lib/lecture/teacherDeckUpload";
import { limitPerHour } from "@/lib/rateLimit";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

const BUCKET = "lecture-decks";
const TYPES: Record<string, string> = {
  ".html": "text/html; charset=utf-8", ".css": "text/css; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml", ".png": "image/png", ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".webp": "image/webp", ".gif": "image/gif",
  ".mp4": "video/mp4", ".webm": "video/webm", ".mp3": "audio/mpeg", ".woff2": "font/woff2", ".pdf": "application/pdf",
};
const Body = z.object({
  action: z.enum(["prepare", "commit"]),
  slug: z.string().regex(SLUG_PATTERN),
  day: z.string().max(10),
  id: z.string().uuid().optional(),
});

function admin(): SupabaseClient {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) throw new Error("교안 저장소가 설정되지 않았어요.");
  return createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
}

/** 저장소 폴더 안 파일을 모두 찾는다(하위 폴더 3단계까지) */
async function listAll(store: SupabaseClient, folder: string, depth = 0): Promise<string[]> {
  const { data } = await store.storage.from(BUCKET).list(folder, { limit: 1000 });
  const out: string[] = [];
  for (const item of data ?? []) {
    const p = `${folder}/${item.name}`;
    if (item.id) out.push(p);
    else if (depth < 3) out.push(...await listAll(store, p, depth + 1));
  }
  return out;
}

export async function POST(request: Request) {
  const limited = await limitPerHour(request, "teacher-decks", "TEACHER_DECK_RATE_PER_HOUR", 30);
  if (limited) return limited;
  try {
    const body = Body.parse(await request.json());
    const date = parseDate(body.day);
    const check = await checkAdmin({ readOnly: false });
    if (!check.userId || !canTeach(check.roles)) return Response.json({ error: "강사 계정만 올릴 수 있어요." }, { status: 403 });
    const client = await createUserClient();
    const course = await getManagedCourse(client, body.slug);
    const day = course && date ? await getDay(client, course.id, date) : null;
    if (!course || !day) return Response.json({ error: "내가 관리하는 수업의 차시에만 올릴 수 있어요." }, { status: 403 });
    const store = admin();

    if (body.action === "prepare") {
      const id = randomUUID();
      const { data, error } = await store.storage.from(BUCKET).createSignedUploadUrl(`_staging/${id}.zip`);
      if (error || !data) throw new Error("올릴 자리를 만들지 못했어요.");
      return Response.json({ id, path: data.path, token: data.token, maxBytes: TEACHER_DECK_LIMITS.zipBytes });
    }

    if (!body.id) throw new Error("올린 파일을 찾지 못했어요.");
    const staging = `_staging/${body.id}.zip`;
    const { data: blob, error: dlError } = await store.storage.from(BUCKET).download(staging);
    if (dlError || !blob) throw new Error("올린 zip을 찾지 못했어요. 다시 올려 주세요.");
    let checked;
    try { checked = checkDeckZip(new Uint8Array(await blob.arrayBuffer())); }
    finally { await store.storage.from(BUCKET).remove([staging]); }

    const deck = `t-${randomBytes(9).toString("base64url").toLowerCase().replace(/[^a-z0-9]/g, "").padEnd(12, "0").slice(0, 12)}`;
    const queue = [...checked.files];
    const workers = Array.from({ length: 6 }, async () => {
      for (let f = queue.shift(); f; f = queue.shift()) {
        const ext = f.path.slice(f.path.lastIndexOf(".")).toLowerCase();
        const { error } = await store.storage.from(BUCKET).upload(`${deck}/${f.path}`, f.bytes, { contentType: TYPES[ext], upsert: true });
        if (error) throw new Error(`${f.path}을(를) 저장하지 못했어요.`);
      }
    });
    try { await Promise.all(workers); }
    catch (e) { const done = await listAll(store, deck); if (done.length) await store.storage.from(BUCKET).remove(done); throw e; }

    const url = `/lectures/${deck}/index.html`; // DB 규칙(class_days_html_url_check): /lectures/<이름>/index.html
    const { data: updated, error: upError } = await client.from("class_days").update({ html_url: url }).eq("id", day.id).select("id");
    if (upError || !updated?.length) {
      const done = await listAll(store, deck); if (done.length) await store.storage.from(BUCKET).remove(done);
      throw new Error("차시에 연결하지 못했어요.");
    }
    // 예전에 이 차시에 올렸던 교안은 지운다
    const old = /^\/lectures\/(t-[a-z0-9]{12})\//.exec(day.html_url ?? "")?.[1];
    if (old && old !== deck) { const files = await listAll(store, old); if (files.length) await store.storage.from(BUCKET).remove(files); }

    return Response.json({
      url, title: checked.title, slides: checked.slides, quizzes: checked.quizzes, labs: checked.labs,
      notesMissing: checked.notesMissing, files: checked.files.length, skipped: checked.skipped.slice(0, 20),
    });
  } catch (e) {
    const message = e instanceof z.ZodError ? "요청을 확인해 주세요." : e instanceof Error ? e.message : "올리지 못했어요.";
    return Response.json({ error: message }, { status: 400 });
  }
}
