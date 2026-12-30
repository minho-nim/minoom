import {describe,it,expect} from 'vitest';
import {readFileSync} from 'node:fs';
import {zipSync,unzipSync,strFromU8,strToU8} from 'three/examples/jsm/libs/fflate.module.js';
import {initial} from '../src/domain';
import {createHomeBackup,inspectHomeBackup,backupDigest} from '../src/backupArchive';
import {validateBackupHome,BACKUP_LIMIT} from '../src/backupSchema';
import {restoreHomeBackup,backupSpawn,type BackupSnapshot} from '../src/backupRestore';
const image=new Blob([readFileSync('public/assets/previews/chair.jpg')],{type:'image/jpeg'}),model=new Blob([readFileSync('public/assets/models/minoom-sofa.glb')],{type:'model/gltf-binary'});
function home(){const data=structuredClone(initial);Object.assign(data.items[0],{mode:'glb',photo:'local-asset:photo',model:'local-asset:model',modelYaw:Math.PI/2,sourcePhotos:['local-asset:photo'],modelAsset:{origin:'upload',preview:'local-asset:photo'}});return data;}
const reader=async(path:string)=>({blob:path==='local-asset:photo'?image:model,name:path==='local-asset:photo'?'우리 의자.jpg':'우리 소파.glb'});
const archive=()=>createHomeBackup(home(),reader);
async function repack(edit:(entries:Record<string,Uint8Array>,manifest:any)=>Promise<void>|void,compressed=false){const e=unzipSync(new Uint8Array(await (await archive()).arrayBuffer())),m=JSON.parse(strFromU8(e['minoom.json']));await edit(e,m);e['minoom.json']=strToU8(JSON.stringify(m));return new Blob([zipSync(e,{level:compressed?6:0})]);}
describe('파일 포함 집 백업',()=>{
 it('사진·GLB·추가 사진·미리보기를 합쳐 담고 ID·치수·방향·배치를 보존한다',async()=>{
  const original=home(),copy=structuredClone(original),p=await inspectHomeBackup(await createHomeBackup(original,reader));expect(original).toEqual(copy);expect(p.files).toHaveLength(2);expect(p.home.placements).toEqual(original.placements);expect(p.home.items[0]).toMatchObject({id:original.items[0].id,size:original.items[0].size,modelYaw:Math.PI/2,created:original.items[0].created});expect(p.home.items[0].sourcePhotos).toEqual([p.home.items[0].photo]);expect(p.home.items[0].modelAsset?.preview).toBe(p.home.items[0].photo);expect([...p.files.find(f=>f.kind==='photo')!.data]).toEqual([...new Uint8Array(await image.arrayBuffer())]);expect([...p.files.find(f=>f.kind==='model')!.data]).toEqual([...new Uint8Array(await model.arrayBuffer())]);
 });
 it('기본 가구만 있는 집과 빈 집도 개인 파일 없이 복원할 수 있다',async()=>{for(const data of [initial,{...initial,items:[],placements:[]}]){const p=await inspectHomeBackup(await createHomeBackup(data,reader));expect(p.files).toHaveLength(0);expect(p.home.items).toEqual(data.items);expect(p.home.placements).toEqual(data.placements);}});
 it('옛 data URI도 실제 파일로 내보낸다',async()=>{const d=home();d.items[0].photo='data:image/jpeg;base64,'+Buffer.from(await image.arrayBuffer()).toString('base64');d.items[0].sourcePhotos=undefined;d.items[0].modelAsset=undefined;expect((await inspectHomeBackup(await createHomeBackup(d,reader))).files).toHaveLength(2);});
 it('없는 원본 파일이나 외부 링크를 조용히 빼고 백업하지 않는다',async()=>{await expect(createHomeBackup(home(),async()=>{throw Error('파일 없음')})).rejects.toThrow('파일 없음');for(const path of ['https://example.com/photo.jpg','blob:temporary','/assets/../private.jpg']){const d=home();d.items[0].photo=path;await expect(createHomeBackup(d,reader)).rejects.toThrow('외부 링크');}});
 it('크기 상한을 넘는 사진·전체 백업을 거부한다',async()=>{await expect(createHomeBackup(home(),async()=>({blob:new Blob([new Uint8Array(6*1024*1024)],{type:'image/jpeg'})}))).rejects.toThrow('5MB');await expect(inspectHomeBackup(new Blob([new Uint8Array(BACKUP_LIMIT+1)]))).rejects.toThrow('64MB');});
 it('사진으로 위장한 파일과 잘못된 GLB를 거부한다',async()=>{await expect(createHomeBackup(home(),async()=>({blob:new Blob(['<svg/>'],{type:'image/jpeg'})}))).rejects.toThrow('사진 형식');const d=home();d.items[0].photo=undefined;d.items[0].sourcePhotos=undefined;d.items[0].modelAsset=undefined;await expect(createHomeBackup(d,async()=>({blob:new Blob(['glTF'])}))).rejects.toThrow('GLB');});
});
describe('손상·누락·지원 범위 검사',()=>{
 it('집 정보의 바이트 손상을 잡는다',async()=>{await expect(inspectHomeBackup(await repack(e=>{e['home.json'][30]^=1;}))).rejects.toThrow();});
 it('모델 바이트가 바뀌면 해시로 거부한다',async()=>{await expect(inspectHomeBackup(await repack((e,m)=>{e[m.files.find((f:any)=>f.kind==='model').path][80]^=1;}))).rejects.toThrow('손상');});
 it('누락된 사진과 잘못된 가구 연결을 거부한다',async()=>{await expect(inspectHomeBackup(await repack((e,m)=>{delete e[m.files[0].path];}))).rejects.toThrow('빠졌');await expect(inspectHomeBackup(await repack((_e,m)=>{m.files[0].kind='model';}))).rejects.toThrow();});
 it('잘못된 스키마와 중복 ID를 해시가 맞아도 거부한다',async()=>{await expect(inspectHomeBackup(await repack(async(e,m)=>{const h=JSON.parse(strFromU8(e['home.json']));h.placements[0].itemId='no-item';e['home.json']=strToU8(JSON.stringify(h));m.homeHash=await backupDigest(e['home.json']);}))).rejects.toThrow('집 정보');const d=home();d.items.push(d.items[0]);expect(()=>validateBackupHome(d)).toThrow();});
 it('ZIP 경로 탈출·압축·다른 버전을 거부한다',async()=>{await expect(inspectHomeBackup(await repack(e=>{e['../outside']=new Uint8Array([1]);}))).rejects.toThrow('ZIP');await expect(inspectHomeBackup(await repack(()=>{},true))).rejects.toThrow('ZIP');await expect(inspectHomeBackup(await repack((_e,m)=>{m.version=999;}))).rejects.toThrow('버전');});
 it('숫자/크기/문 상태/임의 참조를 검사한다',async()=>{for(const edit of [(d:any)=>d.items[0].size[0]=NaN,(d:any)=>d.placements[0].scale=0,(d:any)=>d.doors.bath='true']){const d=home();edit(d);expect(()=>validateBackupHome(d)).toThrow();}await expect(inspectHomeBackup(await repack(async(e,m)=>{const h=JSON.parse(strFromU8(e['home.json']));h.items[0].photo='https://example.com';e['home.json']=strToU8(JSON.stringify(h));m.homeHash=await backupDigest(e['home.json']);}))).rejects.toThrow();});
});
describe('복원 실패 시 기존 집 보존',()=>{
 async function setup(){const preview=await inspectHomeBackup(await archive()),expected:BackupSnapshot={raw:'old-home',data:home()};let current=expected,writes=0,commits=0;const io={snapshot:()=>current,isLocal:()=>true,writeFiles:async(files:unknown[])=>{writes++;return files.map((_,i)=>'local-asset:new-'+i)},commit:()=>{commits++}};return {preview,expected,io,set:(v:BackupSnapshot)=>{current=v},counts:()=>({writes,commits})};}
 it('새 파일을 먼저 저장하고 참조만 바꿔 한 번 교체한다',async()=>{const s=await setup(),result=await restoreHomeBackup(s.preview,s.expected,s.io);expect(s.counts()).toEqual({writes:1,commits:1});expect(result.items[0].photo).toBe('local-asset:new-0');expect(result.items[0].model).toBe('local-asset:new-1');expect(result.placements).toEqual(s.expected.data.placements);});
 it('IndexedDB 용량 실패에는 메타데이터를 쓰지 않는다',async()=>{const s=await setup();s.io.writeFiles=async()=>{throw Error('공간 부족')};await expect(restoreHomeBackup(s.preview,s.expected,s.io)).rejects.toThrow('공간 부족');expect(s.counts().commits).toBe(0);});
 it('localStorage 실패를 호출자에게 알리고 기존 파일을 지우지 않는다',async()=>{const s=await setup();s.io.commit=()=>{throw Error('저장 실패')};await expect(restoreHomeBackup(s.preview,s.expected,s.io)).rejects.toThrow('저장 실패');expect(s.io.snapshot()).toBe(s.expected);});
 it('검사 후 또는 파일 저장 중 다른 집 변경이 있으면 교체하지 않는다',async()=>{for(const after of [false,true]){const s=await setup();if(after)s.io.writeFiles=async()=>{s.set({...s.expected,raw:'other-tab'});return ['local-asset:a','local-asset:b']};else s.set({...s.expected,data:home()});await expect(restoreHomeBackup(s.preview,s.expected,s.io)).rejects.toThrow('바뀌었');expect(s.counts().commits).toBe(0);}});
 it('온라인 연결 중에는 복원하지 않는다',async()=>{const s=await setup();s.io.isLocal=()=>false;await expect(restoreHomeBackup(s.preview,s.expected,s.io)).rejects.toThrow();expect(s.counts()).toEqual({writes:0,commits:0});});
});

it('복원한 가구가 출발점을 차지하면 가구를 옮기지 않고 설 자리를 찾는다',()=>{const d=home();d.placements[0]={...d.placements[0],x:-2,z:3.5};const before=structuredClone(d.placements);expect(backupSpawn(d)).not.toEqual({x:-2,z:3.5});expect(backupSpawn(d)).not.toBeNull();expect(d.placements).toEqual(before);});

it('사진만 보관한 가구도 모델을 만들지 않고 그대로 복원한다',async()=>{
 const d=home();Object.assign(d.items[0],{mode:'photo',model:undefined,modelAsset:undefined});const p=await inspectHomeBackup(await createHomeBackup(d,reader));expect(p.files).toHaveLength(1);expect(p.home.items[0].mode).toBe('photo');expect(p.home.items[0].model).toBeUndefined();expect(p.home.placements).toEqual(d.placements);
});
it('외부 종속 파일이 있는 GLB는 완전한 백업으로 취급하지 않는다',async()=>{
 let json=strToU8(JSON.stringify({asset:{version:'2.0'},buffers:[{uri:'https://example.com/missing.bin',byteLength:4}]}));const padding=(4-json.length%4)%4;json=new Uint8Array([...json,...new Uint8Array(padding).fill(32)]);const bytes=new Uint8Array(20+json.length),view=new DataView(bytes.buffer);bytes.set(strToU8('glTF'));view.setUint32(4,2,true);view.setUint32(8,bytes.length,true);view.setUint32(12,json.length,true);view.setUint32(16,0x4e4f534a,true);bytes.set(json,20);
 await expect(createHomeBackup(home(),async path=>path==='local-asset:photo'?reader(path):{blob:new Blob([bytes],{type:'model/gltf-binary'})})).rejects.toThrow('외부 파일');
});
