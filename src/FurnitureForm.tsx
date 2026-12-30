import {useEffect,useLayoutEffect,useRef,useState,type FormEvent} from 'react';
import {Camera,ImagePlus,X} from 'lucide-react';
import {categories,type Item} from './domain';
import {FurnitureImage} from './FurnitureCollection';
import {centimetersToMeters,MODEL_LIMIT,photoFileError} from './furnitureForm';
import './furnitureForm.css';

export function FurnitureForm({item,onSave,onClose}:{item:Item|null;onSave:(f:FormData)=>Promise<void>;onClose:()=>void}){
 const dialog=useRef<HTMLDialogElement>(null),form=useRef<HTMLFormElement>(null),dirty=useRef(false);
 const [photo,setPhoto]=useState<File|null>(null),[removed,setRemoved]=useState(false),[preview,setPreview]=useState(''),[mode,setMode]=useState<Item['mode']>(item?.mode||'photo'),[model,setModel]=useState<File|null>(null),[error,setError]=useState(''),[busy,setBusy]=useState(false);
 useLayoutEffect(()=>{const node=dialog.current,opener=document.activeElement;if(node&&!node.open)node.showModal();node?.querySelector<HTMLButtonElement>('.furniture-form-close')?.focus({preventScroll:true});return()=>{node?.close();if(opener instanceof HTMLElement&&opener.isConnected)opener.focus({preventScroll:true});};},[]);
 useEffect(()=>{if(!photo){setPreview('');return;}const url=URL.createObjectURL(photo);setPreview(url);return()=>URL.revokeObjectURL(url);},[photo]);
 function close(){if(busy)return;if(dirty.current&&!confirm('입력한 내용을 저장하지 않고 닫을까요?'))return;onClose();}
 function choosePhoto(file?:File){if(!file)return;const message=photoFileError(file);if(message){setError(message);return;}setPhoto(file);setRemoved(false);setError('');dirty.current=true;}
 function keepFocus(e:React.KeyboardEvent<HTMLDialogElement>){
  if(e.key!=='Tab')return;const nodes=[...(dialog.current?.querySelectorAll<HTMLElement>('button,input,select,textarea,[tabindex="0"]')||[])].filter(el=>!el.matches(':disabled')&&el.getClientRects().length&&getComputedStyle(el).visibility!=='hidden');
  const first=nodes[0],last=nodes.at(-1);if(e.shiftKey&&document.activeElement===first){e.preventDefault();last?.focus({preventScroll:true});}else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first?.focus({preventScroll:true});}
 }
 async function save(e:FormEvent<HTMLFormElement>){
  e.preventDefault();if(busy)return;setError('');const f=new FormData(e.currentTarget);
  for(const key of ['w','h','d'])f.set(key,centimetersToMeters(String(f.get(key))));
  if(photo)f.set('photo',photo);else f.delete('photo');f.delete('camera');f.set('removePhoto',String(removed));
  if(mode==='photo'&&!photo&&(!item?.photo||removed)){setError('사진을 골라주세요. 사진 없이 배치하려면 기본 모델을 선택해주세요.');return;}
  if(mode==='glb'&&model)f.set('model',model);else f.delete('model');
  setBusy(true);try{await onSave(f);}catch(e){setError(e instanceof Error?e.message:'저장하지 못했어요. 다시 시도해주세요.');}finally{setBusy(false);}
 }
 return <dialog ref={dialog} className="furniture-dialog" aria-labelledby="furniture-form-title" onKeyDown={keepFocus} onCancel={e=>{e.preventDefault();close();}} onClick={e=>{if(e.target===e.currentTarget)close();}}>
  <form ref={form} className="modal furniture-form" onSubmit={save} onChange={()=>{dirty.current=true;}}>
   <div className="panel-heading"><h2 id="furniture-form-title">{item?'가구 정보 수정':'새로운 가구'}</h2><button className="furniture-form-close" type="button" aria-label="등록창 닫기" disabled={busy} onClick={close}><X size={20}/></button></div>
   <div className="furniture-form-body"><fieldset disabled={busy}>
    <section className="furniture-photo-section" aria-labelledby="furniture-photo-title"><h3 id="furniture-photo-title">사진</h3>
     <div className={`furniture-photo-preview${preview||(!removed&&item?.photo)?' has-photo':''}`}>{preview?<img src={preview} alt="선택한 가구 사진"/>:!removed&&item?.photo?<FurnitureImage path={item.photo} name="등록된 가구 사진"/>:<><ImagePlus size={30}/><p>마음에 드는 가구를 담아두세요</p></>}</div>
     <div className="furniture-photo-actions"><label className="furniture-file-button"><ImagePlus size={17}/>사진 고르기<input name="photo" type="file" accept="image/jpeg,image/png,image/webp" onChange={e=>choosePhoto(e.target.files?.[0])}/></label><label className="furniture-file-button furniture-camera"><Camera size={17}/>촬영하기<input name="camera" type="file" accept="image/jpeg,image/png,image/webp" capture="environment" onChange={e=>choosePhoto(e.target.files?.[0])}/></label>{(photo||(!removed&&item?.photo))&&<button type="button" className="furniture-photo-remove" onClick={()=>{setPhoto(null);setRemoved(true);dirty.current=true;form.current?.querySelectorAll<HTMLInputElement>('input[type=file][accept^="image/"]').forEach(i=>{i.value='';});}}>사진 빼기</button>}</div><p className="furniture-help">JPG·PNG·WebP, 최대 5MB</p>
    </section>
    <section aria-labelledby="furniture-info-title"><h3 id="furniture-info-title">이름과 종류</h3><label>가구 이름<input name="name" maxLength={80} required defaultValue={item?.name} placeholder="예: 함께 고른 원목 의자"/></label><label>종류<select name="kind" defaultValue={item?.kind||categories[0]}>{categories.map(k=><option key={k}>{k}</option>)}</select></label></section>
    <section aria-labelledby="furniture-size-title"><h3 id="furniture-size-title">크기 <span>cm</span></h3><p className="furniture-help">실제 크기를 입력하세요. 나중에 바꿀 수 있어요.</p><div className="dimensions">{['w','h','d'].map((k,n)=><label key={k}>{['너비','높이','깊이'][n]}<input name={k} aria-label={`${['너비','높이','깊이'][n]} (cm)`} type="number" inputMode="decimal" min="5" max="500" step="any" required defaultValue={item?Number((item.size[n]*100).toPrecision(15)):100}/></label>)}</div></section>
    <section aria-labelledby="furniture-model-title"><h3 id="furniture-model-title">3D 연결</h3><label><span className="sr-only">3D 연결 방식</span><select name="mode" value={mode} onChange={e=>setMode(e.target.value as Item['mode'])}><option value="photo">사진만 보관</option><option value="basic">종류별 기본 모델 사용</option><option value="glb">GLB 모델 연결</option></select></label>
     <p className="furniture-model-description">{mode==='photo'?'사진을 먼저 모아두세요. 모델을 연결하면 집에 놓을 수 있어요.':mode==='basic'?'바로 배치할 수 있는 종류별 모델이에요. 원본 사진과 외형이 달라요.':'직접 만들거나 사용 권한이 있는 GLB를 연결하세요.'}</p>
     {mode==='glb'&&<label className="furniture-model-file">GLB 모델 · 최대 15MB<input name="model" type="file" accept=".glb" onChange={e=>{const f=e.target.files?.[0];if(!f)return;if(f.size>MODEL_LIMIT){setError('GLB는 15MB 이하로 골라주세요.');e.target.value='';return;}setModel(f);setError('');}}/>{model?<small>{model.name}</small>:item?.model?<small>기존에 연결한 모델을 유지합니다. 새 파일을 고르면 교체해요.</small>:<small>아직 연결된 모델이 없어요.</small>}</label>}
     <p className="furniture-help">사진 자동 3D 변환은 아직 지원하지 않습니다.</p>
    </section>
   </fieldset></div>
   <footer className="furniture-form-footer">{error&&<p role="alert" className="furniture-form-error">{error}</p>}<button className="primary full" disabled={busy}>{busy?'저장 중…':'컬렉션에 저장'}</button></footer>
  </form>
 </dialog>;
}
