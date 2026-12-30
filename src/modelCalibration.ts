import {validPlacement,type HomeData,type Item} from './domain';
export function turnModel(item:Item,direction:1|-1):Item{return {...item,modelYaw:Math.atan2(Math.sin((item.modelYaw||0)+direction*Math.PI/2),Math.cos((item.modelYaw||0)+direction*Math.PI/2)),size:[item.size[2],item.size[1],item.size[0]]};}
export function calibrationChanged(a:Item,b:Item){return Math.abs(Math.atan2(Math.sin((a.modelYaw||0)-(b.modelYaw||0)),Math.cos((a.modelYaw||0)-(b.modelYaw||0))))>1e-6||a.size.some((n,i)=>Math.abs(n-b.size[i])>1e-8);}
export function calibrateCatalog(data:HomeData,edited:Item):HomeData{
 const existing=data.items.find(i=>i.id===edited.id);if(!existing)throw Error('가구가 목록에서 삭제됐어요. 다시 선택해주세요.');
 if(existing.mode!==edited.mode||existing.model!==edited.model||existing.updated!==edited.updated)throw Error('가구 정보가 바뀌었어요. 다시 열어 확인해주세요.');
 if(edited.size.some(n=>!Number.isFinite(n)||n<.05||n>5)||!Number.isFinite(edited.modelYaw??0))throw Error('크기는 5~500cm로 입력해주세요.');
 if(!calibrationChanged(existing,edited))return data;
 const next={...data,items:data.items.map(i=>i.id===edited.id?{...i,size:[...edited.size] as Item['size'],modelYaw:edited.modelYaw||0,updated:new Date().toISOString()}:i)};
 if(next.placements.some(p=>p.itemId===edited.id&&!validPlacement(p,next.items.find(i=>i.id===edited.id)!,next)))throw Error('이미 놓인 가구가 벽이나 다른 가구와 겹쳐요. 크기를 줄이거나 배치를 먼저 옮겨주세요.');
 return next;
}
