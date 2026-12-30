import {wallDistances,wallDirectionLabels,editWallDistance} from './wallDistances';
import {useSelectionOverlay} from './selectionOverlay';
import type {HomeData,Item,Placement} from './domain';
export function PlanMeasurements({current,item,data,scale,blocked}:{current:Placement;item:Item;data:HomeData;scale:number;blocked:boolean}){
 const dragging=useSelectionOverlay(s=>s.dragging);if(dragging)return null;
 // shortcut: dimensions follow the shared AABB rather than an uploaded GLB silhouette; extend with oriented bounds when collision geometry changes.
 return <g className="plan-measurements">{wallDistances(current,item).map(d=>{
  const horizontal=d.direction==='left'||d.direction==='right',cx=(d.from.x+d.to.x)/2,cz=(d.from.z+d.to.z)/2,half=22/scale;
  const covered=data.placements.filter(p=>p.id!==current.id).some(p=>{const i=data.items.find(i=>i.id===p.itemId);if(!i)return false;const c=Math.abs(Math.cos(p.rotation)),s=Math.abs(Math.sin(p.rotation)),w=(i.size[0]*c+i.size[2]*s)*p.scale,depth=(i.size[2]*c+i.size[0]*s)*p.scale;return Math.abs(cx-p.x)<w/2+half&&Math.abs(cz-p.z)<depth/2+half;});
  const showLabel=d.meters*scale>=84&&!covered;
  return <g key={d.direction}>
   <path d={`M ${d.from.x} ${d.from.z} L ${d.to.x} ${d.to.z}`} className="distance-line" vectorEffect="non-scaling-stroke"/>
   {[d.from,d.to].map((v,n)=><path key={n} d={horizontal?`M ${v.x} ${v.z-4/scale} v ${8/scale}`:`M ${v.x-4/scale} ${v.z} h ${8/scale}`} className="distance-line" vectorEffect="non-scaling-stroke"/>)}
   {showLabel&&<g className="distance-label" role="button" tabIndex={blocked?-1:0} aria-label={`${wallDirectionLabels[d.direction]} 벽까지 ${(d.meters*100).toFixed(1)}cm, 조정`} aria-disabled={blocked} onPointerDown={e=>{e.stopPropagation();e.preventDefault();}} onClick={e=>{e.stopPropagation();if(!blocked)editWallDistance(current.id,d.direction);}} onKeyDown={e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();e.stopPropagation();if(!blocked)editWallDistance(current.id,d.direction);}}}>
    <rect x={cx-28/scale} y={cz-22/scale} width={56/scale} height={44/scale} rx={6/scale}/><text x={cx} y={cz} fontSize={11/scale} textAnchor="middle" dominantBaseline="middle">{(d.meters*100).toFixed(1)}<tspan fontSize={8/scale}> cm</tspan></text>
   </g>}
  </g>;
 })}</g>;
}
