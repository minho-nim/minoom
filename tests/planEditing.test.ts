import {describe,it,expect} from 'vitest';
import {planScale,zoomPlan,snapPlacement} from '../src/planEditing';
import {initial,validPlacement,type HomeData} from '../src/domain';
import {PlacementHistory} from '../src/placementHistory';
describe('평면도 손가락 확대',()=>{
 it('두 손가락 사이의 집 좌표를 유지하면서 확대와 화면 이동을 함께 계산한다',()=>{
  const v={x:1,z:-1,zoom:2},s={width:360,height:400},a={x:-80,y:40},b={x:-60,y:65};
  const next=zoomPlan(v,s,a,b,1.5),before=planScale(v,s),after=planScale(next,s);
  expect(next.zoom).toBe(3);expect(next.x+b.x/after).toBeCloseTo(v.x+a.x/before);expect(next.z+b.y/after).toBeCloseTo(v.z+a.y/before);
 });
 it('확대 한도와 잘못된 입력을 제한하고 한도에서도 두 손가락 이동을 유지한다',()=>{
  const v={x:0,z:0,zoom:6},s={width:400,height:400};
  const next=zoomPlan(v,s,{x:0,y:0},{x:10,y:0},2);expect(next.zoom).toBe(6);expect(next.x).toBeLessThan(0);
  expect(zoomPlan(v,s,{x:0,y:0},{x:0,y:0},.01).zoom).toBe(1);expect(zoomPlan(v,s,{x:0,y:0},{x:0,y:0},NaN)).toEqual(v);
 });
});
describe('가까운 벽과 가구 맞춤',()=>{
 const item=initial.items.find(i=>i.id==='i8')!,base=initial.placements.find(p=>p.id==='p8')!;
 const empty:HomeData={...initial,placements:[],items:[item]};
 it('벽 표면에서 4cm를 두고 맞추며 공통 충돌 검사를 통과한다',()=>{
  const p={...base,x:5.6,z:-2};const r=snapPlacement(p,item,empty);
  expect(r.placement.x).toBeCloseTo(5.605);expect(r.guides).toContainEqual({axis:'x',value:5.92});expect(validPlacement(r.placement,item,empty)).toBe(true);expect(p.x).toBe(5.6);
 });
 it('근처 가구와 맞추지만 먼 가구에는 끌려가지 않는다',()=>{
  const target={...base,id:'other',x:3,z:-2};const data={...empty,placements:[target]};
  const r=snapPlacement({...base,x:3.6,z:-2},item,data);expect(r.placement.x).toBeCloseTo(3.59);expect(r.guides.length).toBeGreaterThan(0);expect(validPlacement(r.placement,item,data)).toBe(true);
  const far={...base,x:4.5,z:-2};expect(snapPlacement(far,item,data)).toEqual({placement:far,guides:[]});
 });
 it('맞춤 때문에 겹치는 후보는 적용하지 않는다',()=>{
  const data={...empty,placements:[{...base,id:'other',x:3,z:-2}]};
  const p={...base,x:3.1,z:-2};const r=snapPlacement(p,item,data);expect(r.placement).toEqual(p);expect(r.guides).toEqual([]);
 });
});
describe('저장 배치 되돌리기',()=>{
 const a=initial.placements.slice(0,2),b=a.map((p,i)=>i===0?{...p,x:p.x+.1}:p),c=b.slice(1);
 it('이동·삭제를 순서대로 취소·복구하며 원본은 변경하지 않는다',()=>{
  const h=new PlacementHistory();h.record(a,b);h.record(b,c);expect(h.preview('undo',c)).toEqual(b);h.accept('undo');expect(h.preview('undo',b)).toEqual(a);h.accept('undo');expect(h.canUndo).toBe(false);expect(h.preview('redo',a)).toEqual(b);h.accept('redo');expect(h.preview('redo',b)).toEqual(c);
 });
 it('저장 실패 시 accept하지 않으면 재시도할 수 있다',()=>{
  const h=new PlacementHistory();h.record(a,b);expect(h.preview('undo',b)).toEqual(a);expect(h.preview('undo',b)).toEqual(a);expect(h.canRedo).toBe(false);
 });
 it('새 수정은 다시 실행을 비우고 외부 변경은 덮어쓰지 않는다',()=>{
  const h=new PlacementHistory();h.record(a,b);h.preview('undo',b);h.accept('undo');h.record(a,c);expect(h.canRedo).toBe(false);expect(h.preview('undo',b)).toBeNull();expect(h.canUndo).toBe(false);
 });
 it('배치 추가를 취소·복구하고 보관된 기록을 외부 수정에서 보호한다',()=>{
  const h=new PlacementHistory();const next=[...a,{...a[0],id:'new'}];h.record(a,next);next[2].x=99;const result=h.preview('undo',[...a,{...a[0],id:'new'}])!;expect(result).toEqual(a);result[0].x=99;expect(h.preview('undo',[...a,{...a[0],id:'new'}])).toEqual(a);
 });
});
