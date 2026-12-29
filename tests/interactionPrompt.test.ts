import {describe,it,expect} from 'vitest';
import {getInteractionPrompt} from '../src/interactionPrompt';
import {initial,type HomeData} from '../src/domain';
const standing=(x:number,z:number)=>({x,z,action:'idle',seat:''});
describe('실제 이용 가능 여부 안내',()=>{
 it('벽 너머의 소파는 이용 가능 표시를 하지 않는다',()=>{
  expect(getInteractionPrompt(standing(-4.5,-.3),initial)).toMatchObject({label:'가까운 가구 이용',available:false});
 });
 it('접근 가능한 가구 이름과 앉기를 함께 표시한다',()=>{
  expect(getInteractionPrompt(standing(-3.5,2.2),initial)).toMatchObject({label:'소파에 앉기',detail:'패브릭 소파',available:true});
 });
 it('문이 가까우면 가구보다 문 안내를 우선한다',()=>{
  expect(getInteractionPrompt(standing(-1.5,.6),initial)).toMatchObject({label:'문 닫기',detail:'침실 문',available:true});
 });
 it('사용 중인 1인 좌석은 이용 버튼을 활성화하지 않는다',()=>{
  const chair=initial.items.find(i=>i.kind==='의자')!;
  const data:HomeData={...initial,items:[chair],placements:[{id:'chair',itemId:chair.id,x:-2,z:3,rotation:0,scale:1}]};
  expect(getInteractionPrompt(standing(-2,4),data,'chair')).toMatchObject({label:'의자에 앉기',detail:'상대방이 사용 중이에요',available:false});
 });
 it('앉은 자리에서 안전한 출구가 없으면 일어나기를 활성화하지 않는다',()=>{
  const data:HomeData={...initial,placements:[]};
  expect(getInteractionPrompt({x:100,z:100,action:'sit',seat:'missing'},data)).toMatchObject({label:'일어나기',available:false});
 });
});
