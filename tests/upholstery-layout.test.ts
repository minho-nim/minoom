import {describe,it,expect} from 'vitest';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
type Part={name:string;min:number[];max:number[]};
const sofa=JSON.parse(readFileSync('public/assets/model-layout/minoom-sofa.json','utf8')) as {sha256:string;parts:Part[]};
const parts=(name:string)=>sofa.parts.filter(p=>p.name===name||p.name.startsWith(name+'.'));
describe('자체 소파 쿠션 접촉과 분리',()=>{
 it('검사한 부품 경계가 현재 GLB와 연결된다',()=>{expect(createHash('sha256').update(readFileSync('public/assets/models/minoom-sofa.glb')).digest('hex')).toBe(sofa.sha256)});
 it('좌방석·등쿠션·장식 쿠션이 팔걸이 안쪽에 들어간다',()=>{
  const arms=parts('Soft arm').sort((a,b)=>a.min[0]-b.min[0]);expect(arms).toHaveLength(2);
  for(const cushion of [...parts('Seat cushion'),...parts('Back cushion'),...parts('Loose cushion'),...parts('Loose linen cushion')]){expect(cushion.min[0]).toBeGreaterThan(arms[0].max[0]);expect(cushion.max[0]).toBeLessThan(arms[1].min[0]);}
 });
 it('장식 쿠션은 좌방석에 닿고 등쿠션과 겹치지 않는다',()=>{
  const seat=parts('Seat cushion')[0],backs=parts('Back cushion');
  for(const cushion of [...parts('Loose cushion'),...parts('Loose linen cushion')]){
   const penetration=seat.max[2]-cushion.min[2];expect(penetration).toBeGreaterThanOrEqual(0);expect(penetration).toBeLessThan(.012);
   for(const back of backs)expect(cushion.max[1]).toBeLessThan(back.min[1]);
  }
 });
 it('등쿠션은 프레임에 얕게 닿고 중앙 쿠션끼리 분리된다',()=>{
  const rail=parts('Back rail')[0],backs=parts('Back cushion').sort((a,b)=>a.min[0]-b.min[0]);
  for(const back of backs){expect(back.max[1]-rail.min[1]).toBeGreaterThan(0);expect(back.max[1]-rail.min[1]).toBeLessThan(.03);}
  expect(backs[0].max[0]).toBeLessThan(backs[1].min[0]);
 });
});
