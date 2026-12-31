import {finishKey} from './furnitureFinishes';
import {validPlacement,type Placement,type HomeData} from './domain';
export function clonePlacement(p:Placement):Placement{return {...p,...(p.finish?{finish:{...p.finish}}:{})};}
export function movePlacement(p:Placement,x:number,z:number,grid=.05):Placement{
 if(!Number.isFinite(x)||!Number.isFinite(z)||!Number.isFinite(grid)||grid<=0)return {...p};
 const snap=(n:number)=>Math.round(Math.max(-5.8,Math.min(5.8,n))*(1/grid))/(1/grid);
 return {...p,x:snap(x),z:snap(z)};
}
export function rotatePlacement(p:Placement,delta:number):Placement{if(!Number.isFinite(delta)||!Number.isFinite(p.rotation))return {...p};return {...p,rotation:Math.atan2(Math.sin(p.rotation+delta),Math.cos(p.rotation+delta))}}
export function commitPlacement(data:HomeData,p:Placement):HomeData{return {...data,placements:data.placements.some(v=>v.id===p.id)?data.placements.map(v=>v.id===p.id?clonePlacement(p):v):[...data.placements,clonePlacement(p)]}}
export function hasPlacementChanges(p:Placement,data:HomeData){
 const saved=data.placements.find(v=>v.id===p.id);
 return !saved||saved.itemId!==p.itemId||finishKey(saved.finish)!==finishKey(p.finish)||(['x','z','scale'] as const).some(k=>Math.abs(saved[k]-p[k])>1e-6)||Math.abs(Math.atan2(Math.sin(saved.rotation-p.rotation),Math.cos(saved.rotation-p.rotation)))>1e-6;
}
/** Shared by 3D floor rays and the plan: only one pointer owns a furniture drag. */
export class PlacementGesture{
 private gesture:{id:number;initial:Placement;last:Placement;dx:number;dz:number}|null=null;
 get pointerId(){return this.gesture?.id??null;}
 start(id:number,p:Placement,x:number,z:number){
  if(this.gesture||![x,z].every(Number.isFinite))return false;
  this.gesture={id,initial:{...p},last:{...p},dx:p.x-x,dz:p.z-z};return true;
 }
 move(id:number,x:number,z:number,grid=.05){
  const g=this.gesture;if(!g||g.id!==id)return null;
  g.last=movePlacement(g.initial,x+g.dx,z+g.dz,grid);return {...g.last};
 }
 finish(id?:number,cancel=false){
  const g=this.gesture;if(!g||(id!==undefined&&g.id!==id))return null;
  this.gesture=null;return {...(cancel?g.initial:g.last)};
 }
}

/** Copy a saved placement into the nearest free 5cm-grid spot, within 3m. No writes. */
export function duplicatePlacement(data:HomeData,p:Placement,id:string):Placement|null{
 const item=data.items.find(i=>i.id===p.itemId);
 if(!item||!id.trim()||data.placements.some(v=>v.id===id)||hasPlacementChanges(p,data))return null;
 const candidates:Placement[]=[];
 for(let ring=1;ring<=12;ring++)for(let n=0;n<24;n++){
  const angle=n*Math.PI/12,r=ring*.25;
  candidates.push({...movePlacement(p,p.x+Math.cos(angle)*r,p.z+Math.sin(angle)*r),id});
 }
 candidates.sort((a,b)=>Math.hypot(a.x-p.x,a.z-p.z)-Math.hypot(b.x-p.x,b.z-p.z));
 const found=candidates.find(copy=>validPlacement(copy,item,data));return found?clonePlacement(found):null;
}
