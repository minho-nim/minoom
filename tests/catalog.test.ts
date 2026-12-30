import {describe,it,expect} from 'vitest';
import {initial,type Item} from '../src/domain';
import {catalogResults,canPlaceFurniture,dimensionsCm,modelDescription} from '../src/catalog';
const photo:Item={...initial.items[0],id:'photo',name:'우리집 노란 의자',kind:'의자',mode:'photo',photo:'data:image/png;base64,AA',size:[.5,.8,.6]};
const items=[...initial.items,photo],all={query:'',kind:'전체' as const,scope:'all' as const};
describe('가구를 찾고 상태를 확인하는 컬렉션',()=>{
 it('종류·검색·준비 상태를 함께 적용하고 원본 순서를 바꾸지 않는다',()=>{
  const original=items.map(i=>i.id);expect(catalogResults(items,{query:'노란 의자',kind:'의자',scope:'photos'})).toEqual([photo]);expect(items.map(i=>i.id)).toEqual(original);expect(catalogResults(items,all)[0].id).toBe('builtin-modern-arm-chair-01');
 });
 it('앞뒤 공백·여러 단어·대소문자·유니코드 표현을 정규화한다',()=>{
  const custom={...photo,name:'ＭＩＮＯＯＭ 소파',kind:'소파' as const};expect(catalogResults([custom],{...all,query:'  minoom   소파  '})).toEqual([custom]);expect(catalogResults([photo],{...all,query:photo.name.normalize('NFD')})).toEqual([photo]);
 });
 it('사진만 보관한 가구와 GLB 미연결 가구를 배치 가능으로 표시하지 않는다',()=>{
  const missing={...photo,id:'missing',mode:'glb' as const,model:undefined};expect(canPlaceFurniture(photo)).toBe(false);expect(canPlaceFurniture(missing)).toBe(false);expect(catalogResults([photo,missing],{...all,scope:'placeable'})).toEqual([]);expect(catalogResults([photo,missing],{...all,scope:'photos'})).toEqual([photo]);
 });
 it('사진과 기본 모델의 차이·GLB 준비 상태와 cm 크기를 구분한다',()=>{
  expect(modelDescription({...photo,mode:'basic'})).toContain('외형');expect(modelDescription({...photo,mode:'glb',model:'model.glb'})).toContain('연결됨');expect(modelDescription(photo)).toContain('미연결');expect(dimensionsCm(photo)).toBe('50 × 80 × 60');
 });
 it('맞는 결과가 없거나 빈 컬렉션이면 빈 목록을 돌려준다',()=>{
  expect(catalogResults(items,{...all,query:'없는책장123'})).toEqual([]);expect(catalogResults([],all)).toEqual([]);
 });
});
