import type {Placement,Item,Rect} from './domain';
export type OrientedRect=Rect&{rotation?:number};
export const furnitureRect=(p:Placement,i:Item):OrientedRect=>({id:p.id,x:p.x,z:p.z,w:i.size[0]*p.scale,d:i.size[2]*p.scale,rotation:p.rotation});
/** Separating-axis test in Three.js Y-rotation coordinates. Padding is a clearance, not a scaled footprint. */
export function orientedOverlap(a:OrientedRect,b:OrientedRect,pad=0){
 const axes=(r:number)=>[[Math.cos(r),-Math.sin(r)],[Math.sin(r),Math.cos(r)]],aa=axes(a.rotation||0),bb=axes(b.rotation||0);
 if(![a.x,a.z,a.w,a.d,a.rotation??0,b.x,b.z,b.w,b.d,b.rotation??0,pad].every(Number.isFinite))return true;
 return [...aa,...bb].every(([x,z])=>{
  const radius=(r:OrientedRect,v:number[][])=>Math.abs(x*v[0][0]+z*v[0][1])*r.w/2+Math.abs(x*v[1][0]+z*v[1][1])*r.d/2;
  return Math.abs((a.x-b.x)*x+(a.z-b.z)*z)<radius(a,aa)+radius(b,bb)+pad-1e-9;
 });
}
