import {useEffect,useRef,useState} from 'react';
import {Bookmark,Pencil,Trash2,X} from 'lucide-react';
import {useHome} from './store';
import {addSavedView,parseSavedViews,removeSavedView,renameSavedView,VIEW_LIMIT,VIEW_NAME_LIMIT,type ViewPose,type SavedView} from './savedViews';
import {applyView,captureView} from './viewCameraEvents';
import './savedViews.css';
export function SavedViews(){
 const data=useHome(s=>s.data),dialog=useRef<HTMLDialogElement>(null),trigger=useRef<HTMLButtonElement>(null),closeButton=useRef<HTMLButtonElement>(null);
 const [open,setOpen]=useState(false),[pose,setPose]=useState<ViewPose|null>(null),[name,setName]=useState(''),[error,setError]=useState(''),[editing,setEditing]=useState<string|null>(null),[rename,setRename]=useState('');
 let views:SavedView[]=[],corrupt=false;try{views=parseSavedViews(data.views)}catch{corrupt=true}
 useEffect(()=>{if(open){dialog.current?.showModal();closeButton.current?.focus();}else if(dialog.current?.open)dialog.current.close();return()=>{if(dialog.current?.open)dialog.current.close()};},[open]);
 const close=()=>{setOpen(false);setEditing(null);setError('');trigger.current?.focus();};
 function save(next:()=>typeof data){try{const value=next();if(!useHome.getState().update(value)){const message=useHome.getState().error;useHome.getState().set({error:''});throw Error(message);}setError('');return true;}catch(e){setError((e as Error).message);return false;}}
 function show(){const captured=captureView();setPose(captured);setName('');setError(captured?'':'시점을 읽지 못했어요. 창을 닫고 집 가까이로 구도를 조정한 뒤 다시 열어주세요.');setEditing(null);setOpen(true);}
 return <><button ref={trigger} className="saved-views-trigger" onClick={show}><Bookmark size={17}/>저장한 시점</button>
 <dialog ref={dialog} className="saved-views-dialog" aria-labelledby="saved-views-title" onCancel={e=>{e.preventDefault();close()}} onClose={()=>{if(open)close()}}>
 <div className="saved-views-heading"><h2 id="saved-views-title">저장한 시점</h2><button ref={closeButton} aria-label="저장한 시점 닫기" onClick={close}><X size={18}/></button></div>
 <div className="saved-views-body">
 <p className="saved-views-intro">지금 보는 조감도를 기억해둘 수 있어요. {views.length}/{VIEW_LIMIT}</p>
 {corrupt?<><p role="alert">저장한 시점 정보를 읽지 못했어요. 이 집의 시점 목록만 비운 뒤 다시 저장할 수 있어요.</p><button onClick={()=>save(()=>{const next={...useHome.getState().data};delete next.views;return next})}>손상된 시점 목록 비우기</button></>:<>
 <form className="saved-views-add" onSubmit={e=>{e.preventDefault();if(!pose){setError('시점을 아직 읽지 못했어요. 창을 닫고 다시 열어주세요.');return;}if(save(()=>addSavedView(useHome.getState().data,{...pose,id:crypto.randomUUID(),name}))){setName('');}}}>
 <label htmlFor="saved-view-name">새 시점 이름</label><input id="saved-view-name" value={name} maxLength={VIEW_NAME_LIMIT} placeholder="예: 거실을 바라보는 구도" onChange={e=>setName(e.target.value)}/><button className="saved-view-save" disabled={!pose||views.length>=VIEW_LIMIT}>현재 구도 저장</button>
 {views.length>=VIEW_LIMIT&&<small>6개를 모두 저장했어요. 쓰지 않는 시점을 지워주세요.</small>}
 </form>
 {!views.length?<p className="saved-views-empty">아직 저장한 시점이 없어요.</p>:<ul className="saved-views-list">{views.map(view=><li key={view.id}>{editing===view.id?<form onSubmit={e=>{e.preventDefault();if(save(()=>renameSavedView(useHome.getState().data,view.id,rename)))setEditing(null)}}><label className="sr-only" htmlFor={'rename-'+view.id}>시점 이름 변경</label><input id={'rename-'+view.id} aria-label="바꿀 시점 이름" value={rename} maxLength={VIEW_NAME_LIMIT} onChange={e=>setRename(e.target.value)}/><div className="saved-views-row-actions"><button>이름 저장</button><button type="button" onClick={()=>{setEditing(null);setError('')}}>취소</button></div></form>:<><button className="saved-view-open" onClick={()=>{if(!applyView(view)){setError('지금은 시점을 불러올 수 없어요. 창을 닫고 다시 열어주세요.');return;}close();}}>{view.name}</button><button aria-label={`${view.name} 시점 이름 변경`} onClick={()=>{setEditing(view.id);setRename(view.name);setError('')}}><Pencil size={16}/></button><button aria-label={`${view.name} 시점 삭제`} onClick={()=>save(()=>removeSavedView(useHome.getState().data,view.id))}><Trash2 size={16}/></button></>}</li>)}</ul>}
 </>}
 {error&&<p className="saved-views-error" role="alert">{error}</p>}
 </div><div className="saved-views-footer"><button onClick={close}>집으로 돌아가기</button></div>
 </dialog></>;
}
