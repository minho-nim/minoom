import {useEffect,useLayoutEffect,useMemo,useRef,useState} from 'react';
import {Armchair,ArrowRight,Camera,Check,ImageOff,Plus,Search,SlidersHorizontal,Star,Trash2,X} from 'lucide-react';
import {assetHandle} from './backend';
import {categories,type HomeData,type Item,type Kind} from './domain';
import {canPlaceFurniture,catalogResults,collectionState,dimensionsCm,furniturePreview,modelDescription,type CatalogScope,type CatalogView} from './catalog';
import './collection.css';
export function FurnitureImage({path,name}:{path?:string;name:string}){
 const [state,setState]=useState<{url:string;failed:boolean}>({url:'',failed:false});
 useEffect(()=>{let alive=true,release=()=>{};setState({url:'',failed:false});if(path)assetHandle(path).then(handle=>{if(alive){release=handle.release;setState({url:handle.url,failed:false});}else handle.release();}).catch(()=>{if(alive)setState({url:'',failed:true});});return()=>{alive=false;release();};},[path]);
 return state.failed?<span className="catalog-image-fallback"><ImageOff size={24}/><small>사진을 열지 못했어요</small></span>:state.url?<img src={state.url} alt={name} loading="lazy" onError={()=>setState({url:'',failed:true})}/>:<span className="catalog-image-fallback"><Armchair size={36}/><small>{path?'사진 불러오는 중':'등록된 사진 없음'}</small></span>;
}
function PhotoViewer({item,onClose}:{item:Item;onClose:()=>void}){
 const dialog=useRef<HTMLDialogElement>(null);
 useLayoutEffect(()=>{if(dialog.current&&!dialog.current.open)dialog.current.showModal();},[]);
 return <dialog ref={dialog} className="catalog-photo-dialog" aria-label={`${item.name} 사진`} onClose={onClose} onKeyDownCapture={e=>e.stopPropagation()} onClick={e=>{if(e.target===e.currentTarget)e.currentTarget.close();}}>
  <div className="catalog-photo-heading"><h3>{item.name}</h3><button aria-label="사진 닫기" onClick={()=>dialog.current?.close()}><X size={20}/></button></div><FurnitureImage path={furniturePreview(item)} name={`${item.name} 사진`}/><p>{modelDescription(item)}</p>
 </dialog>;
}
export function FurnitureCollection({data,pending,onFavorite,onAdd,onEdit,onDelete,onPlace,onPreview,onClose}:{data:HomeData;pending:boolean;onFavorite:(id:string)=>boolean;onAdd:()=>void;onEdit:(i:Item)=>void;onDelete:(i:Item)=>void;onPlace:(i:Item)=>void;onPreview:(i:Item)=>void;onClose:()=>void}){
 const [view,setView]=useState<CatalogView>('all');
 const [query,setQuery]=useState(''),[kind,setKind]=useState<Kind|'전체'>('전체'),[scope,setScope]=useState<CatalogScope>('all'),[selectedId,setSelected]=useState<string|null>(null),[photo,setPhoto]=useState<Item|null>(null),root=useRef<HTMLDivElement>(null),previous=useRef(data.items);
 const results=useMemo(()=>catalogResults(data.items,{query,kind,scope,view},data.collection),[data.items,data.collection,query,kind,scope,view]),selected=results.find(i=>i.id===selectedId);
 const narrowed=!!query.trim()||kind!=='전체'||scope!=='all';
 const favorites=new Set(collectionState(data.items,data.collection).favorites);
 const reset=()=>{setView('all');setQuery('');setKind('전체');setScope('all');setSelected(null);};
 useEffect(()=>{
  const added=data.items.filter(i=>!previous.current.some(p=>p.id===i.id)),changed=selectedId&&data.items.find(i=>i.id===selectedId&&previous.current.find(p=>p.id===i.id)?.updated!==i.updated);
  const removed=selectedId&&previous.current.some(i=>i.id===selectedId)&&!data.items.some(i=>i.id===selectedId);previous.current=data.items;
  if(removed){setSelected(null);root.current?.closest('.panel')?.querySelector<HTMLButtonElement>('.panel-heading button')?.focus({preventScroll:true});}
  if(added.length===1||changed){setView('all');setQuery('');setKind('전체');setScope('all');setSelected(added[0]?.id||(changed&&changed.id)||null);root.current?.closest('.panel')?.querySelector<HTMLButtonElement>('.panel-heading button')?.focus({preventScroll:true});}
 },[data.items]);
 useLayoutEffect(()=>{const list=root.current?.querySelector<HTMLElement>('.catalog-scroll'),node=[...(root.current?.querySelectorAll<HTMLElement>('.catalog-grid article')||[])].find(el=>el.dataset.itemId===selectedId);if(!list||!node)return;const r=list.getBoundingClientRect(),n=node.getBoundingClientRect();if(n.bottom>r.bottom)list.scrollTop+=n.bottom-r.bottom;else if(n.top<r.top)list.scrollTop+=n.top-r.top;},[selectedId,results]);
 useEffect(()=>{
  const panel=root.current?.closest<HTMLElement>('.panel'),opener=document.activeElement instanceof HTMLElement?document.activeElement:null;
  panel?.querySelector<HTMLButtonElement>('.panel-heading button')?.focus({preventScroll:true});
  const keys=(e:globalThis.KeyboardEvent)=>{
   if(e.key==='Escape'){e.preventDefault();onClose();return;}
   if(e.key!=='Tab'||!panel)return;
   const nodes=[...panel.querySelectorAll<HTMLElement>('button,input,select,summary,a[href],[tabindex="0"]')].filter(el=>!el.hasAttribute('disabled')&&el.getClientRects().length&&getComputedStyle(el).visibility!=='hidden');
   const first=nodes[0],last=nodes.at(-1);if(e.shiftKey&&document.activeElement===first){e.preventDefault();last?.focus();}else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first?.focus();}
  };
  panel?.addEventListener('keydown',keys);return()=>{panel?.removeEventListener('keydown',keys);if(opener?.isConnected&&opener.getClientRects().length)opener.focus({preventScroll:true});};
 },[]);
 const changeQuery=(value:string)=>{setQuery(value);setSelected(null);};
 return <div className="catalog-browser" ref={root}>
  <div className="catalog-toolbar">
   <div className="catalog-search-row"><label className="catalog-search"><Search size={18}/><span className="sr-only">가구 검색</span><input type="search" placeholder="이름·종류로 찾기" maxLength={100} value={query} onChange={e=>changeQuery(e.target.value)}/>{query&&<button aria-label="검색어 지우기" onClick={()=>changeQuery('')}><X size={16}/></button>}</label><button className="catalog-add" aria-label="가구 등록" onClick={onAdd}><Plus size={18}/><span>등록</span></button></div>
   <div className="catalog-filter-row"><label><SlidersHorizontal size={16}/><span className="sr-only">가구 종류</span><select aria-label="가구 종류" value={kind} onChange={e=>{setKind(e.target.value as Kind|'전체');setSelected(null);}}><option value="전체">모든 종류</option>{categories.map(c=><option key={c}>{c}</option>)}</select></label><label className="catalog-view"><span className="sr-only">가구 목록 보기</span><select aria-label="가구 목록 보기" value={view} onChange={e=>{setView(e.target.value as CatalogView);setSelected(null);}}><option value="all">전체 목록</option><option value="favorites">즐겨찾기</option><option value="recent">최근 배치</option></select></label><span aria-live="polite">{results.length}개</span></div>
   <div className="catalog-scopes" role="group" aria-label="가구 상태">{([['all','전체'],['placeable','배치 가능'],['photos','사진 보관']] as const).map(([value,label])=><button key={value} aria-pressed={scope===value} onClick={()=>{setScope(value);setSelected(null);}}>{label}</button>)}</div>
  </div>
  <div className="catalog-scroll">
   {results.length?<div className="catalog-grid" aria-label="가구 목록">{results.map(i=><article key={i.id} data-item-id={i.id} className={selectedId===i.id?'is-selected':''}><button className="catalog-card" aria-label={`${i.name} 선택`} aria-pressed={selectedId===i.id} aria-description={`${dimensionsCm(i)}cm · 너비·높이·깊이 · ${modelDescription(i)}`} onClick={()=>setSelected(i.id)}>
    <div className="catalog-picture"><FurnitureImage path={furniturePreview(i)} name=""/>{selectedId===i.id&&<span className="catalog-selected-mark"><Check size={16}/></span>}</div><div className="catalog-card-copy"><h3 title={i.name}>{i.name}</h3><p title="너비 × 높이 × 깊이">{dimensionsCm(i)} <span>cm</span></p><small>{i.mode==='photo'?'사진 보관':canPlaceFurniture(i)?i.mode==='basic'?'기본 모델':'GLB 연결':'모델 미연결'}</small></div>
   </button><button className="catalog-favorite" aria-label={`${i.name} 즐겨찾기`} aria-pressed={favorites.has(i.id)} title={favorites.has(i.id)?'즐겨찾기 해제':'즐겨찾기 추가'} onClick={()=>{if(onFavorite(i.id)&&view==='favorites'&&favorites.has(i.id))requestAnimationFrame(()=>root.current?.querySelector<HTMLSelectElement>('.catalog-view select')?.focus({preventScroll:true}));}}><Star size={18} fill={favorites.has(i.id)?'currentColor':'none'}/></button></article>)}</div>:<div className="catalog-empty" role="status"><Armchair size={32}/><h3>{data.items.length?(!narrowed&&view==='favorites'?'즐겨찾기한 가구가 없어요':!narrowed&&view==='recent'?'최근 배치한 가구가 없어요':'찾는 가구가 없어요'):'첫 가구를 모아보세요'}</h3><p>{data.items.length?(!narrowed&&view==='favorites'?'가구 사진의 별표로 담아두세요.':!narrowed&&view==='recent'?'집에 놓기를 확정하면 여기에 보여요.':'검색어나 종류를 바꿔보세요.'):'마음에 드는 가구 사진을 등록해두세요.'}</p><button onClick={data.items.length?reset:onAdd}>{data.items.length?'필터 초기화':'첫 가구 등록'}</button></div>}
  </div>
  <div className={`catalog-footer${selected?' has-selection':''}`}>
   {pending&&<div className="catalog-pending"><p>편집하던 가구가 아직 놓이지 않았어요.</p><button onClick={onClose}>편집으로 돌아가기<ArrowRight size={16}/></button></div>}
   {selected?<><div className="catalog-selection"><div><h3 title={selected.name}>{selected.name}</h3><p>{modelDescription(selected)}</p><small>{dimensionsCm(selected)} cm · 너비·높이·깊이</small><small>{selected.creator==='우리'?'기본 제공':selected.creator} · {data.placements.filter(p=>p.itemId===selected.id).length}곳에 배치</small></div><div className="catalog-item-actions"><button title="사진 보기" aria-label="선택 가구 사진 보기" disabled={!furniturePreview(selected)} onClick={()=>setPhoto(selected)}><Camera size={18}/></button><button title="정보 수정" aria-label="선택 가구 정보 수정" onClick={()=>onEdit(selected)}><SlidersHorizontal size={18}/></button><button title="가구 삭제" aria-label="선택 가구 삭제" onClick={()=>onDelete(selected)}><Trash2 size={18}/></button></div></div>{canPlaceFurniture(selected)&&<button className="catalog-preview" aria-label="3D로 확인하기" onClick={()=>onPreview(selected)}>3D 확인</button>}<button className="catalog-place" disabled={pending} onClick={()=>canPlaceFurniture(selected)?onPlace(selected):onEdit(selected)}>{canPlaceFurniture(selected)?'집에 놓기':'모델 연결하기'}<ArrowRight size={17}/></button></>:<p>가구를 골라 크기와 모델을 확인해보세요.</p>}
  </div>
  {photo&&<PhotoViewer item={photo} onClose={()=>setPhoto(null)}/>}
 </div>;
}
