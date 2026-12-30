import {HOME_STORAGE_KEY,LOCAL_ASSET_PREFIX,homeAssetRefs,inlineAssetBlob,readSavedHome,rewriteHomeAssets,type LocalAssetKind} from './localAssetRefs';
export const LOCAL_ASSET_DB='minoom-local-assets';
type AssetRecord={id:string;blob:Blob;kind:LocalAssetKind;name:string;created:string};
export type AssetHandle={url:string;release:()=>void};
let activeDB:IDBDatabase|null=null;
let opening:Promise<IDBDatabase>|null=null,preparing:Promise<{migrated:number}>|null=null;
function storageError(error:unknown){const name=error&&typeof error==='object'&&'name'in error?String(error.name):'';return Error(name==='QuotaExceededError'?'파일 저장 공간이 부족합니다. 기기의 여유 공간을 확인하고 다시 시도해주세요.':'사진·모델 보관함을 사용할 수 없어요. 브라우저 설정을 확인하고 다시 시도해주세요.');}
function database():Promise<IDBDatabase>{
 if(opening)return opening;if(typeof indexedDB==='undefined')return Promise.reject(storageError(null));
 const promise=new Promise<IDBDatabase>((resolve,reject)=>{let finished=false;let req:IDBOpenDBRequest;try{req=indexedDB.open(LOCAL_ASSET_DB,1);}catch(e){reject(storageError(e));return;}const fail=(e:unknown)=>{if(!finished){finished=true;reject(storageError(e));}};
  req.onupgradeneeded=()=>{if(!req.result.objectStoreNames.contains('assets'))req.result.createObjectStore('assets',{keyPath:'id'});};
  req.onerror=()=>fail(req.error);req.onblocked=()=>fail(null);req.onsuccess=()=>{const db=req.result;if(finished){db.close();return;}finished=true;activeDB=db;const reset=()=>{if(activeDB===db){activeDB=null;opening=null;}};db.onversionchange=()=>{reset();db.close();};db.onclose=reset;resolve(db);};
 });opening=promise;promise.catch(()=>{if(opening===promise)opening=null;});return promise;
}
function assetTransaction(db:IDBDatabase,mode:'readonly'|'readwrite'){try{return db.transaction('assets',mode);}catch(e){if(activeDB===db){activeDB=null;opening=null;}try{db.close();}catch{}throw storageError(e);}}
/** Enqueue every request synchronously. Safari may commit an IDB transaction across an await. */
async function writeAssets(records:AssetRecord[]){if(!records.length)return;const db=await database();await new Promise<void>((resolve,reject)=>{let tx:IDBTransaction;try{tx=assetTransaction(db,'readwrite');}catch(e){reject(storageError(e));return;}tx.oncomplete=()=>resolve();tx.onabort=()=>reject(storageError(tx.error));tx.onerror=()=>{};try{const store=tx.objectStore('assets');for(const r of records)store.put(r);}catch(e){try{tx.abort();}catch{}reject(storageError(e));}});}
async function readAsset(id:string):Promise<AssetRecord>{const db=await database();return new Promise((resolve,reject)=>{let result:AssetRecord|undefined;let tx:IDBTransaction;try{tx=assetTransaction(db,'readonly');const req=tx.objectStore('assets').get(id);req.onsuccess=()=>{result=req.result;};}catch(e){reject(storageError(e));return;}tx.oncomplete=()=>result?.blob instanceof Blob?resolve(result):reject(Error('사진·모델 파일을 찾지 못했어요. 가구 정보에서 다시 연결해주세요.'));tx.onabort=()=>reject(storageError(tx.error));tx.onerror=()=>{};});}
const uploads=new WeakMap<Blob,Promise<string>>();
export function saveLocalAsset(blob:Blob,kind:LocalAssetKind,name=''):Promise<string>{const cached=uploads.get(blob);if(cached)return cached;const id=crypto.randomUUID?.()||Array.from(crypto.getRandomValues(new Uint8Array(16)),b=>b.toString(16).padStart(2,'0')).join('');const promise=writeAssets([{id,blob,kind,name,created:new Date().toISOString()}]).then(()=>LOCAL_ASSET_PREFIX+id);uploads.set(blob,promise);promise.catch(()=>{if(uploads.get(blob)===promise)uploads.delete(blob);});return promise;}
function savedRaw(){try{return localStorage.getItem(HOME_STORAGE_KEY);}catch(e){throw storageError(e);}}
async function migrate(){
 const raw=savedRaw();await database();if(!raw)return {migrated:0};const data=readSavedHome(raw),replacements=new Map<string,string>(),records:AssetRecord[]=[];
 for(const [path,kind]of homeAssetRefs(data)){if(!path.startsWith('data:'))continue;const blob=inlineAssetBlob(path),hash=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(path)),id='legacy-'+Array.from(new Uint8Array(hash),b=>b.toString(16).padStart(2,'0')).join('');replacements.set(path,LOCAL_ASSET_PREFIX+id);records.push({id,blob,kind,name:'기존 가구 파일',created:new Date().toISOString()});}
 if(!records.length)return {migrated:0};await writeAssets(records);
 if(savedRaw()!==raw)throw Error('다른 탭에서 집 정보가 바뀌었어요. 다시 시도해주세요.');
 const next=rewriteHomeAssets(data,path=>replacements.get(path)||path);try{localStorage.setItem(HOME_STORAGE_KEY,JSON.stringify(next));}catch(e){throw storageError(e);}return {migrated:records.length};
}
export function prepareLocalAssets(){if(preparing)return preparing;const promise=migrate();preparing=promise;promise.catch(()=>{if(preparing===promise)preparing=null;});return promise;}
const urls=new Map<string,{url:string;refs:number}>(),pending=new Map<string,Promise<{url:string;refs:number}>>();
export async function openLocalAsset(path:string):Promise<AssetHandle>{
 const id=path.slice(LOCAL_ASSET_PREFIX.length);let entry=urls.get(id);if(!entry){let promise=pending.get(id);if(!promise){promise=readAsset(id).then(r=>{const value={url:URL.createObjectURL(r.blob),refs:0};urls.set(id,value);return value;});pending.set(id,promise);promise.finally(()=>pending.delete(id)).catch(()=>{});}entry=await promise;}
 const held=entry;held.refs++;let released=false;return {url:held.url,release:()=>{if(released)return;released=true;held.refs--;if(!held.refs&&urls.get(id)===held){URL.revokeObjectURL(held.url);urls.delete(id);}}};
}
export async function localStorageInfo(){const db=await database(),raw=savedRaw(),ids=raw?[...homeAssetRefs(readSavedHome(raw)).keys()].filter(p=>p.startsWith(LOCAL_ASSET_PREFIX)).map(p=>p.slice(LOCAL_ASSET_PREFIX.length)):[];const counts=await new Promise<{files:number;missing:number}>((resolve,reject)=>{let files=0,missing=0;const tx=assetTransaction(db,'readonly'),store=tx.objectStore('assets'),count=store.count();count.onsuccess=()=>{files=count.result;};for(const id of ids){const req=store.getKey(id);req.onsuccess=()=>{if(req.result===undefined)missing++;};}tx.oncomplete=()=>resolve({files,missing});tx.onabort=()=>reject(storageError(tx.error));tx.onerror=()=>{};});let estimate:StorageEstimate|null=null;try{if(navigator.storage?.estimate)estimate=await navigator.storage.estimate();}catch{}return {...counts,usage:typeof estimate?.usage==='number'?estimate.usage:null,quota:typeof estimate?.quota==='number'?estimate.quota:null};}
// shortcut: retain unreferenced files after metadata failure/deletion; add cross-tab-safe cleanup with backup support.

export async function readLocalAssetFile(path:string){if(!path.startsWith(LOCAL_ASSET_PREFIX))throw Error('이 기기의 파일 경로가 아닙니다.');return readAsset(path.slice(LOCAL_ASSET_PREFIX.length));}
export async function saveLocalAssetBatch(files:{blob:Blob;kind:LocalAssetKind;name:string}[]){
 const records=files.map(file=>({...file,id:crypto.randomUUID(),created:new Date().toISOString()}));await writeAssets(records);return records.map(r=>LOCAL_ASSET_PREFIX+r.id);
}
