import {zipSync,unzipSync,strToU8,strFromU8} from 'three/examples/jsm/libs/fflate.module.js';
import type {HomeData} from './domain';
import {LOCAL_ASSET_PREFIX,inlineAssetBlob,rewriteHomeAssets,type LocalAssetKind} from './localAssetRefs';
import {MODEL_LIMIT,PHOTO_LIMIT} from './furnitureForm';
import {BACKUP_LIMIT,JSON_LIMIT,BACKUP_PREFIX,backupRefs,isBuiltinFile,validateBackupHome} from './backupSchema';
export {BACKUP_LIMIT} from './backupSchema';
type FileMeta={path:string;kind:LocalAssetKind;mime:string;name:string;bytes:number;sha256:string};
export type BackupFile=FileMeta&{data:Uint8Array};
export type BackupPreview={home:HomeData;created:string;files:BackupFile[];bytes:number};
type ReadAsset=(path:string)=>Promise<{blob:Blob;name?:string}>;
const blob=(bytes:Uint8Array,type:string)=>new Blob([new Uint8Array(bytes)],{type});
export const backupBlob=(file:BackupFile)=>blob(file.data,file.mime);
export async function backupDigest(bytes:Uint8Array){return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new Uint8Array(bytes))),v=>v.toString(16).padStart(2,'0')).join('');}
function checkFile(bytes:Uint8Array,kind:LocalAssetKind,mime:string){
 if(!bytes.length||bytes.length>(kind==='model'?MODEL_LIMIT:PHOTO_LIMIT))throw Error('백업 파일의 사진은 5MB, GLB는 15MB까지 지원합니다.');
 const view=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength),head=String.fromCharCode(...bytes.subarray(0,12));
 if(kind==='model'){
  if(bytes.length<20||head.slice(0,4)!=='glTF'||view.getUint32(4,true)!==2||view.getUint32(8,true)!==bytes.length)throw Error('백업의 GLB 파일이 손상되었어요.');
  let json;try{const length=view.getUint32(12,true);if(view.getUint32(16,true)!==0x4e4f534a||length>bytes.length-20)throw Error();json=JSON.parse(strFromU8(bytes.subarray(20,20+length)));}catch{throw Error('백업의 GLB 구조가 올바르지 않아요.');}
  for(const ref of [...(json.buffers||[]),...(json.images||[])])if(ref.uri&&!String(ref.uri).startsWith('data:'))throw Error('외부 파일을 참조하는 GLB는 백업할 수 없어요. 파일이 포함된 GLB로 다시 연결해주세요.');
 }else if(!((mime==='image/jpeg'&&bytes[0]===255&&bytes[1]===216&&bytes[2]===255)||(mime==='image/png'&&head.slice(1,4)==='PNG'&&bytes[0]===137)||(mime==='image/webp'&&head.slice(0,4)==='RIFF'&&head.slice(8,12)==='WEBP')))throw Error('백업의 사진 형식을 확인해주세요. JPG, PNG, WebP만 지원합니다.');
}
export async function createHomeBackup(home:HomeData,readAsset:ReadAsset,onProgress:(message:string)=>void=()=>{}):Promise<Blob>{
 const refs=backupRefs(home),files:FileMeta[]=[],entries:Record<string,Uint8Array>={},replacements=new Map<string,string>();let total=0;
 for(const [path,kind] of refs){if(isBuiltinFile(path))continue;onProgress(`사진·모델 담는 중 · ${files.length+1}`);
  if(files.length>=1000)throw Error('백업은 등록 파일 1,000개까지 지원합니다.');
  let resource:{blob:Blob;name?:string};if(path.startsWith(LOCAL_ASSET_PREFIX))resource=await readAsset(path);else if(path.startsWith('data:'))resource={blob:inlineAssetBlob(path)};else throw Error('외부 링크나 임시 파일은 백업할 수 없어요. 파일을 내려받아 가구에 다시 연결해주세요.');
  total+=resource.blob.size;if(total>BACKUP_LIMIT-JSON_LIMIT)throw Error('백업은 사진·모델을 포함해 64MB까지 지원합니다.');
  const bytes=new Uint8Array(await resource.blob.arrayBuffer());checkFile(bytes,kind,resource.blob.type);const key=`files/${files.length}.bin`;
  files.push({path:key,kind,mime:resource.blob.type,name:(resource.name||'가구 파일').slice(0,255),bytes:bytes.length,sha256:await backupDigest(bytes)});entries[key]=bytes;replacements.set(path,BACKUP_PREFIX+key);
 }
 const safe=validateBackupHome(rewriteHomeAssets(home,path=>replacements.get(path)||path));const homeBytes=strToU8(JSON.stringify(safe));if(homeBytes.length>JSON_LIMIT)throw Error('집 정보가 너무 커 백업할 수 없어요.');
 entries['home.json']=homeBytes;entries['minoom.json']=strToU8(JSON.stringify({format:'minoom-home',version:safe.roomLighting?4:safe.views?.length?3:safe.placements.some(p=>p.finish)?2:1,created:new Date().toISOString(),homeHash:await backupDigest(homeBytes),files}));
 // shortcut: bounded, uncompressed ZIP avoids expanding compressed archives on mobile; stream larger homes later.
 const zip=zipSync(entries,{level:0});if(zip.length>BACKUP_LIMIT)throw Error('백업은 64MB까지 지원합니다.');return blob(zip,'application/zip');
}
export async function inspectHomeBackup(file:Blob,onProgress:(message:string)=>void=()=>{}):Promise<BackupPreview>{
 if(file.size<22||file.size>BACKUP_LIMIT)throw Error('미눔 ZIP 백업 파일을 골라주세요. 최대 64MB입니다.');onProgress('백업 파일 검사 중…');
 let entries:Record<string,Uint8Array>;const names=new Set<string>();let total=0;
 try{entries=unzipSync(new Uint8Array(await file.arrayBuffer()),{filter:info=>{
  if(names.has(info.name)||names.size>=1002||!(/^(home|minoom)\.json$/.test(info.name)||/^files\/\d{1,4}\.bin$/.test(info.name))||info.compression!==0||info.size!==info.originalSize||info.size<0||info.size>(info.name.endsWith('.json')?JSON_LIMIT:MODEL_LIMIT))throw Error('지원하지 않는 ZIP 구조');names.add(info.name);total+=info.size;if(total>BACKUP_LIMIT)throw Error('너무 큰 ZIP');return true;
 }});}catch{throw Error('손상되었거나 지원하지 않는 백업이에요. 미눔에서 만든 원본 ZIP을 골라주세요.');}
 if(!entries['minoom.json']||!entries['home.json'])throw Error('미눔 백업의 집 정보가 빠져 있어요.');
 let manifest;let raw;try{manifest=JSON.parse(strFromU8(entries['minoom.json']));raw=JSON.parse(strFromU8(entries['home.json']));}catch{throw Error('백업의 정보 파일이 손상되었어요.');}
 if(manifest?.format!=='minoom-home'||![1,2,3,4].includes(manifest.version)||!Array.isArray(manifest.files)||manifest.files.length>1000||typeof manifest.created!=='string'||!Number.isFinite(Date.parse(manifest.created)))throw Error('지원하지 않는 미눔 백업 버전 또는 정보예요.');
 if(await backupDigest(entries['home.json'])!==manifest.homeHash)throw Error('백업의 집 정보가 손상되었어요.');
 if(manifest.version<4&&raw?.roomLighting!==undefined)throw Error('방별 조명이 있는 백업은 v0.1.19 이상의 새 형식이 필요해요.');
 if(manifest.version<3&&Array.isArray(raw?.views)&&raw.views.length)throw Error('저장한 시점이 있는 백업은 v0.1.18 이상의 새 형식이 필요해요.');
 if(manifest.version===1&&Array.isArray(raw?.placements)&&raw.placements.some((p:{finish?:unknown})=>p?.finish))throw Error('마감이 포함된 백업은 새 형식이 필요해요. v0.1.17 이상에서 만든 ZIP을 사용해주세요.');
 const home=validateBackupHome(raw),refs=backupRefs(home),files:BackupFile[]=[],listed=new Set<string>();
 for(const meta of manifest.files){
  if(!meta||typeof meta.path!=='string'||!/^files\/\d{1,4}\.bin$/.test(meta.path)||listed.has(meta.path)||!['photo','model'].includes(meta.kind)||typeof meta.mime!=='string'||meta.mime.length>100||typeof meta.name!=='string'||meta.name.length>255)throw Error('백업의 파일 목록이 올바르지 않아요.');
  listed.add(meta.path);const bytes=entries[meta.path];if(!bytes||bytes.length!==meta.bytes)throw Error('백업에서 사진·모델 파일이 빠졌거나 잘렸어요.');
  if(await backupDigest(bytes)!==meta.sha256)throw Error('백업의 사진·모델 파일이 손상되었어요.');checkFile(bytes,meta.kind,meta.mime);
  if(refs.get(BACKUP_PREFIX+meta.path)!==meta.kind)throw Error('가구와 파일의 연결 정보가 맞지 않아요.');
  files.push({...meta,data:bytes});onProgress(`파일 확인 중 · ${files.length}/${manifest.files.length}`);
 }
 for(const [path] of refs)if(!isBuiltinFile(path)&&(!path.startsWith(BACKUP_PREFIX)||!listed.has(path.slice(BACKUP_PREFIX.length))))throw Error('백업에 연결된 사진·모델이 빠져 있어요.');
 if(names.size!==listed.size+2)throw Error('백업에 알 수 없는 파일이 포함되어 있어요.');
 return {home,created:manifest.created,files,bytes:file.size};
}
