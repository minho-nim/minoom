import {useLayoutEffect,useRef,useState} from 'react';
import {Copy,RotateCcw,RotateCw,Trash2} from 'lucide-react';
import {positionSelectionTools,useSelectionOverlay,type ScreenRect} from './selectionOverlay';
export function PlacementQuickTools({id,source,canDuplicate,onRotate,onDuplicate,onDelete}:{id:string;source:'plan'|'3d';canDuplicate:boolean;onRotate:(delta:number)=>void;onDuplicate:()=>void;onDelete:()=>void}){
 const {anchor,dragging}=useSelectionOverlay(),[position,setPosition]=useState<{left:number;top:number}|null>(null),root=useRef<HTMLDivElement>(null);
 const latest=useRef(anchor);latest.current=anchor;
 const layout=useRef<{area:ScreenRect;avoid:ScreenRect[];width:number;height:number}|null>(null),reposition=useRef(()=>{});
 reposition.current=()=>{
  const a=latest.current,l=layout.current;
  const next=a?.id===id&&a.source===source&&l?positionSelectionTools(a.rect,l.area,l.avoid,l.width,l.height):null;
  setPosition(old=>old?.left===next?.left&&old?.top===next?.top?old:next);
 };
 useLayoutEffect(()=>{
  const measure=()=>{
   const stage=document.querySelector('.viewport'),element=root.current;if(!stage||!element)return;
   const r=stage.getBoundingClientRect(),avoid=[...document.querySelectorAll('header,.view-switch,.plan-bar,.placement-history,.left-nav,.editor-tools,.editor-footer')].filter(e=>getComputedStyle(e).display!=='none').map(e=>e.getBoundingClientRect() as ScreenRect);
   layout.current={area:{left:r.left+12,top:r.top+12,right:r.right-12,bottom:r.bottom-12},avoid,width:element.offsetWidth,height:element.offsetHeight};reposition.current();
  };
  measure();const observer=new ResizeObserver(measure);for(const e of document.querySelectorAll('main,.viewport,.editor-tools'))observer.observe(e);
  window.addEventListener('resize',measure);document.addEventListener('scroll',measure,true);
  return()=>{observer.disconnect();window.removeEventListener('resize',measure);document.removeEventListener('scroll',measure,true);};
 },[id,source]);
 useLayoutEffect(()=>reposition.current(),[anchor]);
 // shortcut: offscreen/covered items use the tray fallback; GLB silhouette occlusion can follow device profiling.
 return <div ref={root} className="placement-quick-tools" role="group" aria-label="가구 바로 조작" aria-hidden={dragging||!position} style={{left:position?.left??0,top:position?.top??0,visibility:dragging||!position?'hidden':'visible'}}>
  <button aria-label="가구 왼쪽으로 회전" title="왼쪽 45°" onClick={()=>onRotate(-Math.PI/4)}><RotateCcw size={18}/></button>
  <button aria-label="가구 오른쪽으로 회전" title="오른쪽 45°" onClick={()=>onRotate(Math.PI/4)}><RotateCw size={18}/></button>
  <button aria-label="가구 복제" title={canDuplicate?'같은 가구 하나 더 놓기':'먼저 놓거나 취소한 뒤 복제하세요'} disabled={!canDuplicate} onClick={onDuplicate}><Copy size={18}/></button>
  <button aria-label="가구 바로 삭제" title="이 배치 삭제" onClick={onDelete}><Trash2 size={18}/></button>
 </div>;
}
