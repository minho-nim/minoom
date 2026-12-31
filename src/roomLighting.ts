import type {HomeData} from './domain';
export const roomIds=['living','bedroom','studio'] as const;
export type LightRoom=typeof roomIds[number];
export type RoomLight={on:boolean;brightness:number};
export type RoomLightingState=Record<LightRoom,RoomLight>;
export const roomNames:Record<LightRoom,string>={living:'거실·주방',bedroom:'침실',studio:'작업실'};
export const brightnessLevels=[.2,.4,.6,.8,1] as const;
export const lightSwitches=[{room:'living',x:-5.5,z:.08,approachZ:.45},{room:'bedroom',x:-.6,z:-.08,approachZ:-.45},{room:'studio',x:1.8,z:-.08,approachZ:-.45}] as const;
const invalid=():never=>{throw Error('방별 조명 정보가 올바르지 않아요.');};
export function parseRoomLighting(value:unknown):RoomLightingState|undefined{
 if(value===undefined)return undefined;if(!value||typeof value!=='object'||Array.isArray(value))return invalid();const v=value as Record<string,unknown>;
 if(Object.keys(v).length!==3||Object.keys(v).some(k=>!roomIds.includes(k as LightRoom)))return invalid();
 return Object.fromEntries(roomIds.map(id=>{const r=v[id] as Record<string,unknown>;if(!r||typeof r!=='object'||Array.isArray(r)||typeof r.on!=='boolean'||!brightnessLevels.includes(r.brightness as typeof brightnessLevels[number]))return invalid();return [id,{on:r.on,brightness:r.brightness}]})) as RoomLightingState;
}
export function readRoomLighting(data:Pick<HomeData,'lights'|'roomLighting'>):RoomLightingState{
 if(typeof data.lights!=='boolean')return invalid();const settings=parseRoomLighting(data.roomLighting);if(settings){if(roomIds.some(id=>settings[id].on)!==data.lights)return invalid();return settings;}
 return Object.fromEntries(roomIds.map(id=>[id,{on:data.lights,brightness:1}])) as RoomLightingState;
}
export function effectiveRoomLighting(data:Pick<HomeData,'lights'|'roomLighting'>){try{return readRoomLighting(data)}catch{return readRoomLighting({lights:Boolean(data.lights)})}}
export function setRoomLight(data:HomeData,id:LightRoom,patch:Partial<RoomLight>):HomeData{
 if(!roomIds.includes(id))return invalid();const rooms=readRoomLighting(data),settings=parseRoomLighting({...rooms,[id]:{...rooms[id],...patch}})!;return {...data,roomLighting:settings,lights:roomIds.some(id=>settings[id].on)};
}
export function toggleRoomLight(data:HomeData,id:LightRoom){return setRoomLight(data,id,{on:!effectiveRoomLighting(data)[id].on})}
export function setAllRoomLights(data:HomeData,on:boolean):HomeData{const settings=effectiveRoomLighting(data);for(const id of roomIds)settings[id]={...settings[id],on};return {...data,roomLighting:settings,lights:on};}
// shortcut: current fixed two-room plan; use room polygons when editable architecture is introduced.
export function lightingRoomAt(x:number,z:number):LightRoom{return z>=0?'living':x<0?'bedroom':'studio'}
