import {describe,it,expect} from 'vitest';
import {Box3,BoxGeometry,Group,Mesh,Vector3} from 'three';
import {initial,type HomeData,type Item} from '../src/domain';
import {calibrateCatalog,calibrationChanged,turnModel} from '../src/modelCalibration';
import {fitModel} from '../src/modelFit';
const source=():Item=>({...initial.items[0],id:'custom',size:[.5,.8,.6],updated:'same'});
const empty=():HomeData=>({...structuredClone(initial),items:[source()],placements:[]});
describe('모델 크기와 앞쪽 보정',()=>{
 it('90도 회전은 너비·깊이를 바꾸고 높이·원본 데이터를 유지한다',()=>{const i=source(),n=turnModel(i,1);expect(n.size).toEqual([.6,.8,.5]);expect(n.modelYaw).toBeCloseTo(Math.PI/2);expect(i.modelYaw).toBeUndefined();expect(turnModel(n,-1).size).toEqual(i.size);});
 it('네 번 회전하거나 변경 없이 확인하면 저장 데이터를 바꾸지 않는다',()=>{const i=source();let n=i;for(let k=0;k<4;k++)n=turnModel(n,1);expect(calibrationChanged(i,n)).toBe(false);const d=empty();expect(calibrateCatalog(d,n)).toBe(d);});
 it('수정한 크기와 방향만 반영하고 사진·모델·배치는 보존한다',()=>{const d=empty(),i={...d.items[0],photo:'original.jpg',model:'model.glb'};d.items=[i];const next=calibrateCatalog(d,turnModel(i,1));expect(next.items[0].photo).toBe(i.photo);expect(next.items[0].model).toBe(i.model);expect(next.placements).toBe(d.placements);expect(d.items[0].size).toEqual([.5,.8,.6]);});
 it('기존 배치가 벽과 겹치는 보정은 원본을 유지하고 거부한다',()=>{const d=empty();d.placements=[{id:'existing',itemId:'custom',x:-5.3,z:3.5,rotation:0,scale:1}];const original=structuredClone(d);expect(()=>calibrateCatalog(d,{...d.items[0],size:[4,.8,4]})).toThrow('겹쳐');expect(d).toEqual(original);});
 it('수정 중 외부 변경·삭제와 잘못된 숫자를 거부한다',()=>{const d=empty(),i=source();expect(()=>calibrateCatalog({...d,items:[]},i)).toThrow('삭제');expect(()=>calibrateCatalog(d,{...i,updated:'new'})).toThrow('바뀌');for(const value of [NaN,Infinity,0,5.1])expect(()=>calibrateCatalog(d,{...i,size:[value,.8,.6]})).toThrow('크기');expect(()=>calibrateCatalog(d,{...i,modelYaw:NaN})).toThrow('크기');});
 it('회전·원점 오프셋이 있는 모델도 부모 배치와 독립적으로 바닥·중심·치수를 맞춘다',()=>{const raw=new Group(),mesh=new Mesh(new BoxGeometry(2,4,1));mesh.position.set(4,5,6);raw.add(mesh);raw.rotation.y=Math.PI/2;const parent=new Group();parent.position.set(100,100,100);parent.rotation.y=.7;parent.scale.setScalar(2);parent.add(raw);parent.updateMatrixWorld(true);const fit=fitModel(raw,[.6,.8,.5]),outer=new Group(),center=new Group();center.position.fromArray(fit.offset);center.add(raw.clone(true));outer.scale.fromArray(fit.scale);outer.add(center);outer.updateMatrixWorld(true);const b=new Box3().setFromObject(outer),v=b.getSize(new Vector3()),c=b.getCenter(new Vector3());expect(v.x).toBeCloseTo(.6);expect(v.y).toBeCloseTo(.8);expect(v.z).toBeCloseTo(.5);expect(b.min.y).toBeCloseTo(0);expect(c.x).toBeCloseTo(0);expect(c.z).toBeCloseTo(0);expect(()=>fitModel(new Group(),[1,1,1])).toThrow('모델 크기');mesh.geometry.dispose();});
});
