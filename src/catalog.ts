import {categories,type Item,type Kind} from './domain';
export type CatalogScope='all'|'placeable'|'photos';
export type CatalogFilters={query:string;kind:Kind|'전체';scope:CatalogScope};
const order:Record<string,number>={'builtin-modern-arm-chair-01':0,i1:1,i0:2,i2:3,i4:4,i3:5};
const normalize=(s:string)=>s.normalize('NFKC').toLocaleLowerCase('ko-KR').trim().replace(/\s+/g,' ');
export function canPlaceFurniture(i:Item){return i.mode==='basic'||(i.mode==='glb'&&Boolean(i.model?.trim()));}
export function catalogResults(items:Item[],filters:CatalogFilters){
 const words=normalize(filters.query).split(' ').filter(Boolean);
 return items.filter(i=>(filters.kind==='전체'||i.kind===filters.kind)&&(filters.scope==='all'||(filters.scope==='placeable'?canPlaceFurniture(i):i.mode==='photo'))&&words.every(w=>normalize(`${i.name} ${i.kind}`).includes(w))).sort((a,b)=>(order[a.id]??6)-(order[b.id]??6));
}
export function furniturePreview(i:Item){return i.photo||i.modelAsset?.preview||(i.mode==='basic'?`/assets/previews/basic-${categories.indexOf(i.kind)}.jpg`:undefined);}
export function modelDescription(i:Item){return i.mode==='photo'?'사진 보관 · 모델 미연결':i.mode==='basic'?(i.photo?'기본 모델 · 사진과 외형이 달라요':'종류별 기본 모델'):i.model?'GLB 모델 연결됨':'GLB 모델 미연결';}
export function dimensionsCm(i:Item){return i.size.map(v=>(v*100).toLocaleString('ko-KR',{maximumFractionDigits:1})).join(' × ');}
