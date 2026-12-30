import {clonePlacement} from './placementEditing';
import type {Placement} from './domain';
const copy=(p:Placement[])=>p.map(clonePlacement);
const same=(a:Placement[],b:Placement[])=>JSON.stringify(a)===JSON.stringify(b);
type Change={before:Placement[];after:Placement[]};
// shortcut: 최근 30건을 현재 세션에만 보관한다. 기기 간 기록이 필요해질 때 별도 영구 이력으로 확장한다.
/** Placement-only history: never retains photo/model data or overwrites unrelated home fields. */
export class PlacementHistory{
 private past:Change[]=[];private future:Change[]=[];
 get canUndo(){return this.past.length>0;}
 get canRedo(){return this.future.length>0;}
 clear(){this.past=[];this.future=[];}
 record(before:Placement[],after:Placement[]){
  if(same(before,after))return;
  if(this.past.length&&!same(this.past.at(-1)!.after,before))this.clear();
  this.past.push({before:copy(before),after:copy(after)});this.past=this.past.slice(-30);this.future=[];
 }
 preview(direction:'undo'|'redo',current:Placement[]){
  const c=(direction==='undo'?this.past:this.future).at(-1);if(!c)return null;
  if(!same(current,direction==='undo'?c.after:c.before)){this.clear();return null;}
  return copy(direction==='undo'?c.before:c.after);
 }
 accept(direction:'undo'|'redo'){
  const source=direction==='undo'?this.past:this.future,target=direction==='undo'?this.future:this.past,c=source.pop();if(c)target.push(c);
 }
}
