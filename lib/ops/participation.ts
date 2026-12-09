// CLS-72 운영진 화면(/ops): 실시간 수업 한 번의 참여도. 숫자 계산은 강사 화면과 같은 computeStudentStats를 쓴다.
// 2026-12-09 사용자 「학생이름, 결과물 내용, 채팅도 봐야」「운영사도 학생관리 해야되는 입장」 → 학생별 표·결과물도 담는다.
// 탭 식별자(responderId·ownerId)와 좋아요 누른 사람, AI 일지는 담지 않는다.

import type { Deck, LabPost, QuizResponse } from '../types';
import type { SurveyResponse } from '../lecture/survey';
import { computeStudentStats, type ChatCounts } from '../lecture/studentStats.ts';

export interface OpsItem {
  slideNo: number;
  no: number;
  /** 문항 글 앞부분(60자) */
  question: string;
  answered: number;
  /** 정답이 정해진 문항만. 설문형이면 null */
  correct: number | null;
  rate: number | null;
}

export interface OpsStudent {
  name: string;
  named: boolean;
  participation: number | null;
  accuracy: number | null;
  quizAnswered: number;
  posts: number;
  chats: number;
}

export interface OpsPost {
  slideNo: number;
  /** 실습 슬라이드 제목(없으면 빈 글) */
  lab: string;
  authorName: string;
  description: string;
  imageUrl: string | null;
  likes: number;
}

export interface OpsSession {
  /** 참여 인원 수 */
  studentCount: number;
  quizItemsRun: number;
  activitiesRun: number;
  posts: number;
  averageAccuracy: number | null;
  averageParticipation: number | null;
  items: OpsItem[];
  students: OpsStudent[];
  postList: OpsPost[];
}

export interface OpsInput {
  deck: Deck | null;
  responses: QuizResponse[];
  posts: LabPost[];
  surveyResponses?: SurveyResponse[];
  wordResponses?: { slideId: string; responderId: string; word: string }[];
  roster?: Record<string, { name: string; at: number }>;
}

const sameSet = (a: number[], b: number[]) => a.length === b.length && a.every((x) => b.includes(x));
const clip = (s: string, n = 60) => (s.length > n ? `${s.slice(0, n)}…` : s);

export function opsSession(state: OpsInput, chat: ChatCounts = {}): OpsSession {
  const { summary, students } = computeStudentStats(state, chat);
  // 문항별: 같은 탭이 여러 번 답했으면 마지막 답만
  const last = new Map<string, QuizResponse>();
  for (const r of state.responses) {
    const k = `${r.itemId}|${r.responderId}`;
    const prev = last.get(k);
    if (!prev || prev.createdAt <= r.createdAt) last.set(k, r);
  }
  const byItem = new Map<string, QuizResponse[]>();
  for (const r of last.values()) byItem.set(r.itemId, [...(byItem.get(r.itemId) ?? []), r]);

  const items: OpsItem[] = [];
  for (const slide of state.deck?.slides ?? []) {
    for (const item of slide.items) {
      const rs = byItem.get(item.id) ?? [];
      if (rs.length === 0) continue; // 진행하지 않은 문항은 뺀다
      const graded = item.answers.length > 0;
      const correct = graded ? rs.filter((r) => sameSet(r.choiceIndices ?? [r.choiceIndex], item.answers)).length : null;
      items.push({
        slideNo: slide.slideNo, no: item.no, question: clip(item.question.replace(/\s+/g, ' ').trim()),
        answered: rs.length, correct, rate: correct === null ? null : Math.round((correct / rs.length) * 100),
      });
    }
  }
  const titles = new Map((state.deck?.slides ?? []).map((sl) => [sl.slideNo, sl.title]));
  const postList: OpsPost[] = state.posts.filter((p) => p.ownerId !== 'seed').map((p) => ({
    slideNo: p.slideNo, lab: titles.get(p.slideNo) ?? '', authorName: p.authorName.trim() || '익명',
    description: p.description, imageUrl: p.imageUrl, likes: p.likes?.length ?? 0,
  }));
  return {
    studentCount: summary.students, quizItemsRun: summary.quizItemsRun, activitiesRun: summary.activitiesRun,
    posts: summary.posts, averageAccuracy: summary.averageAccuracy, averageParticipation: summary.averageParticipation, items,
    students: students.map((st) => ({ name: st.name, named: st.named, participation: st.participation, accuracy: st.accuracy, quizAnswered: st.quizAnswered, posts: st.posts, chats: st.chats })),
    postList,
  };
}

/** 운영진 화면은 operator 또는 admin 역할만 */
export function canSeeOps(roles: readonly string[]): boolean {
  return roles.includes('operator') || roles.includes('admin');
}

/** 채팅 기록 → 이름별 글 수(학생 통계용) */
export function chatCountsOf(messages: { name: string; role: string; text: string }[]): ChatCounts {
  const out: ChatCounts = {};
  for (const m of messages) {
    if (m.role !== 'student') continue;
    const c = (out[m.name] ??= { count: 0, samples: [] });
    c.count += 1;
  }
  return out;
}
