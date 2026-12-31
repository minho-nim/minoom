import {effectiveRoomLighting,lightingRoomAt,roomNames} from './roomLighting';
import {nearbyInteraction,standingSpot} from './interactions';
import type {HomeData} from './domain';
export type InteractionPrompt={label:string;detail:string;available:boolean};
export function getInteractionPrompt(player:{x:number;z:number;action:string;seat:string},data:HomeData,occupiedSeat=''):InteractionPrompt{
 if(player.action==='sit'||player.action==='lie'){
  const available=Boolean(standingSpot(player,player.seat,data));
  return {label:'일어나기',detail:available?'다시 둘러보기':'주변에 일어설 공간이 없어요',available};
 }
 const target=nearbyInteraction(player,data,occupiedSeat);
 if(target?.kind==='light-switch')return {label:effectiveRoomLighting(data)[target.room].on?'조명 끄기':'조명 켜기',detail:roomNames[target.room]+' 벽 스위치',available:true};
 if(target?.kind==='door')return {label:data.doors[target.door.id]?'문 닫기':'문 열기',detail:({bedroom:'침실 문',studio:'작업실 문',bath:'욕실 문'})[target.door.id]||'문',available:true};
 if(target?.kind==='furniture'){
  const {item,placement}=target;
  const available=item.kind==='소파'||item.kind==='조명'||!(occupiedSeat===placement.id||occupiedSeat.startsWith(placement.id+':'));
  const label=item.kind==='침대'?'침대에 눕기':item.kind==='조명'?(effectiveRoomLighting(data)[lightingRoomAt(placement.x,placement.z)].on?'조명 끄기':'조명 켜기'):item.kind==='소파'?'소파에 앉기':'의자에 앉기';
  return {label,detail:available?(item.kind==='조명'?`${item.name} · ${roomNames[lightingRoomAt(placement.x,placement.z)]}`:item.name):'상대방이 사용 중이에요',available};
 }
 return {label:'가까운 가구 이용',detail:'문이나 가구 가까이에서 이용해요',available:false};
}
