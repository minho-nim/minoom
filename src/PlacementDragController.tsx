import {useEffect,useRef} from 'react';
import {useThree} from '@react-three/fiber';
import * as THREE from 'three';
import type {Placement} from './domain';
import {useHome} from './store';
import {selectionDragging} from './selectionOverlay';
import {hasPlacementChanges,PlacementGesture} from './placementEditing';
export function PlacementDragController({draft,onChange}:{draft:Placement|null|undefined;onChange:(p:Placement)=>void}){
 const {camera,scene,gl,controls}=useThree();const finishRef=useRef<()=>void>(()=>{});const latest=useRef({draft,onChange});latest.current={draft,onChange};
 useEffect(()=>{
  const canvas=gl.domElement,raycaster=new THREE.Raycaster(),pointer=new THREE.Vector2(),floor=new THREE.Plane(new THREE.Vector3(0,1,0),0);const orbit=controls as unknown as {enabled:boolean}|undefined;
  const gesture=new PlacementGesture();let orbitEnabled=true;const touches=new Set<number>();let blockedTouch=false,start:{x:number;y:number}|null=null;
  const floorPoint=(e:PointerEvent)=>{const rect=canvas.getBoundingClientRect();pointer.set((e.clientX-rect.left)/rect.width*2-1,-(e.clientY-rect.top)/rect.height*2+1);raycaster.setFromCamera(pointer,camera);return raycaster.ray.intersectPlane(floor,new THREE.Vector3())};
  const stop=(e:PointerEvent)=>{e.preventDefault();e.stopImmediatePropagation()};
  const finish=(cancel=false,id?:number)=>{const owner=gesture.pointerId,p=gesture.finish(id,cancel);if(!p)return;selectionDragging(false);if(orbit)orbit.enabled=orbitEnabled;if(owner!==null&&canvas.hasPointerCapture(owner))canvas.releasePointerCapture(owner);canvas.classList.remove('moving-furniture');if(cancel)latest.current.onChange(p);};
  const cancel=()=>{finish(true);start=null;};
  finishRef.current=()=>finish();
  const outside=(e:PointerEvent)=>{if(e.target!==canvas)finish()};
  const down=(e:PointerEvent)=>{
   if(e.pointerType==='touch'){touches.add(e.pointerId);if(touches.size>1){blockedTouch=true;cancel();stop(e);return}if(blockedTouch){stop(e);return}}if(useHome.getState().panel||e.button!==0)return;if(gesture.pointerId!==null){stop(e);return}if(e.pointerType==='touch'&&!e.isPrimary)return;
   const point=floorPoint(e);if(!point)return;
   let id:string|undefined;
   for(const hit of raycaster.intersectObjects(scene.children,true)){let obj:THREE.Object3D|null=hit.object;while(obj&&!obj.userData.placementId)obj=obj.parent;if(obj?.userData.placementId){id=obj.userData.placementId;break}}
   if(!id)return;
   const pending=latest.current.draft;
   if(pending&&pending.id!==id&&hasPlacementChanges(pending,useHome.getState().data)){stop(e);useHome.getState().set({error:'현재 가구를 확정하거나 취소한 뒤 다른 가구를 선택해주세요.'});return}
   const p=pending?.id===id?pending:useHome.getState().data.placements.find(p=>p.id===id);if(!p)return;
   const selected=pending?.id||useHome.getState().selected;
   stop(e);useHome.getState().set({selected:p.id});latest.current.onChange({...p});
   if(selected!==p.id)return; // First touch only selects; the next drag moves the selected item.
   if(!gesture.start(e.pointerId,p,point.x,point.z))return;
   start={x:e.clientX,y:e.clientY};selectionDragging(true);orbitEnabled=orbit?.enabled??true;if(orbit)orbit.enabled=false;canvas.setPointerCapture(e.pointerId);canvas.classList.add('moving-furniture');
  };
  const move=(e:PointerEvent)=>{if(gesture.pointerId===null)return;stop(e);if(start&&Math.hypot(e.clientX-start.x,e.clientY-start.y)<6)return;start=null;const point=floorPoint(e);if(point){const p=gesture.move(e.pointerId,point.x,point.z,.01);if(p)latest.current.onChange(p);}};
  const release=(e:PointerEvent)=>{touches.delete(e.pointerId);if(!touches.size)blockedTouch=false;};
  const up=(e:PointerEvent)=>{release(e);if(gesture.pointerId===null)return;stop(e);finish(false,e.pointerId);};
  const interrupted=(e:PointerEvent)=>{release(e);if(gesture.pointerId===null)return;stop(e);finish(true,e.pointerId);};
  const reset=()=>{cancel();touches.clear();blockedTouch=false;};
  const unsubscribe=useHome.subscribe(s=>{if(s.panel)reset()});
  window.addEventListener('pointerup',release,true);window.addEventListener('pointercancel',release,true);document.addEventListener('pointerdown',outside,true);canvas.addEventListener('pointerdown',down,true);canvas.addEventListener('pointermove',move,true);canvas.addEventListener('pointerup',up,true);canvas.addEventListener('pointercancel',interrupted,true);canvas.addEventListener('lostpointercapture',interrupted,true);window.addEventListener('blur',reset);window.addEventListener('minoom:input-reset',reset);
  return()=>{finish();finishRef.current=()=>{};unsubscribe();window.removeEventListener('pointerup',release,true);window.removeEventListener('pointercancel',release,true);document.removeEventListener('pointerdown',outside,true);canvas.removeEventListener('pointerdown',down,true);canvas.removeEventListener('pointermove',move,true);canvas.removeEventListener('pointerup',up,true);canvas.removeEventListener('pointercancel',interrupted,true);canvas.removeEventListener('lostpointercapture',interrupted,true);window.removeEventListener('blur',reset);window.removeEventListener('minoom:input-reset',reset)};
 },[camera,scene,gl,controls]);
 useEffect(()=>{if(!draft)finishRef.current()},[Boolean(draft)]);
 return null;
}
