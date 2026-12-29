import type {Placement,HomeData} from './domain';
export function movePlacement(p:Placement,x:number,z:number):Placement{
 if(!Number.isFinite(x)||!Number.isFinite(z))return {...p};
 const snap=(n:number)=>Math.round(Math.max(-5.8,Math.min(5.8,n))*20)/20;
 return {...p,x:snap(x),z:snap(z)};
}
export function rotatePlacement(p:Placement,delta:number):Placement{return {...p,rotation:Math.atan2(Math.sin(p.rotation+delta),Math.cos(p.rotation+delta))}}
export function commitPlacement(data:HomeData,p:Placement):HomeData{return {...data,placements:data.placements.some(v=>v.id===p.id)?data.placements.map(v=>v.id===p.id?{...p}:v):[...data.placements,{...p}]}}
export function hasPlacementChanges(p:Placement,data:HomeData){
 const saved=data.placements.find(v=>v.id===p.id);
 return !saved||saved.itemId!==p.itemId||(['x','z','scale'] as const).some(k=>Math.abs(saved[k]-p[k])>1e-6)||Math.abs(Math.atan2(Math.sin(saved.rotation-p.rotation),Math.cos(saved.rotation-p.rotation)))>1e-6;
}
/** Shared by 3D floor rays and the plan: only one pointer owns a furniture drag. */
export class PlacementGesture{
 private gesture:{id:number;initial:Placement;last:Placement;dx:number;dz:number}|null=null;
 get pointerId(){return this.gesture?.id??null;}
 start(id:number,p:Placement,x:number,z:number){
  if(this.gesture||![x,z].every(Number.isFinite))return false;
  this.gesture={id,initial:{...p},last:{...p},dx:p.x-x,dz:p.z-z};return true;
 }
 move(id:number,x:number,z:number){
  const g=this.gesture;if(!g||g.id!==id)return null;
  g.last=movePlacement(g.initial,x+g.dx,z+g.dz);return {...g.last};
 }
 finish(id?:number,cancel=false){
  const g=this.gesture;if(!g||(id!==undefined&&g.id!==id))return null;
  this.gesture=null;return {...(cancel?g.initial:g.last)};
 }
}
