// 강사가 올린 웹교안 zip을 풀고 검사한다 (서버 전용). 저장 · 차시 연결은 app/api/teacher-decks에서.
import { unzipSync } from "fflate";
import { cleanWebParts, parseWebDeckHtml, parseWebDeckNotes } from "./webDeck.ts";
import { cleanZipPath, stripCommonFolder, TEACHER_DECK_LIMITS } from "./teacherDeck.ts";

export interface DeckFile { path: string; bytes: Uint8Array }
export interface DeckCheck {
  files: DeckFile[];
  skipped: string[];
  title: string;
  slides: number;
  quizzes: number;
  labs: number;
  notesMissing: number[];
}

/** 격리 문서(출처 "null")에서도 엔진이 클래스플로우와 메시지를 주고받게 고친다 — 새싹 웹교안 엔진의 두 군데. 여러 번 해도 같다 */
export function patchEngine(html: string): string {
  return html
    .replace(/,location\.origin\)/g, ",(location.origin==='null'?'*':location.origin))")
    .replace(/(?<!&&)e\.origin!==location\.origin/g, "(location.origin!=='null'&&e.origin!==location.origin)");
}

export function checkDeckZip(zip: Uint8Array): DeckCheck {
  if (zip.byteLength > TEACHER_DECK_LIMITS.zipBytes) throw new Error("zip은 50MB까지 올릴 수 있어요.");
  let total = 0;
  let count = 0;
  const raw = unzipSync(zip, {
    filter: (f) => {
      if (f.name.endsWith("/") || f.name.startsWith("__MACOSX/") || /(^|\/)\./.test(f.name)) return false;
      count += 1;
      total += f.originalSize;
      if (count > TEACHER_DECK_LIMITS.files + 50) throw new Error(`파일은 ${TEACHER_DECK_LIMITS.files}개까지예요.`);
      if (f.originalSize > TEACHER_DECK_LIMITS.fileBytes) throw new Error(`${f.name}: 파일 하나는 40MB까지예요.`);
      if (total > TEACHER_DECK_LIMITS.totalBytes) throw new Error("압축을 푼 크기가 120MB를 넘어요.");
      return true;
    },
  });
  const names = Object.keys(raw);
  const prefix = stripCommonFolder(names);
  const files: DeckFile[] = [];
  const skipped: string[] = [];
  for (const name of names) {
    if (prefix && !name.startsWith(prefix)) { skipped.push(name); continue; }
    const rel = cleanZipPath(name.slice(prefix.length));
    if (!rel) { skipped.push(name); continue; }
    files.push({ path: rel, bytes: raw[name] });
  }
  if (files.length > TEACHER_DECK_LIMITS.files) throw new Error(`파일은 ${TEACHER_DECK_LIMITS.files}개까지예요.`);
  const index = files.find((f) => f.path === "index.html");
  if (!index) throw new Error("zip 맨 위(또는 폴더 하나 안)에 index.html이 있어야 해요.");
  const html = patchEngine(new TextDecoder().decode(index.bytes));
  index.bytes = new TextEncoder().encode(html);
  const parsed = parseWebDeckHtml(html);
  if (!parsed.slides.length) throw new Error('index.html에서 장(<section class="s" …>)을 찾지 못했어요. 템플릿 규격을 확인해 주세요.');
  if (parsed.slides.length > 300) throw new Error("웹교안은 300장까지예요.");
  if (!/<script>[\s\S]*cf-ready[\s\S]*<\/script>/.test(html)) throw new Error("클래스플로우 연동 엔진(<script>)이 없어요. 템플릿의 맨 아래 <script>를 지우지 말아 주세요.");
  const parts = cleanWebParts(parsed.parts, parsed.slides.length); // 틀리면 여기서 이유와 함께 멈춘다
  const notes = parseWebDeckNotes(html);
  return {
    files,
    skipped,
    title: parsed.title,
    slides: parsed.slides.length,
    quizzes: Object.values(parts).reduce((n, p) => n + (p.quiz?.filter((q) => !q.p).length ?? 0), 0),
    labs: Object.values(parts).filter((p) => p.lab !== undefined).length,
    notesMissing: notes.map((t, i) => (t ? 0 : i + 1)).filter(Boolean),
  };
}
