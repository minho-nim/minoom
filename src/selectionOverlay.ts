import {create} from 'zustand';
export type ScreenRect={left:number;top:number;right:number;bottom:number};
export type SelectionAnchor={id:string;source:'plan'|'3d';rect:ScreenRect};
export const useSelectionOverlay=create<{anchor:SelectionAnchor|null;dragging:boolean}>(()=>({anchor:null,dragging:false}));
export function publishSelectionAnchor(next:SelectionAnchor|null,source:SelectionAnchor['source']){
 const old=useSelectionOverlay.getState().anchor;
 if(!next){if(old?.source===source)useSelectionOverlay.setState({anchor:null});return;}
 if(old?.id===next.id&&old.source===source&&(['left','top','right','bottom'] as const).every(k=>Math.abs(old.rect[k]-next.rect[k])<.5))return;
 useSelectionOverlay.setState({anchor:next});
}
export const selectionDragging=(dragging:boolean)=>{if(useSelectionOverlay.getState().dragging!==dragging)useSelectionOverlay.setState({dragging});};
const intersects=(a:ScreenRect,b:ScreenRect,gap=0)=>a.left<b.right+gap&&a.right>b.left-gap&&a.top<b.bottom+gap&&a.bottom>b.top-gap;
/** Place beside the selected footprint; return null when the panel is the safer fallback. */
export function positionSelectionTools(anchor:ScreenRect,area:ScreenRect,avoid:ScreenRect[],width=196,height=52):{left:number;top:number}|null{
 if(!Object.values(anchor).every(Number.isFinite)||!intersects(anchor,area)||area.right-area.left<width||area.bottom-area.top<height)return null;
 const cx=(Math.max(anchor.left,area.left)+Math.min(anchor.right,area.right))/2,cy=(Math.max(anchor.top,area.top)+Math.min(anchor.bottom,area.bottom))/2;
 const candidates=[{left:cx-width/2,top:anchor.top-height-12},{left:cx-width/2,top:anchor.bottom+12},{left:anchor.left-width-12,top:cy-height/2},{left:anchor.right+12,top:cy-height/2}];
 for(const raw of candidates){
  const left=Math.max(area.left,Math.min(area.right-width,raw.left)),top=Math.max(area.top,Math.min(area.bottom-height,raw.top)),r={left,top,right:left+width,bottom:top+height};
  if(!intersects(r,anchor,6)&&!avoid.some(a=>intersects(r,a,4)))return {left,top};
 }
 return null;
}
