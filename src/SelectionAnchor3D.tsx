import {useEffect,useMemo} from 'react';
import {useFrame,useThree} from '@react-three/fiber';
import {Vector3} from 'three';
import {bounds,type Item,type Placement} from './domain';
import {publishSelectionAnchor} from './selectionOverlay';
/** Project declared dimensions with reusable vectors and R3F size; no Html root or DOM measurement per frame. */
export function SelectionAnchor3D({placement,item}:{placement:Placement;item:Item}){
 const {camera,size}=useThree(),vectors=useMemo(()=>Array.from({length:9},()=>new Vector3()),[]);
 useEffect(()=>()=>publishSelectionAnchor(null,'3d'),[]);
 useFrame(()=>{
  const b=bounds(placement,item),height=item.size[1]*placement.scale,center=vectors[8].set(b.x,height/2,b.z).project(camera);
  if(center.z<-1||center.z>1){publishSelectionAnchor(null,'3d');return;}
  let left=Infinity,right=-Infinity,top=Infinity,bottom=-Infinity,n=0;
  for(const x of [b.x-b.w/2,b.x+b.w/2])for(const y of [0,height])for(const z of [b.z-b.d/2,b.z+b.d/2]){
   const p=vectors[n++].set(x,y,z).project(camera),sx=size.left+(p.x+1)*size.width/2,sy=size.top+(1-p.y)*size.height/2;
   left=Math.min(left,sx);right=Math.max(right,sx);top=Math.min(top,sy);bottom=Math.max(bottom,sy);
  }
  publishSelectionAnchor({id:placement.id,source:'3d',rect:{left,right,top,bottom}},'3d');
 });
 return null;
}
