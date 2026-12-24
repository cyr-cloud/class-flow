import {test} from 'node:test';
import assert from 'node:assert/strict';
import {calendarIcon, calendarLabel, calendarTopic, monthsBetween} from '../lib/course/calendar.ts';

test('calendar spans every month between the first and last class day', () => {
  assert.deepEqual(monthsBetween(['2027-01-07', '2026-12-21', '2027-03-02']), ['2026-12', '2027-01', '2027-02', '2027-03']);
  assert.deepEqual(monthsBetween([]), []);
});

test('calendar label is the short head of the topic, or the kind', () => {
  assert.equal(calendarLabel({summary: '3주차 1일 · AI 골든벨 출전', kind: 'class'}), '3주차 1일');
  assert.equal(calendarLabel({summary: '', kind: 'off'}), '휴강');
});

test('달력 칸 두 번째 줄 = 주제', () => {
  assert.equal(calendarTopic({ summary: '4주차 2일 · 공급업체 청구 지급검수' }), '공급업체 청구 지급검수');
  assert.equal(calendarTopic({ summary: '' }), '');
  assert.equal(calendarTopic({ summary: '수업' }), '');
});

test('달력 아이콘 — 휴강 🏖️, 자기주도학습일 🌱', () => {
  assert.equal(calendarIcon({ kind: 'off', summary: '설 연휴 휴강' }), '🏖️');
  assert.equal(calendarIcon({ kind: 'project', summary: '4주차 5일 · 자기주도학습일 (TA 운영)' }), '🌱');
  assert.equal(calendarIcon({ kind: 'class', summary: '6주차 2일 · Trajectory 평가' }), '📘');
});
