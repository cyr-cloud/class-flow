import {test} from 'node:test';
import assert from 'node:assert/strict';
import {liveRanking,rankScore} from '../lib/lecture/ranking.ts';

const item=(id,answers)=>({id,slideNo:1,no:1,question:'Q',options:['a','b'],answers});
const deck={sessionId:'s',classId:null,source:'md',updatedAt:0,slides:[
 {slideNo:1,title:'퀴즈1',kind:'quiz',labNo:null,boardId:null,items:[item('q1',[0])]},
 {slideNo:2,title:'퀴즈2',kind:'quiz',labNo:null,boardId:null,items:[item('q2',[1])]},
]};
const r=(itemId,responderId,c)=>({itemId,responderId,choiceIndex:c,choiceIndices:[c],createdAt:1});
const base={session:{currentSlide:2,revealAnswer:false},deck,posts:[],
 roster:{a:{name:'민지',at:0},b:{name:'서준',at:0},c:{name:'하린',at:0}},
 responses:[r('q1','a',0),r('q1','b',1),r('q2','a',0),r('q2','b',1)]};

test('score formula',()=>{
 assert.equal(rankScore({quizAnswered:2,quizCorrect:1,surveys:1,words:1,postLabs:1,steps:0,stepItems:0}),9);
});

test('current-slide correctness hidden until reveal',()=>{
 // 2번 슬라이드 정답은 서준(1). 공개 전엔 서준·민지 모두 1번 문항만 반영
 const before=liveRanking(base);
 assert.deepEqual(before.map(x=>[x.name,x.score]),[['민지',4],['서준',2]]);
 const after=liveRanking({...base,session:{currentSlide:2,revealAnswer:true}});
 assert.deepEqual(after.map(x=>[x.name,x.score]),[['민지',4],['서준',4]]);
 assert.deepEqual(after.map(x=>x.rank),[1,1]);
});

test('only named students with points, marks me, keeps me past limit, no ids',()=>{
 const st={...base,responses:[...base.responses,r('q1','z',0)],posts:[{id:'p',slideNo:3,authorName:'하린',description:'',imageUrl:null,ownerId:'c',likes:[],createdAt:1}]};
 const rows=liveRanking(st,'b',1);
 assert.deepEqual(rows.map(x=>x.name),['민지','서준']);
 assert.equal(rows[1].me,true);
 assert.ok(rows.every(x=>Object.keys(x).every(k=>['rank','name','score','me'].includes(k))));
 assert.ok(!liveRanking(st).some(x=>x.name.startsWith('학생')));
});

test('carries the village character look by name',()=>{
 const st={...base,roster:{...base.roster,a:{name:'민지',at:0,look:'12x'}}};
 const rows=liveRanking({...st,session:{currentSlide:2,revealAnswer:true}});
 assert.equal(rows.find(x=>x.name==='민지').look,'12x');
 assert.equal(rows.find(x=>x.name==='서준').look,undefined);
});

test('CLS-91: review answers and posts do not count',()=>{
 const st={...base,responses:[...base.responses,{...r('q1','c',0),review:true}],
  posts:[{id:'p',slideNo:3,authorName:'하린',description:'',imageUrl:null,ownerId:'c',likes:[],review:true,createdAt:1}]};
 assert.ok(!liveRanking(st).some(x=>x.name==='하린'));
});

const labDeck={...deck,slides:[...deck.slides,
 {slideNo:3,title:'실습 1',kind:'lab',labNo:1,boardId:null,items:[]},
 {slideNo:4,title:'실습 1 가이드',kind:'lab',labNo:1,boardId:null,items:[{...item('g1',[]),options:['막1','끝1','막2','끝2','막3','끝3'],progress:true}]},
 {slideNo:5,title:'실습 2',kind:'lab',labNo:2,boardId:null,items:[]},
]};
const score=(st,name)=>liveRanking({...base,deck:labDeck,responses:[],...st}).find(x=>x.name===name)?.score;

test('CLS-138: every checked step is one point, stuck counts too',()=>{
 assert.equal(score({responses:[r('g1','a',0)]},'민지'),1);
 assert.equal(score({responses:[r('g1','a',1)]},'민지'),1);
 assert.equal(score({responses:[r('g1','a',2)]},'민지'),2);
 assert.equal(score({responses:[r('g1','a',5)]},'민지'),3);
});

test('CLS-138: a lab result scores 3 once, across re-uploads, guide slide and second tab',()=>{
 const p=(id,slideNo,ownerId)=>({id,slideNo,authorName:'민지',description:'',imageUrl:null,ownerId,likes:[],createdAt:1});
 const roster={a:{name:'민지',at:0},a2:{name:'민지',at:1}};
 assert.equal(score({roster,posts:[p('1',3,'a'),p('2',3,'a'),p('3',4,'a'),p('4',4,'a2')]},'민지'),3);
 assert.equal(score({roster,posts:[p('1',3,'a'),p('2',5,'a')]},'민지'),6);
});
