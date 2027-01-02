import {test} from 'node:test';
import assert from 'node:assert/strict';
import {existsSync} from 'node:fs';
import {ICON_MAX,isDocKey,isTeamIcon,membersTemplate,periodLabel,TEAM_ICONS,teamIconSrc,teamPath,teamsOfWeek} from '../lib/course/teamPages.ts';
import {monthCells,shiftMonth} from '../lib/course/calendar.ts';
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
 assert.ok(isDocKey('daily:2027-01-03')); assert.ok(isDocKey('feedback:2027-01-03')); assert.ok(!isDocKey('feedback:x')); for(const k of ['doc:nope','daily:x','rules2',''])assert.ok(!isDocKey(k));
});
test('team icon: 준비된 그림, 올린 사진만 되고 다른 주소와 큰 그림은 막는다',()=>{
 for(const i of TEAM_ICONS){assert.ok(isTeamIcon('preset:'+i.id));assert.ok(existsSync(new URL(`../public/ui/team/icon-${i.id}.webp`,import.meta.url)),i.id);}
 const ok='data:image/webp;base64,'+'A'.repeat(100);
 assert.ok(isTeamIcon(ok)); assert.equal(teamIconSrc({id:'a',icon:ok}),ok);
 for(const x of ['preset:nope','https://a.b/c.png','data:image/svg+xml;base64,AAAA','data:text/html;base64,AAAA','data:image/webp;base64,'+'A'.repeat(ICON_MAX)])assert.ok(!isTeamIcon(x),x.slice(0,40));
 assert.match(teamIconSrc({id:'abc',icon:''}),/^\/ui\/team\/icon-[a-z]+\.webp$/); assert.match(teamIconSrc({id:'abc',icon:'javascript:1'}),/^\/ui\/team\//);
});
test('달력: 첫 요일과 마지막 날, 해가 바뀌는 달',()=>{
 const jan=monthCells('2027-01'); assert.equal(jan.indexOf('2027-01-01'),5); assert.equal(jan.length%7,0); assert.equal(jan.filter(Boolean).length,31);
 assert.equal(monthCells('2028-02').filter(Boolean).at(-1),'2028-02-29');
 assert.equal(shiftMonth('2027-01',-1),'2026-12'); assert.equal(shiftMonth('2026-12',1),'2027-01');
});
test('labels',()=>{
 assert.equal(teamPath('a',null,'t'),'/courses/a/team/t'); assert.equal(teamPath('a','k'),'/courses/a/team?key=k');
 assert.equal(periodLabel({starts_on:'2027-01-05',ends_on:'2027-02-10'}),'1월 5일 ~ 2월 10일');
 assert.ok(membersTemplate(['가|나']).includes('| 가나 |'));
});
