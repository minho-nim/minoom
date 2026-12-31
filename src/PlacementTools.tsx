import {RotationControls} from './RotationControls';
import {FinishControls} from './FinishControls';
import {Check,ChevronDown,Copy,Crosshair,Maximize2,RotateCcw,RotateCw,Trash2,X} from 'lucide-react';
import {WallDistanceControls} from './WallDistanceControls';
import {useHome} from './store';
import {movePlacement,rotatePlacement} from './placementEditing';
import {useSelectionOverlay} from './selectionOverlay';
import type {Item,Placement} from './domain';
export function PlacementTools({current,item,valid,plan,onChange,onCommit,onCancel,onDelete,onDuplicate,canDuplicate}:{current:Placement;item:Item;valid:boolean;plan:boolean;onChange:(p:Placement)=>void;onCommit:()=>void;onCancel:()=>void;onDelete:()=>void;onDuplicate:()=>void;canDuplicate:boolean}){
 const dragging=useSelectionOverlay(s=>s.dragging),data=useHome(s=>s.data);
 return <section className={`editor-tools${dragging?' dragging-tools':''}`} aria-label="선택 가구 편집" key={current.id}>
  <div className="placement-heading"><div><h3 title={item.name}>{item.name}</h3><p className={valid?'valid':'invalid'} role="status">{valid?`${(item.size[0]*current.scale).toFixed(2)} × ${(item.size[2]*current.scale).toFixed(2)} m`:'겹쳐 있어요 · 조금 옮겨주세요'}</p></div><button aria-label="가구 선택 취소" onClick={onCancel}><X size={18}/></button></div>
  <div className="placement-actions"><button className="place-confirm" onClick={onCommit} disabled={!valid}><Check size={16}/> 여기에 놓기</button></div>
  <RotationControls current={current} onChange={onChange}/>
  <FinishControls current={current} item={item} onChange={onChange}/>
  <details className="placement-details"><summary>세부 조정<ChevronDown size={16}/></summary><div className="placement-detail-body">{<WallDistanceControls key={current.id} data={data} current={current} item={item} onChange={onChange}/>}<div className="detail-rotation"><div className="rotation-buttons"><button aria-label="왼쪽으로 45도 회전" title="왼쪽으로 45°" onClick={()=>onChange(rotatePlacement(current,-Math.PI/4))}><RotateCcw size={18}/></button><button aria-label="오른쪽으로 45도 회전" title="오른쪽으로 45°" onClick={()=>onChange(rotatePlacement(current,Math.PI/4))}><RotateCw size={18}/></button></div><span>45° 회전</span></div>
   <div className="framing-buttons"><button type="button" onClick={()=>window.dispatchEvent(new Event(plan?'minoom:plan-focus':'minoom:editor-focus'))}><Crosshair size={16}/>가구 가까이 보기</button><button type="button" onClick={()=>window.dispatchEvent(new Event(plan?'minoom:plan-home':'minoom:editor-home'))}><Maximize2 size={16}/>집 전체 보기</button></div>
   <div className="placement-nudge"><span>집 기준 10cm 이동</span><div>{([[-.1,0,'←','왼쪽'],[0,-.1,'↑','위쪽'],[0,.1,'↓','아래쪽'],[.1,0,'→','오른쪽']] as const).map(([dx,dz,icon,label])=><button key={label} aria-label={`${label}으로 10cm 이동`} onClick={()=>onChange(movePlacement(current,current.x+dx,current.z+dz))}>{icon}</button>)}</div></div>
   <details className="precision-controls"><summary>위치·크기 직접 조절</summary>{(['x','z','scale'] as const).map(k=><label key={k}>{({x:'좌우 위치',z:'앞뒤 위치',scale:'크기'})[k]}<input aria-label={k} type="range" min={k==='scale'?.3:k==='x'?-5.9:-4.9} max={k==='scale'?2:k==='x'?5.9:4.9} step={k==='x'||k==='z'?.001:.05} value={current[k]} onChange={e=>onChange({...current,[k]:+e.target.value})}/><span>{current[k].toFixed(2)}</span></label>)}</details>
   <div className="placement-secondary"><button onClick={onCancel}>취소</button><button aria-label="세부 조정에서 가구 복제" disabled={!canDuplicate} onClick={onDuplicate}><Copy size={16}/>복제</button><button className="remove-placement" onClick={onDelete}><Trash2 size={16}/>배치 삭제</button></div>
  </div></details>
 </section>;
}
