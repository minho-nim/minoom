import {bounds,obstacles,overlaps,validPlacement,walls,type HomeData,type Item,type Placement} from './domain';
export type WallDirection='left'|'right'|'up'|'down';
export const wallDirectionLabels:Record<WallDirection,string>={left:'왼쪽',right:'오른쪽',up:'위쪽',down:'아래쪽'};
export type WallDistance={direction:WallDirection;meters:number;from:{x:number;z:number};to:{x:number;z:number}};
/** Cardinal rays from the center of each AABB edge, to the first structural wall face. */
export function wallDistances(p:Placement,item:Item):WallDistance[]{
 const b=bounds(p,item);
 if(![b.x,b.z,b.w,b.d].every(Number.isFinite)||b.w<=0||b.d<=0||b.x-b.w/2<=-6||b.x+b.w/2>=6||b.z-b.d/2<=-5||b.z+b.d/2>=5||walls.some(w=>overlaps(b,w)))return [];
 return (['left','right','up','down'] as const).flatMap(direction=>{
  const horizontal=direction==='left'||direction==='right',negative=direction==='left'||direction==='up';
  const from={x:b.x+(horizontal?(negative?-b.w/2:b.w/2):0),z:b.z+(!horizontal?(negative?-b.d/2:b.d/2):0)};
  const hits=walls.flatMap(w=>{
   if(horizontal?Math.abs(b.z-w.z)>w.d/2:Math.abs(b.x-w.x)>w.w/2)return [];
   const face=horizontal?w.x+(negative?w.w/2:-w.w/2):w.z+(negative?w.d/2:-w.d/2),start=horizontal?from.x:from.z;
   const meters=negative?start-face:face-start;
   return meters>=0?[{direction,meters,from,to:horizontal?{x:face,z:from.z}:{x:from.x,z:face}}]:[];
  }).sort((a,b)=>a.meters-b.meters);
  return hits[0]?[hits[0]]:[];
 });
}
export function setWallDistance(data:HomeData,p:Placement,item:Item,direction:WallDirection,cm:number):{ok:true;placement:Placement}|{ok:false;error:string}{
 if(!Number.isFinite(cm)||cm<0||cm>1200||Math.abs(cm*10-Math.round(cm*10))>1e-6)return {ok:false,error:'0~1200cm 사이를 소수 첫째 자리까지 입력해주세요.'};
 if(!validPlacement(p,item,data))return {ok:false,error:'겹친 위치에서는 조정할 수 없어요. 먼저 가구를 옮겨주세요.'};
 const distance=wallDistances(p,item).find(v=>v.direction===direction);
 if(!distance)return {ok:false,error:'이 방향의 벽을 찾지 못했어요.'};
 const delta=cm/100-distance.meters,horizontal=direction==='left'||direction==='right',sign=direction==='left'||direction==='up'?1:-1;
 const next={...p,x:p.x+(horizontal?sign*delta:0),z:p.z+(!horizontal?sign*delta:0)};
 if(!validPlacement(next,item,data))return {ok:false,error:'벽이나 다른 가구와 겹쳐요. 간격을 바꿔주세요.'};
 const a=bounds(p,item),b=bounds(next,item),sweep={x:(a.x+b.x)/2,z:(a.z+b.z)/2,w:a.w+Math.abs(a.x-b.x),d:a.d+Math.abs(a.z-b.z)};
 if(obstacles(data).filter(o=>o.id!==p.id).some(o=>overlaps(sweep,o,.03)))return {ok:false,error:'이동 경로가 막혀 있어요. 가구를 건너뛰어 옮길 수 없어요.'};
 return {ok:true,placement:next};
}
export function editWallDistance(id:string,direction:WallDirection){window.dispatchEvent(new CustomEvent('minoom:wall-distance',{detail:{id,direction}}));}
