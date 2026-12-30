export type RenderQuality='auto'|'light'|'standard';
export const QUALITY_KEY='minoom-render-quality-v1';
export function validQuality(value:unknown):value is RenderQuality{return value==='auto'||value==='light'||value==='standard';}
export function renderProfile(value:RenderQuality,coarse:boolean){const effective=value==='auto'?(coarse?'light':'standard'):value;return {effective,dpr:[1,effective==='light'?1:1.5] as [number,number],shadows:effective==='standard',shadowSize:coarse?1024:2048};}
