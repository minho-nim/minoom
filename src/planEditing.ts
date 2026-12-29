import {bounds,obstacles,validPlacement,type HomeData,type Item,type Placement} from './domain';
export type PlanView={x:number;z:number;zoom:number};
export type PlanSize={width:number;height:number};
export type ScreenPoint={x:number;y:number};
export const planScale=(v:PlanView,s:PlanSize)=>Math.min(s.width/13.4,s.height/11.4)*v.zoom;
const clamp=(n:number,a:number,b:number)=>Math.max(a,Math.min(b,n));
/** Keep the world point under the pinch midpoint fixed, including midpoint translation. */
export function zoomPlan(v:PlanView,s:PlanSize,from:ScreenPoint,to:ScreenPoint,factor:number):PlanView{
 if(s.width<=0||s.height<=0||!Number.isFinite(factor)||factor<=0)return v;
 const zoom=clamp(v.zoom*factor,1,6),before=planScale(v,s),after=planScale({...v,zoom},s);
 return {x:clamp(v.x+from.x/before-to.x/after,-6,6),z:clamp(v.z+from.y/before-to.y/after,-5,5),zoom};
}
export type SnapGuide={axis:'x'|'z';value:number};
/** Small local adjustments only; every result still passes the common collision rules. */
export function snapPlacement(p:Placement,item:Item,data:HomeData,threshold=.12):{placement:Placement;guides:SnapGuide[]}{
 const b=bounds(p,item),xs:{value:number;line:number}[]=[],zs:{value:number;line:number}[]=[];
 for(const o of obstacles(data).filter(o=>o.id!==p.id)){
  if(Math.abs(o.z-b.z)<(o.d+b.d)/2+.5){
   xs.push({value:o.x-(o.w+b.w)/2-.04,line:o.x-o.w/2},{value:o.x+(o.w+b.w)/2+.04,line:o.x+o.w/2});
   if(o.id)xs.push({value:o.x,line:o.x},{value:o.x+(o.w-b.w)/2,line:o.x+o.w/2},{value:o.x-(o.w-b.w)/2,line:o.x-o.w/2});
  }
  if(Math.abs(o.x-b.x)<(o.w+b.w)/2+.5){
   zs.push({value:o.z-(o.d+b.d)/2-.04,line:o.z-o.d/2},{value:o.z+(o.d+b.d)/2+.04,line:o.z+o.d/2});
   if(o.id)zs.push({value:o.z,line:o.z},{value:o.z+(o.d-b.d)/2,line:o.z+o.d/2},{value:o.z-(o.d-b.d)/2,line:o.z-o.d/2});
  }
 }
 const near=(values:typeof xs,n:number)=>values.filter(v=>Math.abs(v.value-n)<=threshold).sort((a,b)=>Math.abs(a.value-n)-Math.abs(b.value-n)).slice(0,8);
 const x=near(xs,p.x),z=near(zs,p.z);
 const candidates=[...x.flatMap(a=>z.map(c=>({placement:{...p,x:a.value,z:c.value},guides:[{axis:'x' as const,value:a.line},{axis:'z' as const,value:c.line}]}))),...x.map(a=>({placement:{...p,x:a.value},guides:[{axis:'x' as const,value:a.line}]})),...z.map(c=>({placement:{...p,z:c.value},guides:[{axis:'z' as const,value:c.line}]}))];
 return candidates.find(v=>validPlacement(v.placement,item,data))||{placement:p,guides:[]};
}
