import type {HomeData} from './domain';
export const LOCAL_ASSET_PREFIX='local-asset:';
export const HOME_STORAGE_KEY='ongi-local-v1';
export type LocalAssetKind='photo'|'model';
/** Change only file references; preserve IDs, dimensions, directions, history fields and placements. */
export function rewriteHomeAssets(data:HomeData,replace:(path:string,kind:LocalAssetKind)=>string):HomeData{
 let changed=false;const items=data.items.map(i=>{
  let dirty=false;const ref=(path:string,kind:LocalAssetKind)=>{const next=replace(path,kind);if(next!==path)dirty=true;return next;};
  const photo=typeof i.photo==='string'?ref(i.photo,'photo'):i.photo,model=typeof i.model==='string'?ref(i.model,'model'):i.model;
  const sourcePhotos=i.sourcePhotos?.map(p=>ref(p,'photo')),preview=typeof i.modelAsset?.preview==='string'?ref(i.modelAsset.preview,'photo'):i.modelAsset?.preview;
  if(!dirty)return i;changed=true;return {...i,photo,model,sourcePhotos,modelAsset:i.modelAsset?{...i.modelAsset,preview}:undefined};
 });return changed?{...data,items}:data;
}
export function homeAssetRefs(data:HomeData){const refs=new Map<string,LocalAssetKind>();rewriteHomeAssets(data,(path,kind)=>{refs.set(path,kind);return path;});return refs;}
export function hasLocalAssets(data:HomeData){return [...homeAssetRefs(data).keys()].some(p=>p.startsWith(LOCAL_ASSET_PREFIX));}
export function inlineAssetBlob(uri:string):Blob{
 const split=uri.indexOf(',');if(!uri.startsWith('data:')||split<0)throw Error('기존 파일을 읽지 못했어요. 원본 정보는 유지했습니다.');
 const header=uri.slice(5,split),payload=uri.slice(split+1),type=header.split(';')[0]||'application/octet-stream';
 try{if(/;base64(?:;|$)/i.test(header)){const bytes=Uint8Array.from(atob(payload),c=>c.charCodeAt(0));return new Blob([bytes],{type});}return new Blob([new TextEncoder().encode(decodeURIComponent(payload))],{type});}catch{throw Error('기존 파일을 읽지 못했어요. 원본 정보는 유지했습니다.');}
}
export function readSavedHome(raw:string):HomeData{let data:HomeData;try{data=JSON.parse(raw);}catch{throw Error('기존 집 정보를 읽지 못했어요. 저장된 원본은 지우지 않았습니다.');}if(!data||!Array.isArray(data.items)||!Array.isArray(data.placements)||typeof data.lights!=='boolean'||!data.doors||typeof data.doors!=='object')throw Error('기존 집 정보를 확인해주세요. 저장된 원본은 지우지 않았습니다.');return data;}
export function formatStorageBytes(bytes:number){const units=['B','KB','MB','GB','TB'];let n=bytes,index=0;while(n>=1000&&index<units.length-1){n/=1000;index++;}return `${n.toLocaleString('ko-KR',{maximumFractionDigits:1})} ${units[index]}`;}
