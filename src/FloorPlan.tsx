import {doorWidth,doorLeaves,DOOR_THICKNESS} from './doorLayout';
import {useEffect,useLayoutEffect,useRef,useState,type PointerEvent as ReactPointerEvent} from 'react';
import {bounds,doors,fixedFixtures,validPlacement,walls,type HomeData,type Item,type Placement} from './domain';
import {windowOpenings} from './architecture';
import {publishSelectionAnchor,selectionDragging} from './selectionOverlay';
import {PlacementGesture} from './placementEditing';
import {zoomPlan,snapPlacement,type SnapGuide} from './planEditing';
import {PlanMeasurements} from './PlanMeasurements';
import {Magnet,Minus,Plus,Maximize2} from 'lucide-react';
import './floorPlan.css';

type View={x:number;z:number;zoom:number};
const initialView:View={x:0,z:0,zoom:1};
const clamp=(n:number,a:number,b:number)=>Math.max(a,Math.min(b,n));
const colors:Record<string,string>={'소파':'#dfd9c9','침대':'#e5e8dc','테이블':'#cbb18e','책상':'#cbb18e','의자':'#ddc9aa','수납장':'#d0b896','조명':'#e9dbb1','장식품':'#b9c6a7'};

/** Symbolic top view of the same structure and placements used by the 3D house. */
export function FloorPlan({data,current,onSelect,onChange,blocked=false}:{data:HomeData;current:Placement|null|undefined;onSelect:(p:Placement)=>void;onChange:(p:Placement)=>void;blocked?:boolean}){
 const svg=useRef<SVGSVGElement>(null),surface=useRef<HTMLDivElement>(null),gesture=useRef(new PlacementGesture());
 const dragStart=useRef<{x:number;y:number}|null>(null);
 const pan=useRef<{id:number;x:number;z:number;clientX:number;clientY:number;scale:number}|null>(null);
 const pointers=useRef(new Map<number,{x:number;y:number}>()),multi=useRef(false),latest=useRef({onChange,current});latest.current={onChange,current};
 const [snap,setSnap]=useState(true),[guides,setGuides]=useState<SnapGuide[]>([]);
 const pinch=useRef<{view:View;from:{x:number;y:number};distance:number;width:number;height:number;cx:number;cy:number}|null>(null);
 const [view,setView]=useState(initialView),[layout,setLayout]=useState({width:1,height:1,right:20,bottom:110});
 const placements:Placement[]=data.placements.map(p=>current&&p.id===current.id?current:p);
 if(current&&!placements.some(p=>p.id===current.id))placements.push(current);
 const entries=placements.flatMap(p=>{const item=data.items.find(i=>i.id===p.itemId);return item?[{p,item}]:[];});
 const worldWidth=13.4/view.zoom,worldHeight=11.4/view.zoom,scale=Math.max(.001,Math.min(layout.width/worldWidth,layout.height/worldHeight));
 const selectedItem=data.items.find(i=>i.id===current?.itemId),valid=current&&selectedItem?validPlacement(current,selectedItem,data):false;
 const point=(x:number,y:number)=>{const matrix=svg.current?.getScreenCTM();if(!matrix||!svg.current)return null;const p=svg.current.createSVGPoint();p.x=x;p.y=y;try{return p.matrixTransform(matrix.inverse());}catch{return null;}};
 const finish=(cancel=false,id?:number)=>{
  const owner=gesture.current.pointerId,p=gesture.current.finish(id,cancel);
  if(p&&cancel)latest.current.onChange(p);
  if(p){setGuides([]);selectionDragging(false);}
  if(p&&owner!==null&&svg.current?.hasPointerCapture(owner))svg.current.releasePointerCapture(owner);
  if(pan.current&&(id===undefined||pan.current.id===id)){
   const owner=pan.current.id;pan.current=null;
   if(svg.current?.hasPointerCapture(owner))svg.current.releasePointerCapture(owner);
  }
 };
 useLayoutEffect(()=>{
  const measure=()=>{
   if(!surface.current)return;const root=surface.current.parentElement!.getBoundingClientRect(),tools=document.querySelector('.editor-tools')?.getBoundingClientRect();
   let right=20,bottom=110;
   if(tools){if(tools.left<root.left+root.width*.25)bottom=Math.max(bottom,root.bottom-tools.top+12);else right=Math.max(right,root.right-tools.left+12);}
   surface.current.style.right=`${right}px`;surface.current.style.bottom=`${bottom}px`;
   const r=surface.current.getBoundingClientRect();setLayout(old=>old.width===r.width&&old.height===r.height&&old.right===right&&old.bottom===bottom?old:{width:r.width,height:r.height,right,bottom});
  };
  measure();const observer=new ResizeObserver(measure);observer.observe(surface.current!.parentElement!);
  const tools=document.querySelector('.editor-tools');if(tools)observer.observe(tools);
  return()=>observer.disconnect();
 },[current?.id]);
 useLayoutEffect(()=>{
  const el=svg.current;if(!current||!selectedItem||!el){publishSelectionAnchor(null,'plan');return;}
  const matrix=el.getScreenCTM();if(!matrix)return;
  const pixels=Math.max(.001,Math.abs(matrix.a)),w=Math.max(selectedItem.size[0]*current.scale,44/pixels),d=Math.max(selectedItem.size[2]*current.scale,44/pixels),c=Math.abs(Math.cos(current.rotation)),s=Math.abs(Math.sin(current.rotation));
  const b={x:current.x,z:current.z,w:w*c+d*s,d:d*c+w*s};
  const points=[[b.x-b.w/2,b.z-b.d/2],[b.x+b.w/2,b.z+b.d/2]].map(([x,z])=>{const q=el.createSVGPoint();q.x=x;q.y=z;return q.matrixTransform(matrix);});
  const cx=(points[0].x+points[1].x)/2,cy=(points[0].y+points[1].y)/2;
  publishSelectionAnchor({id:current.id,source:'plan',rect:{left:Math.min(points[0].x,cx-22),top:Math.min(points[0].y,cy-22),right:Math.max(points[1].x,cx+22),bottom:Math.max(points[1].y,cy+22)}},'plan');
 },[current,selectedItem,view,layout]);
 useEffect(()=>()=>{selectionDragging(false);publishSelectionAnchor(null,'plan');},[]);
 useEffect(()=>{
  const cancel=()=>{pinch.current=null;finish(true);pointers.current.clear();multi.current=false;};
  const hidden=()=>{if(document.hidden)cancel();};
  const untrack=(e:PointerEvent)=>{pointers.current.delete(e.pointerId);if(pointers.current.size<2)pinch.current=null;if(!pointers.current.size)multi.current=false;};
  const home=()=>{finish();setView(initialView);};
  const focus=()=>{const p=latest.current.current,item=data.items.find(i=>i.id===p?.itemId);if(!p||!item)return;
   finish();const b=bounds(p,item);setView({x:p.x,z:p.z,zoom:clamp(Math.min(13.4/(b.w*1.8),11.4/(b.d*1.8)),1,6)});
  };
  window.addEventListener('pointerup',untrack,true);window.addEventListener('pointercancel',untrack,true);window.addEventListener('blur',cancel);window.addEventListener('minoom:input-reset',cancel);document.addEventListener('visibilitychange',hidden);
  window.addEventListener('minoom:plan-home',home);window.addEventListener('minoom:plan-focus',focus);
  return()=>{finish();window.removeEventListener('pointerup',untrack,true);window.removeEventListener('pointercancel',untrack,true);window.removeEventListener('blur',cancel);window.removeEventListener('minoom:input-reset',cancel);document.removeEventListener('visibilitychange',hidden);window.removeEventListener('minoom:plan-home',home);window.removeEventListener('minoom:plan-focus',focus);};
 },[data.items]);
 useEffect(()=>{if(blocked){pinch.current=null;finish(true);pointers.current.clear();multi.current=false;}},[blocked]);
 useEffect(()=>{if(!current)finish();},[Boolean(current)]);
 // Pinch and wheel share anchored zoom math; a single remaining finger waits until release.
 const zoom=(factor:number)=>{finish();setView(v=>{const zoom=clamp(v.zoom*factor,1,6);return zoom===1?initialView:{...v,zoom};});};
 useEffect(()=>{const el=svg.current;if(!el)return;const prevent=(e:WheelEvent)=>e.preventDefault();el.addEventListener('wheel',prevent,{passive:false});return()=>el.removeEventListener('wheel',prevent);},[]);
 const furnitureDown=(e:ReactPointerEvent<SVGGElement>,p:Placement)=>{
  if(blocked||multi.current||e.button!==0||(e.pointerType==='touch'&&!e.isPrimary))return;e.preventDefault();e.stopPropagation();
  if(current?.id!==p.id){onSelect(p);svg.current?.setPointerCapture(e.pointerId);return;}
  const at=point(e.clientX,e.clientY);if(!at||!gesture.current.start(e.pointerId,p,at.x,at.y))return;
  dragStart.current={x:e.clientX,y:e.clientY};selectionDragging(true);svg.current?.setPointerCapture(e.pointerId);
 };
 const touchStart=(e:ReactPointerEvent<SVGSVGElement>)=>{
  if(blocked||e.pointerType!=='touch')return;
  pointers.current.set(e.pointerId,{x:e.clientX,y:e.clientY});
  if(pointers.current.size>1){
   multi.current=true;finish(true);e.preventDefault();e.stopPropagation();
   if(pointers.current.size===2){
    const [a,b]=[...pointers.current.values()],r=svg.current!.getBoundingClientRect();
    pinch.current={view:{...view},from:{x:(a.x+b.x)/2-(r.x+r.width/2),y:(a.y+b.y)/2-(r.y+r.height/2)},distance:Math.max(1,Math.hypot(a.x-b.x,a.y-b.y)),width:r.width,height:r.height,cx:r.x+r.width/2,cy:r.y+r.height/2};
   }else pinch.current=null;
   for(const id of pointers.current.keys())svg.current?.setPointerCapture(id);
  }
 };
 const move=(e:ReactPointerEvent<SVGSVGElement>)=>{
  if(blocked)return;
  if(pointers.current.has(e.pointerId))pointers.current.set(e.pointerId,{x:e.clientX,y:e.clientY});
  if(multi.current){
   const g=pinch.current;if(g&&pointers.current.size===2){
    e.preventDefault();const [a,b]=[...pointers.current.values()];
    setView(zoomPlan(g.view,g,g.from,{x:(a.x+b.x)/2-g.cx,y:(a.y+b.y)/2-g.cy},Math.hypot(a.x-b.x,a.y-b.y)/g.distance));
   }return;
  }
  if(gesture.current.pointerId===e.pointerId&&dragStart.current){if(Math.hypot(e.clientX-dragStart.current.x,e.clientY-dragStart.current.y)<6)return;dragStart.current=null;}
  const at=point(e.clientX,e.clientY);if(at){const p=gesture.current.move(e.pointerId,at.x,at.y,snap?.05:.01);if(p){e.preventDefault();const item=data.items.find(i=>i.id===p.itemId),result=snap&&item?snapPlacement(p,item,data):{placement:p,guides:[]};setGuides(result.guides);onChange(result.placement);return;}}
  const g=pan.current;if(g&&g.id===e.pointerId){e.preventDefault();setView(v=>({...v,x:clamp(g.x-(e.clientX-g.clientX)/g.scale,-6,6),z:clamp(g.z-(e.clientY-g.clientY)/g.scale,-5,5)}));}
 };
 return <section className="floor-plan" aria-label="집 평면도">
  <div className="plan-bar"><label><span className="sr-only">가구</span><select aria-label="평면도 가구 선택" value={current?.id||''} disabled={blocked||!entries.length} onChange={e=>{const p=entries.find(v=>v.p.id===e.target.value)?.p;if(p)onSelect(p);}}><option value="">{entries.length?'가구 고르기':'배치된 가구 없음'}</option>{entries.map(({p,item},n)=><option key={p.id} value={p.id}>{item.name}{entries.some((v,i)=>i<n&&v.item.id===item.id)?` · ${entries.slice(0,n+1).filter(v=>v.item.id===item.id).length}`:''}</option>)}</select></label>
   <button className="plan-snap" aria-label="자동 맞춤" aria-pressed={snap} title="켜면 벽·가구에 맞춤, 끄면 1cm 단위 이동" disabled={blocked} onClick={()=>{setSnap(v=>!v);setGuides([]);}}><Magnet size={17}/><span>맞춤</span></button><div className="plan-zoom" role="group" aria-label="평면도 확대 축소"><button aria-label="평면도 축소" disabled={view.zoom<=1||blocked} onClick={()=>zoom(1/1.35)}><Minus size={17}/></button><button aria-label="평면도 확대" disabled={view.zoom>=6||blocked} onClick={()=>zoom(1.35)}><Plus size={17}/></button><button aria-label="평면도 전체 보기" disabled={blocked} onClick={()=>{finish();setView(initialView);}}><Maximize2 size={17}/></button></div>
  </div>
  <div ref={surface} className="plan-surface" style={{right:layout.right,bottom:layout.bottom}}>
   <svg ref={svg} viewBox={`${view.x-worldWidth/2} ${view.z-worldHeight/2} ${worldWidth} ${worldHeight}`} aria-label="가구를 선택하고 옮기는 평면도" className="plan-canvas"
    onPointerDownCapture={touchStart}
    onWheel={e=>{if(blocked||gesture.current.pointerId!==null||multi.current)return;const r=e.currentTarget.getBoundingClientRect(),at={x:e.clientX-r.x-r.width/2,y:e.clientY-r.y-r.height/2};setView(v=>zoomPlan(v,r,at,at,Math.exp(-clamp(e.deltaY,-200,200)*.003)));}}
    onPointerDown={e=>{if(blocked||multi.current||e.button!==0||view.zoom===1||(e.pointerType==='touch'&&!e.isPrimary))return;const matrix=svg.current?.getScreenCTM();if(!matrix)return;e.preventDefault();pan.current={id:e.pointerId,x:view.x,z:view.z,clientX:e.clientX,clientY:e.clientY,scale:Math.abs(matrix.a)};svg.current?.setPointerCapture(e.pointerId);}}
    onPointerMove={move} onPointerUp={e=>{finish(false,e.pointerId);pointers.current.delete(e.pointerId);if(!pointers.current.size)multi.current=false;}}
    onPointerCancel={e=>{pinch.current=null;finish(true,e.pointerId);pointers.current.delete(e.pointerId);if(!pointers.current.size)multi.current=false;}}
    onLostPointerCapture={e=>finish(true,e.pointerId)}>

    <rect x="-6" y="-5" width="12" height="10" rx=".04" fill="#f2eadb"/>
    <rect x="3.5" y="1.2" width="2.5" height="3.8" fill="#e2e6df"/>
    {fixedFixtures.map((r,n)=><g key={n}><rect x={r.x-r.w/2} y={r.z-r.d/2} width={r.w} height={r.d} fill="#d7d2c6" stroke="#8e877c" strokeWidth=".025"/>{view.zoom>1.6&&<text x={r.x} y={r.z} fontSize={9/scale} textAnchor="middle" className="plan-room">{['싱크대','세면대','변기','신발장','유리 칸막이'][n]}</text>}</g>)}
    {walls.map((w,n)=><rect key={n} x={w.x-w.w/2} y={w.z-w.d/2} width={w.w} height={w.d} fill="#7e776b"/>)}
    {windowOpenings.map(w=><g key={w.id}><rect x="-6.09" y={w.z-w.width/2} width=".18" height={w.width} fill="#ebf3ee" stroke="#9baea8" strokeWidth=".025"/><path d={`M -6.01 ${w.z-w.width/2} v ${w.width}`} stroke="#9baea8" strokeWidth=".025"/></g>)}
    {doors.map(d=><rect key={d.id} x={d.x-(d.axis==='x'?doorWidth(d)/2:.07)} y={d.z-(d.axis==='x'?.07:doorWidth(d)/2)} width={d.axis==='x'?doorWidth(d):.14} height={d.axis==='x'?.14:doorWidth(d)} fill={data.doors[d.id]?'#f8f3e8':'#c2a782'} stroke="#ae987b" strokeWidth=".025" strokeDasharray={data.doors[d.id]?'.08 .06':undefined}><title>{data.doors[d.id]?'열린 문':'닫힌 문'}</title></rect>)}
    {doors.filter(d=>data.doors[d.id]).flatMap(d=>doorLeaves(d,true).map((leaf,n)=><g key={`${d.id}-${n}`} transform={`translate(${leaf.x} ${leaf.z}) rotate(${-leaf.rotation*180/Math.PI})`}><rect x={-leaf.length/2} y={-DOOR_THICKNESS/2} width={leaf.length} height={DOOR_THICKNESS} fill="#c2b49a" stroke="#95866b" strokeWidth=".02"><title>열린 문짝</title></rect></g>))}
    {[...entries.filter(v=>v.p.id!==current?.id),...entries.filter(v=>v.p.id===current?.id)].map(({p,item})=>{
     const selected=p.id===current?.id,w=item.size[0]*p.scale,d=item.size[2]*p.scale,color=selected?(valid?'#8fa876':'#d96f61'):(colors[item.kind]||'#d6cec0');
     return <g key={p.id} data-placement-id={p.id} data-selected={selected} data-valid={selected?valid:undefined} className="plan-furniture" role="button" tabIndex={blocked?-1:0} aria-label={item.name} aria-pressed={selected} aria-disabled={blocked} transform={`translate(${p.x} ${p.z}) rotate(${-p.rotation*180/Math.PI})`}
      onPointerDown={e=>furnitureDown(e,p)} onKeyDown={e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();if(!blocked)onSelect(p);}}}>
      <title>{item.name} · {item.size[0]} × {item.size[2]}m</title>
      <rect x={-w/2} y={-d/2} width={w} height={d} rx={Math.min(.09,w/5,d/5)} fill={color} stroke={selected?(valid?'#566c46':'#a74135'):'#9a866d'} strokeWidth="1.5" vectorEffect="non-scaling-stroke"/>
      <FurnitureSymbol item={item} w={w} d={d}/>
      {selected&&<rect className="plan-drag-target" x={-Math.max(w,44/scale)/2} y={-Math.max(d,44/scale)/2} width={Math.max(w,44/scale)} height={Math.max(d,44/scale)} fill="transparent" stroke="#596d4b" strokeDasharray="4 3" strokeWidth="1" vectorEffect="non-scaling-stroke"/>}
     </g>;
    })}
    {scale>=18&&[[-4.1,-1.1,'침실'],[2.6,-1.1,'취미방'],[-2.5,3.2,'거실'],[1.7,1.9,'주방'],[4.8,3.4,'욕실']].map(([x,z,name])=><text key={name} x={x} y={z} className="plan-room" fontSize={11/scale} textAnchor="middle" paintOrder="stroke" stroke="#f7f3e9" strokeWidth={2/scale}>{name}</text>)}
    {current&&selectedItem&&<PlanMeasurements current={current} item={selectedItem} data={data} scale={scale} blocked={blocked}/>}
    {guides.map(g=><line key={g.axis} className="plan-guide" x1={g.axis==='x'?g.value:-6} x2={g.axis==='x'?g.value:6} y1={g.axis==='z'?g.value:-5} y2={g.axis==='z'?g.value:5} stroke="#566c46" strokeWidth="1" strokeDasharray="5 4" vectorEffect="non-scaling-stroke" pointerEvents="none"/>)}
    {current&&selectedItem&&!valid&&(()=>{const r=bounds(current,selectedItem);return <rect x={r.x-r.w/2} y={r.z-r.d/2} width={r.w} height={r.d} fill="none" stroke="#b4473a" strokeWidth="1.5" strokeDasharray="3 3" vectorEffect="non-scaling-stroke" pointerEvents="none"/>;})()}
   </svg>
  </div>
  {!entries.length&&<p className="plan-empty" role="status">가구 놓기에서 첫 가구를 추가해보세요.</p>}
 </section>;
}
function FurnitureSymbol({item,w,d}:{item:Item;w:number;d:number}){
 const style={fill:'none',stroke:'#756b5b',strokeWidth:.025,pointerEvents:'none' as const,opacity:.6};
 if(item.kind==='소파')return <g {...style}><path d={`M ${-w*.4} ${d*.36} V ${-d*.3} H ${w*.4} V ${d*.36} M 0 ${-d*.15} V ${d*.36}`}/></g>;
 if(item.kind==='침대')return <g {...style}><rect x={-w*.42} y={-d*.4} width={w*.36} height={d*.2} rx=".04"/><rect x={w*.06} y={-d*.4} width={w*.36} height={d*.2} rx=".04"/><path d={`M ${-w/2} ${-d*.12} H ${w/2}`}/></g>;
 if(item.kind==='의자')return <path {...style} d={`M ${-w*.4} ${-d*.3} H ${w*.4} M ${-w*.35} ${-d*.1} H ${w*.35} V ${d*.32} H ${-w*.35} Z`}/>;
 if(item.kind==='조명'||item.kind==='장식품')return <circle {...style} r={Math.min(w,d)*.3}/>;
 return null;
}
