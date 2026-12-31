import {lightingRoomAt,lightSwitches,type LightRoom} from './roomLighting';
import {canWalk,doors,obstacles,PLAYER_RADIUS,type HomeData,type Item,type Placement,type Rect} from './domain';

type Point={x:number;z:number};
type Target={kind:'light-switch';room:LightRoom}|{kind:'door';door:typeof doors[number]}|{kind:'furniture';placement:Placement;item:Item;point:Point;side:number};

/** 기존 이동 충돌과 같은 몸 너비로 경로 전체를 검사한다. 얇은 벽도 건너뛰지 않는다. */
function intersects(from:Point,to:Point,box:Rect){
 let enter=0,leave=1;
 for(const [axis,size] of [['x','w'],['z','d']] as const){
  const half=box[size]/2+PLAYER_RADIUS-1e-7;
  const min=box[axis]-half,max=box[axis]+half,delta=to[axis]-from[axis];
  if(Math.abs(delta)<1e-9){if(from[axis]<min||from[axis]>max)return false;continue}
  const a=(min-from[axis])/delta,b=(max-from[axis])/delta;
  enter=Math.max(enter,Math.min(a,b));leave=Math.min(leave,Math.max(a,b));
  if(enter>leave)return false;
 }
 return true;
}

export function clearInteractionPath(from:Point,to:Point,data:HomeData,ignorePlacementId?:string){
 if(![from.x,from.z,to.x,to.z].every(Number.isFinite))return false;
 return !obstacles(data).some(box=>{
  // 좌석은 이용할 가구 안에 있다. 그 가구만 제외하고 벽·문·다른 가구는 유지한다.
  if(ignorePlacementId&&box.id===ignorePlacementId)return false;
  return intersects(from,to,box);
 });
}

/** 안내와 실제 이용이 같은 대상 선택 규칙을 사용한다. 기존 문 우선순위는 유지한다. */
export function nearbyInteraction(from:Point,data:HomeData,occupiedSeat=''):Target|undefined{
 for(const s of lightSwitches){const target={x:s.x,z:s.approachZ};if(lightingRoomAt(from.x,from.z)===s.room&&Math.hypot(from.x-target.x,from.z-target.z)<.85&&clearInteractionPath(from,target,data))return {kind:'light-switch',room:s.room};}
 for(const door of doors){
  if(Math.hypot(door.x-from.x,door.z-from.z)>=1.8)continue;
  // 열려는 문 자체만 경로에서 제외한다. 다른 벽이나 닫힌 문은 통과할 수 없다.
  const opened={...data,doors:{...data.doors,[door.id]:true}};
  if(clearInteractionPath(from,door,opened))return {kind:'door',door};
 }
 for(const placement of data.placements){
  const item=data.items.find(i=>i.id===placement.itemId);
  if(!item||item.mode==='photo'||!['소파','침대','의자','조명'].includes(item.kind))continue;
  if(Math.hypot(placement.x-from.x,placement.z-from.z)>=1.9)continue;
  const occupied=occupiedSeat===placement.id||occupiedSeat.startsWith(placement.id+':');
  const sides=item.kind==='소파'?(occupied?[occupiedSeat.endsWith(':-0.55')?.55:-.55]:[.55,-.55]):[0];
  for(const side of sides){
   const point={x:placement.x+side*Math.cos(placement.rotation),z:placement.z-side*Math.sin(placement.rotation)};
   if(clearInteractionPath(from,point,data,placement.id))return {kind:'furniture',placement,item,point,side};
  }
 }
}

export function standingSpot(from:Point,seat:string,data:HomeData):Point|undefined{
 const occupied=data.placements.filter(p=>seat===p.id||seat.startsWith(p.id+':')).sort((a,b)=>b.id.length-a.id.length)[0];
 for(const [x,z] of [[1.4,0],[-1.4,0],[0,1.4],[0,-1.4],[2,0],[0,2]]){
  const point={x:from.x+x,z:from.z+z};
  if(canWalk(point.x,point.z,data)&&clearInteractionPath(from,point,data,occupied?.id))return point;
 }
}
