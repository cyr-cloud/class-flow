import {test} from 'node:test';
import assert from 'node:assert/strict';
import {groupWeeks,rosterTeams,weekRanking} from '../lib/course/weekRanking.ts';
test('weeks: 소개의 N주차가 먼저, 없으면 월요일 기준',()=>{
 const d=(day,summary='')=>({day,summary});
 const w=groupWeeks([d('2027-01-18','4주차 4일 · 발표'),d('2027-01-13','4주차 1일'),d('2027-01-12','3주차 4일'),d('2027-02-07'),d('2027-02-01'),d('2027-02-08')]);
 assert.deepEqual(w.map(x=>[x.id,x.label,x.days.length]),[['w3','3주차',1],['w4','4주차',2],['2027-02-01','2월 1일 주',2],['2027-02-08','2월 8일 주',1]]);
});
test('roster: 조와 이름 칸이 있는 표만, 숫자 조는 N조',()=>{
 const md='안내\n| 도구 | 링크 |\n|---|---|\n| a | b |\n\n| 조 | 이름 | 배경 |\n|:--|---|---|\n| 1 | **홍길동** | 기획 |\n| 2조 | 김하늘 | |\n|  | 미정 | |';
 assert.deepEqual(rosterTeams(md),[{name:'홍길동',team:'1조'},{name:'김하늘',team:'2조'}]);
 assert.deepEqual(rosterTeams(''),[]);
});
const R=[{name:'홍길동',team:'1조'},{name:'김하늘',team:'1조'},{name:'이바다',team:'2조'},{name:'박별',team:'3조'},{name:'최달',team:'3조'},{name:'최달',team:'2조'}];
test('people: 날마다 더하고 적는 방법이 달라도 한 사람, 동점은 같은 등수',()=>{
 const {people}=weekRanking([[{name:'홍길동',score:5},{name:'이바다',score:9}],[{name:'1조 홍 길동님',score:4},{name:'손님',score:2}]],R);
 assert.deepEqual(people.map(p=>[p.rank,p.name,p.team,p.score,p.days]),[[1,'이바다','2조',9,1],[1,'홍길동','1조',9,2],[3,'손님','',2,1]]);
});
test('teams: 명단 인원으로 나눈 평균, 이름이 겹치면 팀에 넣지 않는다',()=>{
 const {teams,unmatched}=weekRanking([[{name:'홍길동',score:10},{name:'이바다',score:12},{name:'최달',score:7}]],R);
 assert.deepEqual(teams.map(t=>[t.rank,t.name,t.average,t.total,t.joined,t.members]),[[1,'2조',6,12,1,2],[2,'1조',5,10,1,2],[3,'3조',0,0,0,2]]);
 assert.deepEqual(unmatched,['최달']);
});
test('empty: 점수나 명단이 없어도 된다',()=>{
 assert.deepEqual(weekRanking([[]],[]),{people:[],teams:[],unmatched:[]});
 assert.deepEqual(weekRanking([[{name:'a',score:1}]],[]).unmatched,[]);
});
