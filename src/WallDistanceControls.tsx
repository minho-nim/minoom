import {useEffect,useLayoutEffect,useRef,useState} from 'react';
import {wallDistances,setWallDistance,wallDirectionLabels,type WallDirection} from './wallDistances';
import type {HomeData,Item,Placement} from './domain';
export function WallDistanceControls({data,current,item,onChange}:{data:HomeData;current:Placement;item:Item;onChange:(p:Placement)=>void}){
 const [edit,setEdit]=useState<{direction:WallDirection;value:string}|null>(null),[error,setError]=useState(''),root=useRef<HTMLDivElement>(null),input=useRef<HTMLInputElement>(null);
 const close=(direction:WallDirection,collapse=false)=>{setEdit(null);setError('');const parent=root.current?.closest('details');if(collapse&&parent){parent.open=false;parent.querySelector('summary')?.focus({preventScroll:true});}else root.current?.querySelector<HTMLButtonElement>(`button[data-direction="${direction}"]`)?.focus({preventScroll:true});};
 const distances=wallDistances(current,item),signature=`${current.x}:${current.z}:${current.rotation}:${current.scale}`;
 const begin=(direction:WallDirection)=>{const d=distances.find(d=>d.direction===direction);if(!d)return;const parent=root.current?.closest('details');if(parent)parent.open=true;setError('');setEdit({direction,value:(d.meters*100).toFixed(1)});};
 useEffect(()=>{setEdit(null);setError('');},[signature,item]);
 useEffect(()=>{const parent=root.current?.closest('details');if(!parent)return;const toggle=()=>{if(!parent.open){setEdit(null);setError('');}};parent.addEventListener('toggle',toggle);return()=>parent.removeEventListener('toggle',toggle);},[]);
 useLayoutEffect(()=>{if(edit){input.current?.focus();input.current?.select();}},[edit?.direction]);
 useEffect(()=>{
  const open=(event:Event)=>{const detail=(event as CustomEvent).detail;if(detail?.id===current.id&&Object.hasOwn(wallDirectionLabels,detail.direction))begin(detail.direction);};
  window.addEventListener('minoom:wall-distance',open);return()=>window.removeEventListener('minoom:wall-distance',open);
 },[current,item]);
 return <div className="wall-distance-controls" ref={root}>
  <p>벽과의 간격 <span>집 방향 기준 · cm</span></p>
  <div className="wall-distance-buttons">{distances.map(d=><button type="button" key={d.direction} data-direction={d.direction} aria-label={`${wallDirectionLabels[d.direction]} 벽 간격 조정`} onClick={()=>begin(d.direction)}><span>{wallDirectionLabels[d.direction]}</span><b>{(d.meters*100).toFixed(1)}<small> cm</small></b></button>)}</div>
  {!distances.length&&<p className="distance-empty">벽과 겹치지 않는 곳으로 가구를 옮겨주세요.</p>}
  {edit&&<form className="wall-distance-form" onSubmit={e=>{e.preventDefault();const result=setWallDistance(data,current,item,edit.direction,/^\d+(?:\.\d)?$/.test(edit.value.trim())?Number(edit.value.trim()):NaN);if(!result.ok){setError(result.error);return;}close(edit.direction,true);onChange(result.placement);}}>
   <label>{wallDirectionLabels[edit.direction]} 벽과의 간격<div><input ref={input} aria-label="벽 간격 cm" aria-invalid={Boolean(error)} aria-describedby={error?'wall-distance-error':undefined} type="text" inputMode="decimal" autoComplete="off" value={edit.value} onChange={e=>{setEdit({...edit,value:e.target.value});setError('');}}/><span>cm</span></div></label>
   {error&&<p id="wall-distance-error" role="alert">{error}</p>}
   <div className="distance-form-actions"><button type="submit">간격 적용</button><button type="button" onClick={()=>close(edit.direction)}>입력 취소</button></div>
   <small>적용 후 ‘여기에 놓기’를 누르면 저장돼요.</small>
  </form>}
 </div>;
}
