import {fabricFinishes,woodFinishes,finishChannels,setPlacementFinish} from './furnitureFinishes';
import type {Item,Placement} from './domain';
import './finishControls.css';
export function FinishControls({current,item,onChange}:{current:Placement;item:Item;onChange:(p:Placement)=>void}){
 const supported=finishChannels(item),available=supported.wood||supported.fabric;
 return <details className="finish-controls"><summary>색상·재질</summary><div className="finish-options">
 {available?<><p>선택한 배치만 바뀌어요. 3D 보기에서 확인한 뒤 ‘여기에 놓기’로 저장해주세요.</p>{supported.wood&&<label>목재 마감<select aria-label="목재 마감" value={current.finish?.wood||''} onChange={e=>onChange(setPlacementFinish(current,'wood',e.target.value))}><option value="">원래 마감</option>{Object.entries(woodFinishes).map(([id,p])=><option key={id} value={id}>{p.label}</option>)}</select></label>}{supported.fabric&&<label>패브릭 마감<select aria-label="패브릭 마감" value={current.finish?.fabric||''} onChange={e=>onChange(setPlacementFinish(current,'fabric',e.target.value))}><option value="">원래 마감</option>{Object.entries(fabricFinishes).map(([id,p])=><option key={id} value={id}>{p.label}</option>)}</select></label>}</>:<p>{item.mode==='glb'?'연결한 GLB는 원본 재질로 표시돼요.':'이 종류는 원래 마감을 사용해요.'}</p>}
 {current.finish&&<button onClick={()=>{const next={...current};delete next.finish;onChange(next)}}>마감 초기화</button>}
 </div></details>;
}
