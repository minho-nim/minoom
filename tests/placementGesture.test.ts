import {describe,it,expect} from 'vitest';
import {PlacementGesture,hasPlacementChanges,commitPlacement} from '../src/placementEditing';
import {initial,validPlacement} from '../src/domain';
describe('평면도와 3D의 공통 선택 가구 드래그',()=>{
 it('손가락의 잡은 위치를 유지하고 5cm 격자로 움직이며 원본은 바꾸지 않는다',()=>{
  const p=initial.placements[8],before={...p},g=new PlacementGesture();
  expect(g.start(1,p,p.x-.1,p.z-.2)).toBe(true);
  expect(g.move(1,4.6,-2.5)).toMatchObject({x:4.7,z:-2.3,rotation:p.rotation,scale:p.scale});
  expect(p).toEqual(before);expect(g.finish(1)).toMatchObject({x:4.7,z:-2.3});expect(g.pointerId).toBeNull();
 });
 it('다른 손가락은 활성 가구를 이동하거나 해제할 수 없다',()=>{
  const g=new PlacementGesture(),p=initial.placements[8];g.start(1,p,p.x,p.z);
  expect(g.start(2,p,0,0)).toBe(false);expect(g.move(2,3,2)).toBeNull();expect(g.finish(2)).toBeNull();expect(g.pointerId).toBe(1);
 });
 it('터치 취소나 포커스 이탈 때 현재 드래그 시작 위치로 복구한다',()=>{
  const g=new PlacementGesture(),p={...initial.placements[8],x:2.5,z:-2.2};g.start(4,p,p.x,p.z);g.move(4,5,4);
  expect(g.finish(undefined,true)).toEqual(p);expect(g.pointerId).toBeNull();expect(g.move(4,1,1)).toBeNull();
 });
 it('편집하지 않은 선택은 바꿀 수 있고, 수정한 배치는 보호한다',()=>{
  const p=initial.placements[8];expect(hasPlacementChanges({...p},initial)).toBe(false);
  expect(hasPlacementChanges({...p,rotation:p.rotation+Math.PI*2},initial)).toBe(false);
  expect(hasPlacementChanges({...p,x:p.x+.1},initial)).toBe(true);
  expect(hasPlacementChanges({...p,id:'new'},initial)).toBe(true);
 });
 it('같은 배치에서 벽·다른 가구 충돌을 거부하고 정상 위치는 저장 가능하다',()=>{
  const p=initial.placements[8],item=initial.items.find(i=>i.id===p.itemId)!;
  expect(validPlacement({...p,x:0,z:-2.2},item,initial)).toBe(false);
  expect(validPlacement({...p,x:3.7,z:-4.3},item,initial)).toBe(false);
  const target={...p,x:2.5,z:-2.2};expect(validPlacement(target,item,initial)).toBe(true);
  const saved=commitPlacement(initial,target);expect(saved.placements.find(v=>v.id===p.id)).toEqual(target);expect(initial.placements[8]).toEqual(p);
 });
});
