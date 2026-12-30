import {test} from 'node:test';
import assert from 'node:assert/strict';
import {participantIds,participantNames,payable} from '../lib/live/participants.ts';
const item={id:'q1',slideNo:1,no:1,question:'Q',options:['a','b'],answers:[0]};
const st=(o)=>({session:{currentSlide:1,revealAnswer:false},deck:{slides:[{slideNo:1,title:'',kind:'quiz',labNo:null,items:[item]}]},responses:[],posts:[],roster:{},...o});
const r=(id,review)=>({itemId:'q1',responderId:id,choiceIndex:0,choiceIndices:[0],createdAt:1,...(review?{review}:{})});
const post=(id,name,review)=>({id:'p'+id,slideNo:2,authorName:name,description:'',imageUrl:null,ownerId:id,createdAt:1,...(review?{review}:{})});
test('names: sections add up, review and lurkers excluded, last answer counts as revealed',()=>{
 const roster={a:{name:'민지',at:0},b:{name:'구경',at:0},c:{name:'복습',at:0}};
 const rows=participantNames([st({roster,responses:[r('a'),r('c',true)]}),st({roster,posts:[post('a','민지')]})]);
 assert.deepEqual(rows,[{name:'민지',score:6}]);
});
test('ids: any live activity, not review, seed or demo',()=>{
 const ids=participantIds([st({responses:[r('a'),r('x',true),r('demo_1')],posts:[post('b',''),post('seed','강사')],surveyResponses:[{responderId:'s'}],wordResponses:[{responderId:'w'}]})]);
 assert.deepEqual([...ids].sort(),['a','b','s','w']);
});
test('payable: one per account, one account per tab, teacher excluded',()=>{
 const ids=new Set(['a','a2','b','t']);
 assert.deepEqual(payable([{user_id:'U1',responder_ids:['z','a','a2']},{user_id:'U2',responder_ids:['a']},{user_id:'U3',responder_ids:['b']},{user_id:'T',responder_ids:['t']},{user_id:'U4',responder_ids:null}],ids,'T'),[{user:'U1',responder:'a'},{user:'U3',responder:'b'}]);
});
