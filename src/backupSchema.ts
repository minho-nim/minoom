import {readRoomLighting,parseRoomLighting} from './roomLighting';
import {parseSavedViews} from './savedViews';
import {parseFinish} from './furnitureFinishes';
import {categories,type HomeData,type Item,type Placement} from './domain';
import {rewriteHomeAssets,type LocalAssetKind} from './localAssetRefs';
export const BACKUP_LIMIT=64*1024*1024,JSON_LIMIT=2*1024*1024;
export const BACKUP_PREFIX='backup-file:';
const builtin=new Set(['/assets/models/minoom-sofa.glb','/assets/models/minoom-bed.glb','/assets/models/modern_coffee_table_01.glb','/assets/models/modern_arm_chair_01.glb','/assets/previews/chair.jpg','/assets/previews/table.jpg',...categories.map((_,i)=>`/assets/previews/basic-${i}.jpg`)]);
export const isBuiltinFile=(path:string)=>builtin.has(path);
function fail():never{throw Error('백업의 집 정보가 올바르지 않아요. 기존 집은 유지했습니다.');}
const obj=(v:unknown):Record<string,unknown>=>{if(!v||typeof v!=='object'||Array.isArray(v))return fail();return v as Record<string,unknown>;};
const text=(v:unknown,max=200)=>{if(typeof v!=='string'||!v.trim()||v.length>max)return fail();return v;};
const number=(v:unknown,min:number,max:number)=>{if(typeof v!=='number'||!Number.isFinite(v)||v<min||v>max)return fail();return v;};
const optionalText=(v:unknown,max=200)=>v===undefined?undefined:text(v,max);
const time=(v:unknown)=>{const s=text(v,64);if(!Number.isFinite(Date.parse(s)))return fail();return s;};
export function validateBackupHome(value:unknown):HomeData{
 const h=obj(value);if(!Array.isArray(h.items)||h.items.length>500||!Array.isArray(h.placements)||h.placements.length>1500||typeof h.lights!=='boolean')return fail();
 const items:Item[]=h.items.map(value=>{const i=obj(value);if(!categories.includes(i.kind as Item['kind'])||!['photo','basic','glb'].includes(String(i.mode))||!Array.isArray(i.size)||i.size.length!==3)return fail();
  const item:Item={id:text(i.id,200),name:text(i.name,80),kind:i.kind as Item['kind'],mode:i.mode as Item['mode'],size:i.size.map(v=>number(v,.05,5)) as Item['size'],creator:text(i.creator,200),created:time(i.created),updated:time(i.updated)};
  for(const field of ['photo','model'] as const)if(i[field]!==undefined)item[field]=text(i[field],500);
  if(i.mode==='glb'&&!item.model)return fail();
  if(i.sourcePhotos!==undefined){if(!Array.isArray(i.sourcePhotos)||i.sourcePhotos.length>50)return fail();item.sourcePhotos=i.sourcePhotos.map(p=>text(p,500));}
  if(i.modelYaw!==undefined)item.modelYaw=number(i.modelYaw,-1e6,1e6);
  if(i.modelAsset!==undefined){const a=obj(i.modelAsset);if(!['builtin','upload','reconstruction'].includes(String(a.origin)))return fail();item.modelAsset={origin:a.origin as 'builtin'|'upload'|'reconstruction',sourceUrl:optionalText(a.sourceUrl,2000),license:optionalText(a.license,200),preview:optionalText(a.preview,500)};}
  return item;
 });
 if(new Set(items.map(i=>i.id)).size!==items.length)return fail();const ids=new Set(items.map(i=>i.id));
 const placements:Placement[]=h.placements.map(value=>{const p=obj(value),itemId=text(p.itemId);if(!ids.has(itemId))return fail();const finish=parseFinish(p.finish);return {...(finish?{finish}:{}),id:text(p.id),itemId,x:number(p.x,-6,6),z:number(p.z,-5,5),rotation:number(p.rotation,-1e6,1e6),scale:number(p.scale,.05,20)};});
 if(new Set(placements.map(p=>p.id)).size!==placements.length)return fail();
 let collection:HomeData['collection'];if(h.collection!==undefined){const c=obj(h.collection),list=(value:unknown,max:number)=>{if(!Array.isArray(value)||value.length>500)return fail();return [...new Set(value.map(id=>text(id,200)).filter(id=>ids.has(id)))].slice(0,max);};collection={favorites:list(c.favorites,500),recent:list(c.recent,12)};}
 const doors=obj(h.doors),safeDoors:Record<string,boolean>={};for(const key of ['bedroom','studio','bath']){if(typeof doors[key]!=='boolean')return fail();safeDoors[key]=doors[key];}
 const views=parseSavedViews(h.views),roomLighting=parseRoomLighting(h.roomLighting);if(roomLighting)readRoomLighting({lights:h.lights as boolean,roomLighting});
 return {...(roomLighting?{roomLighting}:{}),...(views.length?{views}:{}),...(collection?{collection}:{}),items,placements,doors:safeDoors,lights:h.lights,...(h.assetVersion===undefined?{}:{assetVersion:number(h.assetVersion,0,1)})};
}
/** Detect a single path used as both a photo and a model before deduplicating. */
export function backupRefs(home:HomeData){const refs=new Map<string,LocalAssetKind>();rewriteHomeAssets(home,(path,kind)=>{if(refs.has(path)&&refs.get(path)!==kind)throw Error('사진과 모델에 같은 파일이 연결되어 있어요. 가구 정보를 확인해주세요.');refs.set(path,kind);return path;});return refs;}
