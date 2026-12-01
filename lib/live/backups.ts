import { kv } from "./storage";
import type { LiveState } from "./types";
import { hideIds } from "./pseudonym";

export const BACKUP_INTERVAL = 5 * 60_000;
export interface BackupSummary {
  revision: number; savedAt: number; reason: string; name: string; answers: number;
}
export interface LessonBackup { summary: BackupSummary; state: LiveState }
const indexKey = (id: string) => `backup-index:${id}`;
const dataKey = (id: string, revision: number) => `backup:${id}:${revision}`;

export async function listBackups(id: string): Promise<BackupSummary[]> {
  return JSON.parse(await kv().get(indexKey(id)) ?? "[]");
}
async function readStored(id: string, revision: number): Promise<LessonBackup | null> {
  const raw = await kv().get(dataKey(id, revision));
  return raw ? JSON.parse(raw) : null;
}
/** 내려받는 백업에는 참여자 식별자 대신 가명이 들어간다. 저장소의 원본은 그대로라 거기서 복구하면 «내 글»도 이어진다 */
export async function readBackup(id: string, revision: number): Promise<LessonBackup | null> {
  const backup = await readStored(id, revision);
  if (!backup) return null;
  const { teacherToken } = JSON.parse(await kv().get(`session:${id}`) ?? "{}") as { teacherToken?: string };
  if (!teacherToken) return null;
  const { responses, posts, surveyResponses, wordResponses, reactions } = hideIds(backup.state, teacherToken, true);
  return { ...backup, state: { ...backup.state, responses, posts, surveyResponses, wordResponses, reactions } };
}

export async function saveBackup(id: string, state: LiveState, reason: string) {
  // Explicit fields keep teacher credentials out of exported archives.
  const snapshot: LiveState = {
    session: state.session, deck: state.deck, revision: state.revision,
    responses: state.responses, posts: state.posts,
    wordResponses: state.wordResponses ?? [], surveyResponses: state.surveyResponses ?? [], reactions: [],
  };
  const summary: BackupSummary = {
    revision: state.revision, savedAt: Date.now(), reason,
    name: state.session.title || state.session.pdfName || "수업",
    answers: state.responses.length + (state.wordResponses?.length ?? 0) + (state.surveyResponses?.length ?? 0),
  };
  // Immutable revision snapshots have no automatic expiry. Never overwrite a backup.
  await kv().compareAndSet(dataKey(id, state.revision), null, JSON.stringify({ summary, state: snapshot }));
  const saved = await readStored(id, state.revision);
  if (!saved) throw new Error("수업 백업을 저장하지 못했어요. 기존 자료는 유지됩니다.");
  for (let attempt = 0; attempt < 12; attempt++) {
    const previous = await kv().get(indexKey(id));
    const entries: BackupSummary[] = JSON.parse(previous ?? "[]");
    if (entries.some(entry => entry.revision === state.revision)) return;
    entries.push(saved.summary);
    entries.sort((a, b) => b.revision - a.revision);
    if (await kv().compareAndSet(indexKey(id), previous, JSON.stringify(entries))) return;
  }
  throw new Error("백업 목록 저장이 지연됐어요. 다시 시도해 주세요.");
}
