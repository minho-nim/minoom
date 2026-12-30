import {useEffect,useRef,useState,type KeyboardEvent} from 'react';
import {X,Download,Upload} from 'lucide-react';
import {createHomeBackup,inspectHomeBackup,type BackupPreview} from './backupArchive';
import {restoreHomeBackup,backupSpawn,type BackupSnapshot} from './backupRestore';
import {readLocalAssetFile,saveLocalAssetBatch} from './localAssets';
import {HOME_STORAGE_KEY,formatStorageBytes} from './localAssetRefs';
import {useHome} from './store';
import './homeBackup.css';
const snapshot=():BackupSnapshot=>({raw:localStorage.getItem(HOME_STORAGE_KEY),data:useHome.getState().data});
export function HomeBackup({onRestored}:{onRestored:(spawn:{x:number;z:number})=>void}){
 const returnFocus=useRef<HTMLElement|null>(null),exportButton=useRef<HTMLButtonElement>(null),importButton=useRef<HTMLButtonElement>(null);
 const dialog=useRef<HTMLDialogElement>(null),picker=useRef<HTMLInputElement>(null),expected=useRef<BackupSnapshot|null>(null);
 const [mode,setMode]=useState<'export'|'restore'|null>(null),[busy,setBusy]=useState(false),[progress,setProgress]=useState(''),[error,setError]=useState(''),[preview,setPreview]=useState<BackupPreview|null>(null),[ack,setAck]=useState(false),[done,setDone]=useState(false),[output,setOutput]=useState<Blob|null>(null),[url,setUrl]=useState(''),[filename,setFilename]=useState('');
 useEffect(()=>{if(mode&&!dialog.current?.open)dialog.current?.showModal();},[mode]);
 useEffect(()=>{if(!output){setUrl('');return;}const next=URL.createObjectURL(output);setUrl(next);return()=>{setTimeout(()=>URL.revokeObjectURL(next),60000);};},[output]);
 const close=()=>{if(busy)return;dialog.current?.close();returnFocus.current?.focus({preventScroll:true});setMode(null);setPreview(null);setError('');setOutput(null);expected.current=null;};
 const message=(e:unknown)=>e instanceof Error?e.message:'파일을 처리하지 못했어요. 기존 집은 유지했습니다.';
 async function exportHome(){
  if(busy)return;if(!mode)returnFocus.current=exportButton.current;setMode(m=>m||'export');setBusy(true);setError('');setOutput(null);setProgress('집 백업 준비 중…');
  try{if(!useHome.getState().persist)throw Error('온라인 집에 연결된 동안에는 로컬 백업을 사용할 수 없어요.');const start=snapshot(),file=await createHomeBackup(start.data,readLocalAssetFile,setProgress),now=snapshot();if(now.data!==start.data||now.raw!==start.raw)throw Error('백업 중 집 정보가 바뀌었어요. 다시 만들어주세요.');setFilename(`minoom-${new Date().toISOString().slice(0,16).replace('T','-').replace(':','')}.zip`);setOutput(file);setProgress('백업 파일을 만들었어요. 아래 버튼을 눌러 저장해주세요.');}catch(e){setError(message(e));setProgress('');}finally{setBusy(false);}
 }
 async function inspect(file:File){
  if(busy)return;if(!mode)returnFocus.current=importButton.current;setMode('restore');setPreview(null);setAck(false);setDone(false);setOutput(null);setBusy(true);setError('');setProgress('백업 파일 검사 중…');
  try{expected.current=snapshot();const next=await inspectHomeBackup(file,setProgress);setPreview(next);setProgress('');}catch(e){setError(message(e));setProgress('');}finally{setBusy(false);}
 }
 async function restore(){
  if(busy||!preview||!ack||!expected.current)return;setBusy(true);setError('');setProgress('사진·모델을 저장하고 집을 복원하는 중…');
  try{
   const spawn=backupSpawn(preview.home);if(!spawn)throw Error('이 집에는 캐릭터가 설 공간이 없어요. 기존 집은 유지했습니다.');
   const home=await restoreHomeBackup(preview,expected.current,{snapshot,isLocal:()=>useHome.getState().persist,writeFiles:saveLocalAssetBatch,commit:data=>{try{localStorage.setItem(HOME_STORAGE_KEY,JSON.stringify(data));}catch{throw Error('집 정보를 저장하지 못했어요. 기존 집은 유지했습니다. 공간을 확인하고 다시 시도해주세요.');}}});
   useHome.setState({data:home,mode:'life',selected:null,lookMode:'ready',lockIssue:null,error:''});onRestored(spawn);setDone(true);setProgress('집을 복원했어요. 사진과 모델도 이 기기에 보관했습니다.');
  }catch(e){setError(message(e));setProgress('');}finally{setBusy(false);}
 }
 function keys(e:KeyboardEvent<HTMLDialogElement>){
  if(e.key!=='Tab')return;const nodes=[...(dialog.current?.querySelectorAll<HTMLElement>('button,a[href],input,select,textarea,[tabindex="0"]')||[])].filter(el=>!el.matches(':disabled')&&el.getClientRects().length&&getComputedStyle(el).visibility!=='hidden');
  if(!nodes.length){e.preventDefault();return;}if(e.shiftKey&&document.activeElement===nodes[0]){e.preventDefault();nodes.at(-1)?.focus({preventScroll:true});}else if(!e.shiftKey&&document.activeElement===nodes.at(-1)){e.preventDefault();nodes[0]?.focus({preventScroll:true});}
 }
 return <section className="home-backup" aria-labelledby="home-backup-title"><h3 id="home-backup-title">집 백업</h3><p>가구와 배치, 등록한 사진·GLB를 ZIP 파일로 보관해요.</p><div className="backup-actions"><button ref={exportButton} onClick={exportHome}><Download size={16}/>백업 파일 만들기</button><button ref={importButton} onClick={()=>picker.current?.click()}><Upload size={16}/>백업 불러오기</button></div><input ref={picker} className="backup-picker" type="file" accept=".zip,application/zip" aria-label="집 백업 ZIP 선택" onChange={e=>{const file=e.currentTarget.files?.[0];e.currentTarget.value='';if(file)void inspect(file);}}/><p className="backup-limit">최대 64MB · 기본 제공 가구는 앱에서 다시 불러와요.</p>
 {mode&&<dialog ref={dialog} className="backup-dialog" onKeyDown={keys} aria-labelledby="backup-dialog-title" onCancel={e=>{e.preventDefault();close();}}><div className="backup-heading"><h2 id="backup-dialog-title">{mode==='export'?'집 백업':'백업 불러오기'}</h2><button aria-label="백업 창 닫기" disabled={busy} onClick={close}><X size={18}/></button></div><div className="backup-body" aria-busy={busy}>
 {progress&&<p role="status">{progress}</p>}{error&&<p role="alert">{error}</p>}
 {mode==='export'&&<><p>사진과 모델이 빠짐없이 담긴 파일이에요. 아이폰에서는 저장 버튼을 누른 뒤 파일 앱의 저장 위치를 골라주세요.</p>{!busy&&!output&&<button onClick={exportHome}>백업 다시 만들기</button>}</>}
 {preview&&!done&&<><dl className="backup-summary"><div><dt>백업 날짜</dt><dd>{new Date(preview.created).toLocaleString('ko-KR')}</dd></div><div><dt>가구 / 배치</dt><dd>{preview.home.items.length}개 / {preview.home.placements.length}개</dd></div><div><dt>사진 / GLB</dt><dd>{preview.files.filter(f=>f.kind==='photo').length}개 / {preview.files.filter(f=>f.kind==='model').length}개</dd></div><div><dt>파일 크기</dt><dd>{formatStorageBytes(preview.bytes)}</dd></div></dl><p>현재 집의 가구와 배치를 이 백업으로 교체해요. 먼저 현재 집도 파일로 보관해주세요.</p><button disabled={busy} onClick={exportHome}>현재 집 백업 만들기</button><label className="backup-ack"><input type="checkbox" disabled={busy} checked={ack} onChange={e=>setAck(e.target.checked)}/>현재 집의 가구와 배치가 교체되는 것을 확인했어요.</label></>}
 {url&&output&&<div className="backup-download"><a href={url} download={filename}>백업 파일 저장 · {formatStorageBytes(output.size)}</a><p>파일을 만들기만 해서는 기기에 저장되지 않아요. 저장이 끝났는지 파일 앱에서 확인해주세요.</p></div>}
 {mode==='restore'&&!preview&&!busy&&<button onClick={()=>picker.current?.click()}>다른 백업 파일 선택</button>}
 </div><div className="backup-footer">{done?<button className="primary" onClick={()=>{close();useHome.getState().set({panel:null});}}>복원한 집 보기</button>:<><button disabled={busy} onClick={close}>닫기</button>{mode==='restore'&&preview&&<button className="primary" disabled={busy||!ack} onClick={restore}>{busy?'복원 중…':'이 집으로 복원'}</button>}</>}</div></dialog>}
 </section>;
}
