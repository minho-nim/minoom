import type {Item,Placement} from './domain';
export type ViewArea={left:number;top:number;width:number;height:number};
/** Frame the furniture in the uncovered canvas area, including portrait screens. */
export function frameFurniture(p:Placement,item:Item,fov:number,viewport:{width:number;height:number},area:ViewArea){
 const values=[p.x,p.z,p.scale,...item.size,fov,viewport.width,viewport.height,...Object.values(area)];
 if(!values.every(Number.isFinite)||p.scale<=0||item.size.some(n=>n<=0)||fov<=0||fov>=160||viewport.width<=0||viewport.height<=0||area.width<64||area.height<64)return null;
 if(area.left<0||area.top<0||area.left+area.width>viewport.width||area.top+area.height>viewport.height)return null;
 const [w,h,d]=item.size.map(n=>n*p.scale),radius=Math.hypot(w,h,d)/2;
 const half=Math.atan(Math.tan(fov*Math.PI/360)*Math.min(area.width,area.height)/viewport.height);
 const distance=Math.max(1.5,radius/Math.sin(half)*1.15);
 const target:[number,number,number]=[p.x,h/2,p.z],unit=Math.sqrt(2);
 return {target,position:[p.x+distance*.6/unit,h/2+distance/unit,p.z+distance*.8/unit] as [number,number,number],distance,radius,
  offset:[viewport.width/2-(area.left+area.width/2),viewport.height/2-(area.top+area.height/2)] as [number,number]};
}
