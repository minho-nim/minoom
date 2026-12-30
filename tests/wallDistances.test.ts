import {describe,it,expect} from 'vitest';
import {wallDistances,setWallDistance} from '../src/wallDistances';
import {initial,validPlacement,type HomeData} from '../src/domain';
const item=initial.items.find(i=>i.id==='i8')!,p=initial.placements.find(p=>p.id==='p8')!,empty:HomeData={...initial,items:[item],placements:[p]};
describe('벽 표면까지의 집 방향 간격',()=>{
 it('가구 중심이 아닌 경계부터 첫 벽 표면까지 측정한다',()=>{
  const d=wallDistances(p,item);expect(d).toHaveLength(4);
  expect(d.find(v=>v.direction==='left')!.meters).toBeCloseTo(3.355);expect(d.find(v=>v.direction==='right')!.meters).toBeCloseTo(1.945);expect(d.find(v=>v.direction==='up')!.meters).toBeCloseTo(1.345);
 });
 it('회전과 배율은 공통 외접 경계를 따른다',()=>{
  const rotated={...p,rotation:Math.PI/4,scale:1.2},expected=5.92-p.x-(.55*Math.SQRT2*1.2)/2;
  expect(wallDistances(rotated,item).find(v=>v.direction==='right')!.meters).toBeCloseTo(expected);
 });
 it('벽과 겹치거나 집 밖이면 조작 가능한 치수를 만들지 않는다',()=>{
  expect(wallDistances({...p,x:0},item)).toEqual([]);expect(wallDistances({...p,x:8},item)).toEqual([]);expect(wallDistances({...p,x:NaN},item)).toEqual([]);
 });
 it('문틈 너머라도 해당 방향에서 처음 닿는 구조 벽을 찾는다',()=>{
  const down=wallDistances(p,item).find(v=>v.direction==='down')!;expect(down.to.z).toBeCloseTo(1.13);expect(down.meters).toBeCloseTo(4.155);
 });
});
describe('간격 입력은 미리보기만 만들고 경로도 검사한다',()=>{
 it.each([['left',250],['right',100],['up',80],['down',350]] as const)('%s 벽 간격을 cm 단위로 정확히 맞춘다',(direction,cm)=>{
  const before=structuredClone(empty),r=setWallDistance(empty,p,item,direction,cm);expect(r.ok).toBe(true);if(!r.ok)return;
  expect(wallDistances(r.placement,item).find(v=>v.direction===direction)!.meters*100).toBeCloseTo(cm,8);expect(validPlacement(r.placement,item,empty)).toBe(true);expect(empty).toEqual(before);expect(r.placement.rotation).toBe(p.rotation);expect(r.placement.scale).toBe(p.scale);
 });
 it('0.1cm 입력을 5cm 이동 격자로 반올림하지 않는다',()=>{
  const r=setWallDistance(empty,p,item,'right',100.1);expect(r.ok).toBe(true);if(r.ok)expect(wallDistances(r.placement,item).find(v=>v.direction==='right')!.meters*100).toBeCloseTo(100.1,8);
 });
 it.each([NaN,Infinity,-1,1201,4.55])('잘못된 숫자 %s를 거부한다',cm=>expect(setWallDistance(empty,p,item,'right',cm).ok).toBe(false));
 it('벽·다른 가구와 겹치는 목적지는 거부한다',()=>{
  expect(setWallDistance(empty,p,item,'right',0).ok).toBe(false);
  const block={...p,id:'block',x:4.65};const data={...empty,placements:[p,block]};expect(setWallDistance(data,p,item,'right',100).ok).toBe(false);
 });
 it('도착점이 비어도 중간 가구나 벽을 건너뛸 수 없다',()=>{
  const block={...p,id:'block',x:2.7},data={...empty,placements:[p,block]};
  const r=setWallDistance(data,p,item,'right',400);expect(r.ok).toBe(false);if(!r.ok)expect(r.error).toContain('경로');
  const leftRoom={...p,x:-2.5,z:-2.5},d={...empty,placements:[leftRoom]};expect(setWallDistance(d,leftRoom,item,'left',800).ok).toBe(false);
 });
 it('이미 겹친 시작 위치에서는 숫자 입력으로 순간 이동하지 않는다',()=>{
  expect(setWallDistance({...empty,placements:[p,{...p,id:'other'}]},p,item,'right',100).ok).toBe(false);
 });
});
