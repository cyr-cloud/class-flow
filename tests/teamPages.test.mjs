import {test} from 'node:test';
import assert from 'node:assert/strict';
import {isDocKey,membersTemplate,periodLabel,teamPath,teamsOfWeek} from '../lib/course/teamPages.ts';
import {TEAM_STAGES} from '../lib/course/teamTemplates.ts';
const P=(title,starts_on,ends_on,teams)=>({id:title,title,starts_on,ends_on,guide_md:'',teams:teams.map(([name,members])=>({id:name,name,join_code:'',members,docs:0,lastAt:null,lastDaily:null}))});
test('teamsOfWeek: 그 주와 가장 많이 겹치는 기간, 같으면 늦게 시작한 기간, 팀원이 없으면 건너뜀',()=>{
 const ps=[P('중간','2027-01-04','2027-01-15',[['1팀',['가']]]),P('최종','2027-01-15','2027-02-20',[['A팀',['가','나']]]),P('빈','2027-02-01','2027-02-28',[['1팀',[]]])];
 assert.equal(teamsOfWeek(ps,['2027-01-13','2027-01-14','2027-01-15']).title,'중간');
 assert.equal(teamsOfWeek(ps,['2027-01-15']).title,'최종');
 assert.deepEqual(teamsOfWeek(ps,['2027-02-03']).roster,[{name:'가',team:'A팀'},{name:'나',team:'A팀'}]);
 assert.equal(teamsOfWeek(ps,['2027-03-01']),null);
});
test('docs: 27개 모두 저장할 수 있는 이름, DB 검사 모양과 길이에 맞는다',()=>{
 const docs=TEAM_STAGES.flatMap(s=>s.docs);
 assert.equal(docs.length,27); assert.equal(new Set(docs.map(d=>d.slug)).size,27);
 for(const d of docs){assert.match(d.slug,/^[a-z0-9-]{2,30}$/);assert.ok(isDocKey('doc:'+d.slug));}
 assert.ok(isDocKey('daily:2027-01-03')); for(const k of ['doc:nope','daily:x','rules2',''])assert.ok(!isDocKey(k));
});
test('labels',()=>{
 assert.equal(teamPath('a',null,'t'),'/courses/a/team/t'); assert.equal(teamPath('a','k'),'/courses/a/team?key=k');
 assert.equal(periodLabel({starts_on:'2027-01-05',ends_on:'2027-02-10'}),'1월 5일 ~ 2월 10일');
 assert.ok(membersTemplate(['가|나']).includes('| 가나 |'));
});
