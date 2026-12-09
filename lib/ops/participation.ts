// CLS-72 운영진 화면(/ops): 실시간 수업 한 번의 참여도를 이름 없이 숫자로만 만든다.
// 학생 이름·탭 식별자·결과물 내용·채팅은 담지 않는다. 숫자 계산은 강사 화면과 같은 computeStudentStats를 쓴다.

import type { Deck, LabPost, QuizResponse } from '../types';
import type { SurveyResponse } from '../lecture/survey';
import { computeStudentStats } from '../lecture/studentStats.ts';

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

export interface OpsSession {
  students: number;
  quizItemsRun: number;
  activitiesRun: number;
  posts: number;
  averageAccuracy: number | null;
  averageParticipation: number | null;
  items: OpsItem[];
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

export function opsSession(state: OpsInput): OpsSession {
  const { summary } = computeStudentStats(state);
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
  return {
    students: summary.students, quizItemsRun: summary.quizItemsRun, activitiesRun: summary.activitiesRun,
    posts: summary.posts, averageAccuracy: summary.averageAccuracy, averageParticipation: summary.averageParticipation, items,
  };
}

/** 운영진 화면은 operator 또는 admin 역할만 */
export function canSeeOps(roles: readonly string[]): boolean {
  return roles.includes('operator') || roles.includes('admin');
}
