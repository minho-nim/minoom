import {describe,it,expect} from 'vitest';
import {PerspectiveCamera,Vector3} from 'three';
import {frameFurniture} from '../src/editorFraming';
import {initial,type Placement} from '../src/domain';
describe('가구 가까이 보기',()=>{
 it('모바일 하단 편집 패널과 PC 우측 패널을 피해 가구 전체를 보여준다',()=>{
  const item=initial.items.find(i=>i.kind==='소파')!;
  for(const [width,height,area] of [[400,850,{left:20,top:80,width:360,height:260}],[1400,850,{left:20,top:80,width:1000,height:750}]] as const){
   for(const rotation of [0,Math.PI/4,Math.PI/2]){
    const p:Placement={id:'test',itemId:item.id,x:-4.5,z:1.4,rotation,scale:1.3};
    const before=JSON.stringify(p),frame=frameFurniture(p,item,65,{width,height},area)!;
    const camera=new PerspectiveCamera(65,width/height,.05,200);camera.position.set(...frame.position);camera.lookAt(...frame.target);camera.setViewOffset(width,height,...frame.offset,width,height);camera.updateMatrixWorld(true);
    const center=new Vector3(...frame.target).project(camera);
    expect((center.x+1)*width/2).toBeCloseTo(area.left+area.width/2);
    expect((1-center.y)*height/2).toBeCloseTo(area.top+area.height/2);
    for(const x of [-1,1])for(const y of [0,1])for(const z of [-1,1]){
     const lx=x*item.size[0]*p.scale/2,lz=z*item.size[2]*p.scale/2;
     const v=new Vector3(p.x+lx*Math.cos(rotation)+lz*Math.sin(rotation),y*item.size[1]*p.scale,p.z-lx*Math.sin(rotation)+lz*Math.cos(rotation)).project(camera);
     const px=(v.x+1)*width/2,py=(1-v.y)*height/2;
     expect(px).toBeGreaterThan(area.left);expect(px).toBeLessThan(area.left+area.width);
     expect(py).toBeGreaterThan(area.top);expect(py).toBeLessThan(area.top+area.height);
    }
    expect(JSON.stringify(p)).toBe(before);
   }
  }
 });
 it('큰 가구와 좁은 화면에서는 더 멀리서 맞춘다',()=>{
  const item=initial.items[0],p=initial.placements[0],viewport={width:400,height:850},area={left:20,top:80,width:360,height:300};
  const normal=frameFurniture(p,item,65,viewport,area)!;
  expect(frameFurniture({...p,scale:2},item,65,viewport,area)!.distance).toBeGreaterThan(normal.distance);
  expect(frameFurniture(p,item,65,viewport,{...area,width:150})!.distance).toBeGreaterThan(normal.distance);
 });
 it('화면 공간 부족·잘못된 치수에서는 잘못된 카메라 위치를 만들지 않는다',()=>{
  const item=initial.items[0],p=initial.placements[0],v={width:400,height:850},a={left:20,top:80,width:360,height:300};
  expect(frameFurniture(p,item,65,v,{...a,height:20})).toBeNull();
  expect(frameFurniture({...p,x:NaN},item,65,v,a)).toBeNull();
  expect(frameFurniture(p,{...item,size:[0,1,1]},65,v,a)).toBeNull();
 });
});
