import {categories,type Item,type Kind,type HomeData,type CollectionState} from './domain';
export type CatalogScope='all'|'placeable'|'photos';
export type CatalogView='all'|'favorites'|'recent';
export type CatalogFilters={query:string;kind:Kind|'전체';scope:CatalogScope;view?:CatalogView};
export const RECENT_LIMIT=12;
export function collectionState(items:Item[],stored?:CollectionState):CollectionState{
 const ids=new Set(items.map(i=>i.id)),clean=(value:unknown,max:number)=>Array.isArray(value)?[...new Set(value.filter((id):id is string=>typeof id==='string'&&ids.has(id)))].slice(0,max):[];
 return {favorites:clean(stored?.favorites,500),recent:clean(stored?.recent,RECENT_LIMIT)};
}
export function toggleFavorite(data:HomeData,id:string){
 if(!data.items.some(i=>i.id===id))return data;const prefs=collectionState(data.items,data.collection);return {...data,collection:{...prefs,favorites:prefs.favorites.includes(id)?prefs.favorites.filter(v=>v!==id):[...prefs.favorites,id]}};
}
export function recordRecentPlacement(data:HomeData,id:string){
 const item=data.items.find(i=>i.id===id);if(!item||!canPlaceFurniture(item))return data;const prefs=collectionState(data.items,data.collection);return {...data,collection:{...prefs,recent:[id,...prefs.recent.filter(v=>v!==id)].slice(0,RECENT_LIMIT)}};
}
export function pruneCollection(data:HomeData){return data.collection?{...data,collection:collectionState(data.items,data.collection)}:data;}
const order:Record<string,number>={'builtin-modern-arm-chair-01':0,i1:1,i0:2,i2:3,i4:4,i3:5};
const normalize=(s:string)=>s.normalize('NFKC').toLocaleLowerCase('ko-KR').trim().replace(/\s+/g,' ');
export function canPlaceFurniture(i:Item){return i.mode==='basic'||(i.mode==='glb'&&Boolean(i.model?.trim()));}
export function catalogResults(items:Item[],filters:CatalogFilters,stored?:CollectionState){
 const prefs=collectionState(items,stored),view=filters.view||'all',favorites=new Set(prefs.favorites),recent=new Map(prefs.recent.map((id,index)=>[id,index]));
 const words=normalize(filters.query).split(' ').filter(Boolean);
 return items.filter(i=>(view==='all'||(view==='favorites'?favorites.has(i.id):recent.has(i.id)))&&(filters.kind==='전체'||i.kind===filters.kind)&&(filters.scope==='all'||(filters.scope==='placeable'?canPlaceFurniture(i):i.mode==='photo'))&&words.every(w=>normalize(`${i.name} ${i.kind}`).includes(w))).sort((a,b)=>view==='recent'?recent.get(a.id)!-recent.get(b.id)!:(order[a.id]??6)-(order[b.id]??6));
}
export function furniturePreview(i:Item){return i.photo||i.modelAsset?.preview||(i.mode==='basic'?`/assets/previews/basic-${categories.indexOf(i.kind)}.jpg`:undefined);}
export function modelDescription(i:Item){return i.mode==='photo'?'사진 보관 · 모델 미연결':i.mode==='basic'?(i.photo?'기본 모델 · 사진과 외형이 달라요':'종류별 기본 모델'):i.model?'GLB 모델 연결됨':'GLB 모델 미연결';}
export function dimensionsCm(i:Item){return i.size.map(v=>(v*100).toLocaleString('ko-KR',{maximumFractionDigits:1})).join(' × ');}
