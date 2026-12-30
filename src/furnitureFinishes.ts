import type {Item,Placement} from './domain';
export const woodFinishes={oak:{label:'밝은 오크',color:'#c4aa84',roughness:.82},walnut:{label:'월넛',color:'#77553e',roughness:.68}} as const;
export const fabricFinishes={ivory:{label:'아이보리',color:'#f0ebdf',roughness:.94},beige:{label:'베이지',color:'#c9b89b',roughness:.90},olive:{label:'올리브',color:'#91a07e',roughness:.96}} as const;
export type FurnitureFinish={wood?:keyof typeof woodFinishes;fabric?:keyof typeof fabricFinishes};
// shortcut: 연결 GLB의 임의 재질 편집은 지원하지 않는다. 명시적 재질 슬롯을 설계할 때 확장한다.
export function finishChannels(item:Pick<Item,'kind'|'mode'>){return {wood:item.mode==='basic'&&['소파','침대','테이블','책상','의자','수납장','기타'].includes(item.kind),fabric:item.mode==='basic'&&['소파','침대'].includes(item.kind)};}
/** Whitelisted IDs only; importing a finish never creates arbitrary shaders or file requests. */
export function parseFinish(value:unknown):FurnitureFinish|undefined{
 if(value===undefined)return undefined;if(!value||typeof value!=='object'||Array.isArray(value))throw Error('지원하지 않는 가구 마감이에요.');const v=value as Record<string,unknown>;
 if(Object.keys(v).some(k=>k!=='wood'&&k!=='fabric')||(v.wood!==undefined&&(typeof v.wood!=='string'||!Object.hasOwn(woodFinishes,v.wood)))||(v.fabric!==undefined&&(typeof v.fabric!=='string'||!Object.hasOwn(fabricFinishes,v.fabric))))throw Error('지원하지 않는 가구 마감이에요.');
 const finish={...(v.wood?{wood:v.wood as FurnitureFinish['wood']}:{}),...(v.fabric?{fabric:v.fabric as FurnitureFinish['fabric']}:{})};return Object.keys(finish).length?finish:undefined;
}
export function finishKey(finish?:FurnitureFinish){return `${finish?.wood||''}/${finish?.fabric||''}`;}
export function setPlacementFinish(p:Placement,channel:'wood'|'fabric',value:string):Placement{
 const finish=parseFinish({...p.finish,[channel]:value||undefined}),next={...p};if(finish)next.finish=finish;else delete next.finish;return next;
}
export function finishOptions(item:Pick<Item,'kind'|'mode'>,finish?:FurnitureFinish){const channels=finishChannels(item);return {wood:channels.wood&&finish?.wood?woodFinishes[finish.wood]:undefined,fabric:channels.fabric&&finish?.fabric?fabricFinishes[finish.fabric]:undefined};}
