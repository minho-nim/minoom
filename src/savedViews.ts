import type {HomeData} from './domain';
export type ViewPose={position:[number,number,number];target:[number,number,number]};
export type SavedView=ViewPose&{id:string;name:string};
export const VIEW_LIMIT=6,VIEW_NAME_LIMIT=24;
const fail=():never=>{throw Error('시점 정보가 올바르지 않아요. 집 가까이에서 다시 저장해주세요.');};
export function viewName(value:string){const name=value.trim();if(!name||name.length>VIEW_NAME_LIMIT)throw Error('시점 이름을 1~24자로 입력해주세요.');return name;}
export function parsePose(value:unknown):ViewPose{
 if(!value||typeof value!=='object')return fail();const v=value as Record<string,unknown>;
 const vector=(p:unknown):[number,number,number]=>{if(!Array.isArray(p)||p.length!==3||p.some(n=>typeof n!=='number'||!Number.isFinite(n)||Math.abs(n)>60))return fail();return [...p] as [number,number,number];};
 const position=vector(v.position),target=vector(v.target),distance=Math.hypot(...position.map((n,i)=>n-target[i]));
 if(position[1]<.1||position[1]>40||target[1]<-5||target[1]>10||distance<1.2-1e-6||distance>30||(position[1]-target[1])/distance<Math.cos(Math.PI/2.1)-1e-6)return fail();return {position,target};
}
export function parseSavedViews(value:unknown):SavedView[]{
 if(value===undefined)return [];if(!Array.isArray(value)||value.length>VIEW_LIMIT)return fail();const views=value.map(raw=>{if(!raw||typeof raw!=='object'||typeof raw.id!=='string'||! /^[a-zA-Z0-9_-]{1,100}$/.test(raw.id)||typeof raw.name!=='string')return fail();return {...parsePose(raw),id:raw.id,name:viewName(raw.name)};});if(new Set(views.map(v=>v.id)).size!==views.length)return fail();return views;
}
export function addSavedView(data:HomeData,view:SavedView):HomeData{const views=parseSavedViews(data.views);if(views.length>=VIEW_LIMIT)throw Error('시점은 6개까지 저장할 수 있어요. 쓰지 않는 시점을 지워주세요.');return {...data,views:parseSavedViews([...views,view])};}
export function renameSavedView(data:HomeData,id:string,name:string):HomeData{const views=parseSavedViews(data.views);if(!views.some(v=>v.id===id))throw Error('이 시점은 이미 삭제됐어요.');return {...data,views:views.map(v=>v.id===id?{...v,name:viewName(name)}:v)};}
export function removeSavedView(data:HomeData,id:string):HomeData{const views=parseSavedViews(data.views).filter(v=>v.id!==id),next={...data};if(views.length)next.views=views;else delete next.views;return next;}
