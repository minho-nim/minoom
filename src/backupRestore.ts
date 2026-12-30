import {canWalk,type HomeData} from './domain';
import {backupBlob,type BackupPreview} from './backupArchive';
import {BACKUP_PREFIX} from './backupSchema';
import {rewriteHomeAssets,type LocalAssetKind} from './localAssetRefs';
export type BackupSnapshot={raw:string|null;data:HomeData};
type RestoreIO={snapshot:()=>BackupSnapshot;isLocal:()=>boolean;writeFiles:(files:{blob:Blob;kind:LocalAssetKind;name:string}[])=>Promise<string[]>;commit:(home:HomeData)=>void};
export async function restoreHomeBackup(preview:BackupPreview,expected:BackupSnapshot,io:RestoreIO){
 const unchanged=()=>{const now=io.snapshot();if(!io.isLocal()||now.raw!==expected.raw||now.data!==expected.data)throw Error('검사 후 집 정보가 바뀌었어요. 백업 파일을 다시 선택해주세요.');};
 unchanged();const paths=await io.writeFiles(preview.files.map(file=>({blob:backupBlob(file),kind:file.kind,name:file.name})));unchanged();
 if(paths.length!==preview.files.length)throw Error('파일 저장을 완료하지 못했어요. 기존 집은 유지했습니다.');
 const replacements=new Map(preview.files.map((file,i)=>[BACKUP_PREFIX+file.path,paths[i]]));
 const home=rewriteHomeAssets(preview.home,path=>replacements.get(path)||path);
 // File writes complete first. A synchronous metadata write failure leaves the old home and its files intact.
 // shortcut: failed metadata commits may leave unreferenced staged files; cleanup must account for other tabs.
 io.commit(home);return home;
}

export function backupSpawn(home:HomeData){
 if(canWalk(-2,3.5,home))return {x:-2,z:3.5};
 for(let z=4.4;z>=-4.4;z-=.4)for(let x=-5.4;x<=5.4;x+=.4)if(canWalk(x,z,home))return {x,z};
 return null;
}
