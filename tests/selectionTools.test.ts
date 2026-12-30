import {describe,it,expect} from 'vitest';
import {initial,validPlacement,type HomeData} from '../src/domain';
import {duplicatePlacement} from '../src/placementEditing';
import {positionSelectionTools} from '../src/selectionOverlay';
describe('같은 가구 복제 미리보기',()=>{
 const source=initial.placements.find(p=>p.id==='p8')!;
 it('원본·모델·방향·크기를 유지하며 가까운 충돌 없는 새 배치를 찾는다',()=>{
  const before=structuredClone(initial),copy=duplicatePlacement(initial,source,'copy')!;
  expect(copy).toMatchObject({id:'copy',itemId:source.itemId,rotation:source.rotation,scale:source.scale});
  expect(validPlacement(copy,initial.items.find(i=>i.id===source.itemId)!,initial)).toBe(true);
  expect(Math.hypot(copy.x-source.x,copy.z-source.z)).toBeLessThanOrEqual(3.1);expect(initial).toEqual(before);
 });
 it('저장하지 않은 변경·새 가구·중복 ID를 복제하지 않는다',()=>{
  expect(duplicatePlacement(initial,{...source,x:2},'copy')).toBeNull();expect(duplicatePlacement(initial,{...source,id:'unsaved'},'copy')).toBeNull();expect(duplicatePlacement(initial,source,source.id)).toBeNull();expect(duplicatePlacement(initial,source,'')).toBeNull();
 });
 it('주변이 가득 차면 원본을 바꾸거나 겹친 배치를 만들지 않는다',()=>{
  const sourceItem=initial.items.find(i=>i.id===source.itemId)!;
  const huge={...sourceItem,id:'block',size:[7,1,7] as [number,number,number]},block={...source,id:'block',itemId:huge.id};
  const data:HomeData={...initial,items:[sourceItem,huge],placements:[source,block]};expect(duplicatePlacement(data,source,'copy')).toBeNull();expect(data.placements).toHaveLength(2);
 });
});
describe('가구 가까이 도구 위치',()=>{
 const area={left:12,top:12,right:388,bottom:888},anchor={left:275,top:310,right:305,bottom:340};
 it('가구 위를 가리지 않고 화면 안에 놓는다',()=>{
  const p=positionSelectionTools(anchor,area,[])!;expect(p.top+52).toBeLessThan(anchor.top);expect(p.left).toBeGreaterThanOrEqual(area.left);expect(p.left+196).toBeLessThanOrEqual(area.right);
 });
 it('상단 메뉴와 겹치면 아래쪽으로 옮긴다',()=>{
  const p=positionSelectionTools(anchor,area,[{left:12,top:12,right:388,bottom:300}])!;expect(p.top).toBeGreaterThan(anchor.bottom);
 });
 it('가구가 화면 밖이거나 빈자리가 없으면 세부 조정으로 돌린다',()=>{
  expect(positionSelectionTools({left:500,top:20,right:530,bottom:50},area,[])).toBeNull();expect(positionSelectionTools(anchor,area,[area])).toBeNull();expect(positionSelectionTools(anchor,{left:0,top:0,right:140,bottom:900},[])).toBeNull();
 });
 it('짧은 가로 화면에서도 위·아래 메뉴를 피한다',()=>{
  const p=positionSelectionTools({left:250,top:180,right:270,bottom:205},{left:12,top:12,right:832,bottom:378},[{left:0,top:0,right:844,bottom:140},{left:0,top:270,right:844,bottom:390}]);expect(p).not.toBeNull();expect(p!.top).toBeGreaterThan(140);expect(p!.top+52).toBeLessThan(270);
 });
});
