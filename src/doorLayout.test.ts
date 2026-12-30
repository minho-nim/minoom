import {describe,expect,it} from 'vitest';
import {doorLeaves,doorWidth,openDoorObstacles} from './doorLayout';
import {canWalk,doors,initial,overlaps,walls} from './domain';
describe('문 개구부와 마감',()=>{
 it('문 폭이 실제 양옆 벽 사이 틈과 일치한다',()=>{for(const d of doors){const segments=walls.filter(w=>d.axis==='x'?w.d<.2&&w.z===d.z:w.w<.2&&w.x===d.x).map(w=>{const c=d.axis==='x'?w.x:w.z,size=d.axis==='x'?w.w:w.d;return {min:c-size/2,max:c+size/2};}),center=d.axis==='x'?d.x:d.z,left=Math.max(...segments.filter(s=>s.max<=center).map(s=>s.max)),right=Math.min(...segments.filter(s=>s.min>=center).map(s=>s.min));expect(doorWidth(d)).toBeCloseTo(right-left);}});
 it('방 두 곳과 욕실의 열린 중앙 통로 양쪽에서 이동할 수 있다',()=>{for(const d of doors)for(const side of [-1,1])expect(canWalk(d.x+(d.axis==='z'?side*.4:0),d.z+(d.axis==='x'?side*.4:0),initial)).toBe(true);});
 it('닫힌 방 문 두 짝이 개구부 양 끝과 중앙까지 채운다',()=>{for(const d of doors.filter(d=>d.width>1.5)){const leaves=doorLeaves(d,false).sort((a,b)=>a.x-b.x);expect(leaves).toHaveLength(2);expect(leaves[0].x-leaves[0].length/2).toBeCloseTo(d.x-doorWidth(d)/2+.01);expect(leaves[1].x+leaves[1].length/2).toBeCloseTo(d.x+doorWidth(d)/2-.01);expect(leaves[1].x-leaves[1].length/2-(leaves[0].x+leaves[0].length/2)).toBeCloseTo(.02);}});
 it('침실은 실제 1m 벽 개구부에 맞는 한 짝 문을 쓴다',()=>{const d=doors.find(d=>d.id==='bedroom')!,leaf=doorLeaves(d,false);expect(leaf).toHaveLength(1);expect(leaf[0].x).toBeCloseTo(-1.5);expect(leaf[0].length).toBeCloseTo(.98);});
 it('욕실 문은 z 방향 개구부와 맞고 안쪽으로 열린다',()=>{const d=doors.find(d=>d.id==='bath')!,closed=doorLeaves(d,false),open=doorLeaves(d,true);expect(closed).toHaveLength(1);expect(closed[0].z).toBeCloseTo(d.z);expect(closed[0].length).toBeCloseTo(1.38);expect(open[0].x).toBeGreaterThan(d.x);expect(open[0].rotation).toBeCloseTo(0);});
 it('열린 문은 중앙 통로를 막지 않고 문짝 위치에는 충돌이 남는다',()=>{for(const d of doors){expect(canWalk(d.x,d.z,{...initial,doors:{...initial.doors,[d.id]:true}})).toBe(true);expect(canWalk(d.x,d.z,{...initial,doors:{...initial.doors,[d.id]:false}})).toBe(false);for(const leaf of openDoorObstacles(d)){expect(canWalk(leaf.x,leaf.z,initial)).toBe(false);expect(overlaps(leaf,{x:d.x,z:d.z,w:.36,d:.36})).toBe(false);}}});
 it('욕실 유리와 현관 수납장을 통과하지 않고 현관 진입로는 열려 있다',()=>{expect(canWalk(4.1,3.5,initial)).toBe(false);expect(canWalk(.6,4.65,initial)).toBe(false);expect(canWalk(2.85,4.3,initial)).toBe(true);expect(canWalk(4.5,3.6,initial)).toBe(true);});
 it('기본 배치에서 두 방·주방·욕실·현관·창가까지 걸어갈 수 있다',()=>{
  const start:[number,number]=[-10,18],key=(x:number,z:number)=>`${x},${z}`,seen=new Set([key(...start)]),queue=[start];
  for(let n=0;n<queue.length;n++){const [x,z]=queue[n];for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1]]){const a=x+dx,b=z+dz,k=key(a,b);if(!seen.has(k)&&canWalk(a*.2,b*.2,initial)){seen.add(k);queue.push([a,b]);}}}
  for(const [x,z] of [[-12,-7],[13,-6],[7,11],[22,13],[22,18],[14,18],[-15,15]])expect(seen.has(key(x,z))).toBe(true);
 });
});
