// 오피스 「내 과정」 게시판(GAME-285). 본인 과정만 · 역할 · 과정 홈 주소 · 다음 수업.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {buildCourseBoard, nextDayText} from '../lib/course/courseBoard.ts';
import {OFFICE_COURSE_BOARD, TEAM_QUIZ_BOARD_SPOT, nearCourseBoard} from '../lib/space/office.ts';

const C = (id, visibility = 'public', extra = {}) => ({id, slug: `s-${id}`, title: `과정 ${id}`, org: '기관', visibility, access_key: `key-${id}`, ...extra});
const today = '2026-12-24';

test('역할이 여럿이면 높은 쪽, 다음 수업이 가까운 과정부터', () => {
  const rows = buildCourseBoard({
    roles: [{courseId: 'a', role: 'student'}, {courseId: 'a', role: 'manager'}, {courseId: 'b', role: 'owner'}, {courseId: 'c', role: 'student'}],
    courses: [C('a'), C('b'), C('c')],
    days: [{course_id: 'a', day: '2027-01-05', visible: true}, {course_id: 'b', day: '2026-12-26', visible: true}, {course_id: 'b', day: '2026-12-20', visible: true}],
    today,
  });
  assert.deepEqual(rows.map((r) => [r.slug, r.roleLabel, r.nextDay]), [['s-b', '주강사', '2026-12-26'], ['s-a', '운영매니저', '2027-01-05'], ['s-c', '학생', null]]);
});

test('과정 홈 주소: 링크 있는 사람만 과정은 열쇠 포함, 공개는 열쇠 없음', () => {
  const [pub, unl] = buildCourseBoard({roles: [{courseId: 'p', role: 'student'}, {courseId: 'u', role: 'student'}], courses: [C('p'), C('u', 'unlisted')], days: [], today}).sort((x, y) => x.slug.localeCompare(y.slug));
  assert.equal(pub.href, '/courses/s-p');
  assert.equal(unl.href, '/courses/s-u?key=key-u');
});

test('준비 중 과정: 학생에게는 안 보이고, 팀원은 수업 관리 페이지로', () => {
  assert.deepEqual(buildCourseBoard({roles: [{courseId: 'd', role: 'student'}], courses: [C('d', 'draft')], days: [], today}), []);
  const [r] = buildCourseBoard({roles: [{courseId: 'd', role: 'assistant'}], courses: [C('d', 'draft')], days: [], today});
  assert.equal(r.href, '/me/courses/s-d');
  assert.equal(r.ready, false);
});

test('학생에게는 숨긴 차시를 다음 수업으로 보이지 않는다', () => {
  const days = [{course_id: 'a', day: '2026-12-25', visible: false}, {course_id: 'a', day: '2026-12-30', visible: true}];
  assert.equal(buildCourseBoard({roles: [{courseId: 'a', role: 'student'}], courses: [C('a')], days, today})[0].nextDay, '2026-12-30');
  assert.equal(buildCourseBoard({roles: [{courseId: 'a', role: 'owner'}], courses: [C('a')], days, today})[0].nextDay, '2026-12-25');
});

test('역할 목록에 없는 과정은 courses에 있어도 안 나온다', () => {
  assert.deepEqual(buildCourseBoard({roles: [], courses: [C('x')], days: [], today}), []);
});

test('다음 수업 한 줄', () => {
  assert.equal(nextDayText('2026-12-26'), '다음 수업 12월 26일(토)');
  assert.equal(nextDayText(null), '다음 수업 일정 없음');
});

test('API는 세션 본인 것만: 사람을 고르는 입력이 없고, 로그인 안 하면 401', () => {
  const route = readFileSync(new URL('../app/api/me/course-board/route.ts', import.meta.url), 'utf8');
  assert.match(route, /export async function GET\(\)/, '요청에서 아무것도 읽지 않는다');
  assert.match(route, /status: 401/);
  const store = readFileSync(new URL('../lib/course/courseBoardStore.ts', import.meta.url), 'utf8');
  assert.match(store, /auth\.getUser\(\)/);
  assert.match(store, /eq\('owner_id', uid\)/);
  assert.match(store, /eq\('user_id', uid\)/);
  assert.match(store, /listMyJoins\(client\)/, '학생 과정은 본인 세션으로 읽은 class_joins에서만');
});

test('게시판 자리: 벽(사람이 다니는 곳 위)에 있고 조별 퀴즈 리더보드와 겹치지 않는다', () => {
  const left = OFFICE_COURSE_BOARD.x - OFFICE_COURSE_BOARD.width / 2;
  assert.ok(OFFICE_COURSE_BOARD.y <= 1037, '오피스 걸을 수 있는 곳(top 1037) 위');
  assert.ok(left > TEAM_QUIZ_BOARD_SPOT.left + TEAM_QUIZ_BOARD_SPOT.width, '리더보드 오른쪽으로 떨어져 있다');
  assert.ok(nearCourseBoard({x: 3700, y: 1180}));
  assert.ok(!nearCourseBoard({x: 2600, y: 1180}));
});
