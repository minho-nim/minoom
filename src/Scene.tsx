import {RiverView} from './RiverView';
import {daylightAt} from './homeTime';
import {useHomeMinutes} from './useHomeTime';
import {LightSwitches} from './LightSwitches';
import {effectiveRoomLighting,lightingRoomAt,toggleRoomLight,type LightRoom} from './roomLighting';
import {CAPTURE_VIEW,APPLY_VIEW,type ViewRequest} from './viewCameraEvents';
import {parsePose} from './savedViews';
import {homeLighting} from './surfaceFinish';
import {DoorAssemblies,EntryFinish,TVStand,BathroomFinish} from './HomeFinishes';
import {useRenderProfile,ShadowUpdates} from './RenderQuality';
import {FurnitureModel as Model} from './FurnitureModel';
import {frameFurniture} from './editorFraming';
import {getInteractionPrompt} from './interactionPrompt';
import {PlacementDragController} from './PlacementDragController';
import {SelectionAnchor3D} from './SelectionAnchor3D';
import {PlacementFootprint} from './PlacementFootprint';
import {isMouseFpsClick} from './mobileInput';
import {nearbyInteraction,standingSpot} from './interactions';
import {Suspense,useEffect,useRef,useState,useMemo,Component,type ReactNode,type ComponentRef,type RefObject} from 'react';
import {Canvas,useFrame,useThree} from '@react-three/fiber';
import {OrbitControls,useGLTF,Html,Loader} from '@react-three/drei';
import {FloorSurfaces} from './Materials';
import {Box} from './Primitives';
import {WindowFacade,Kitchen,RoomLights} from './Interior';
import * as THREE from 'three';
import {explainLockFailure} from './pointerLock';
import {LookDrag} from './controls';
import {useHome,input,player} from './store';
import {walls,canWalk,validPlacement,type Item,type Placement} from './domain';
import {connection} from './backend';
export function interactionPrompt(){return getInteractionPrompt(player,useHome.getState().data,connection.peer?.seat);}
export function interactionLabel(){return interactionPrompt().label;}
export function interact(){
 const {data,update,set}=useHome.getState();
 const changeLight=(room:LightRoom)=>{try{update(toggleRoomLight(data,room))}catch{set({error:'조명 설정을 읽지 못했어요. 설정의 전체 켜기/끄기로 다시 설정해주세요.'})}};
 if(player.action==='sit'||player.action==='lie'){
  const spot=standingSpot(player,player.seat,data);
  if(!spot){set({error:'일어설 공간이 없습니다. 주변 가구를 옮겨주세요.'});return}
  Object.assign(player,spot,{action:'idle',seat:''});return;
 }
 const target=nearbyInteraction(player,data,connection.peer?.seat);
 if(target?.kind==='light-switch'){changeLight(target.room);return;}
 if(target?.kind==='door'){
  const {door}=target,next={...data,doors:{...data.doors,[door.id]:!data.doors[door.id]}};
  if(!canWalk(player.x,player.z,next)){set({error:'문이 움직일 자리를 비워주세요.'});return;}
  update(next);return;
 }
 if(target?.kind==='furniture'){
  const {placement:p,item:i,point,side}=target;
  if(i.kind==='조명'){changeLight(lightingRoomAt(p.x,p.z));return}
  const partner=connection.peer;
  const occupied=partner?.seat===p.id||partner?.seat?.startsWith(p.id+':');
  if(occupied&&i.kind!=='소파'){set({error:'상대방이 사용 중이에요.'});return}
  Object.assign(player,point,{action:i.kind==='침대'?'lie':'sit',seat:i.kind==='소파'?p.id+':'+side:p.id,yaw:p.rotation+Math.PI});return;
 }
 set({error:'문, 소파, 의자, 침대 또는 조명에 더 가까이 다가가세요.'});
}
export function FirstPersonCamera({speed,sensitivity}:{speed:number;sensitivity:number}){const {camera,gl}=useThree();const keys=useRef(new Set<string>());const pitch=useRef(0);useEffect(()=>{
 const canvas=gl.domElement,drag=new LookDrag();let mouseDragFallback=false;const oldTouchAction=canvas.style.touchAction;canvas.style.touchAction='none';canvas.classList.add('look-canvas');
 const down=(e:KeyboardEvent)=>{if((e.target as HTMLElement).matches('input,textarea,select')||useHome.getState().panel)return;if(matchMedia('(pointer:fine)').matches&&document.pointerLockElement!==canvas&&!mouseDragFallback)return;keys.current.add(e.code);if(e.code==='KeyE'&&!e.repeat)interact();if(e.code==='Escape')cancel()};
 const up=(e:KeyboardEvent)=>keys.current.delete(e.code);
 let pending=false,specificFailure=false;let errorTimer:ReturnType<typeof setTimeout>|undefined;
 const failLock=(error?:unknown)=>{pending=false;mouseDragFallback=true;canvas.classList.add('drag-fallback');const issue=explainLockFailure(error,{supported:typeof canvas.requestPointerLock==='function',focused:document.hasFocus(),embedded:window.self!==window.top});useHome.getState().set({lookMode:'error',lockIssue:issue});specificFailure=Boolean(error)};
 const requestLock=()=>{if(pending||document.pointerLockElement===canvas||useHome.getState().panel)return;clearTimeout(errorTimer);pending=true;specificFailure=false;useHome.getState().set({lookMode:'ready',lockIssue:null});if(!canvas.requestPointerLock){failLock();return}try{Promise.resolve(canvas.requestPointerLock()).catch(failLock)}catch(error){failLock(error)}};
 const nativeError=()=>{clearTimeout(errorTimer);errorTimer=setTimeout(()=>{if(!specificFailure)failLock()},50)};
 const chooseDrag=()=>{mouseDragFallback=true;canvas.classList.add('drag-fallback');useHome.getState().set({lookMode:'drag',lockIssue:null})};
 const click=(e:MouseEvent)=>{if(!isMouseFpsClick((e as PointerEvent).pointerType,matchMedia('(hover:hover)').matches))return;if(e.button===0&&!mouseDragFallback)requestLock()};
 const pointerDown=(e:PointerEvent)=>{if(e.button!==0||useHome.getState().panel)return;if(e.pointerType==='mouse'&&!mouseDragFallback)return;if(!drag.start(e.pointerId,e.clientX,e.clientY))return;canvas.setPointerCapture(e.pointerId);canvas.classList.add('looking')};
 const pointerMove=(e:PointerEvent)=>{if(e.pointerType==='mouse'&&!mouseDragFallback)return;const [x,y]=drag.move(e.pointerId,e.clientX,e.clientY);input.lookX+=x;input.lookY+=y};
 const pointerEnd=(e:PointerEvent)=>{drag.end(e.pointerId);if(!drag.active)canvas.classList.remove('looking');if(canvas.hasPointerCapture(e.pointerId))canvas.releasePointerCapture(e.pointerId)};
 const cancel=()=>{drag.end();keys.current.clear();canvas.classList.remove('looking');input.x=input.z=input.lookX=input.lookY=0};
 const mouseMove=(e:MouseEvent)=>{if(document.pointerLockElement!==canvas||useHome.getState().panel)return;input.lookX+=e.movementX*.5;input.lookY+=e.movementY*.5};
 const lockChange=()=>{pending=false;clearTimeout(errorTimer);cancel();if(document.pointerLockElement===canvas){mouseDragFallback=false;canvas.classList.remove('drag-fallback');useHome.getState().set({lookMode:'fps',lockIssue:null})}else if(!mouseDragFallback)useHome.getState().set({lookMode:'ready'})};
 const unsubscribe=useHome.subscribe(state=>{if(state.panel&&document.pointerLockElement===canvas)document.exitPointerLock()});
 document.addEventListener('mousemove',mouseMove);document.addEventListener('pointerlockchange',lockChange);document.addEventListener('pointerlockerror',nativeError);window.addEventListener('minoom:fps-start',requestLock);window.addEventListener('minoom:drag-start',chooseDrag);canvas.addEventListener('click',click);
 window.addEventListener('keydown',down);window.addEventListener('keyup',up);window.addEventListener('blur',cancel);window.addEventListener('minoom:input-reset',cancel);canvas.addEventListener('pointerdown',pointerDown);canvas.addEventListener('pointermove',pointerMove);canvas.addEventListener('pointerup',pointerEnd);canvas.addEventListener('pointercancel',pointerEnd);canvas.addEventListener('lostpointercapture',pointerEnd);
 return()=>{clearTimeout(errorTimer);window.removeEventListener('minoom:fps-start',requestLock);window.removeEventListener('minoom:drag-start',chooseDrag);canvas.removeEventListener('click',click);useHome.getState().set({lookMode:'ready',lockIssue:null});unsubscribe();document.removeEventListener('mousemove',mouseMove);document.removeEventListener('pointerlockchange',lockChange);document.removeEventListener('pointerlockerror',nativeError);if(document.pointerLockElement===canvas)document.exitPointerLock();cancel();if(player.action==='walk')player.action='idle';canvas.style.touchAction=oldTouchAction;canvas.classList.remove('look-canvas','drag-fallback');window.removeEventListener('keydown',down);window.removeEventListener('keyup',up);window.removeEventListener('blur',cancel);window.removeEventListener('minoom:input-reset',cancel);canvas.removeEventListener('pointerdown',pointerDown);canvas.removeEventListener('pointermove',pointerMove);canvas.removeEventListener('pointerup',pointerEnd);canvas.removeEventListener('pointercancel',pointerEnd);canvas.removeEventListener('lostpointercapture',pointerEnd)};
 },[gl]);useFrame((_,delta)=>{if(useHome.getState().panel){keys.current.clear();input.x=input.z=input.lookX=input.lookY=0;return}const dt=Math.min(delta,.04);player.yaw-=input.lookX*.004*sensitivity;pitch.current=Math.max(-1.2,Math.min(1.2,pitch.current-input.lookY*.004*sensitivity));input.lookX=input.lookY=0;if(!['sit','lie'].includes(player.action)){let x=Number(keys.current.has('KeyD'))-Number(keys.current.has('KeyA'))+input.x,z=Number(keys.current.has('KeyS'))-Number(keys.current.has('KeyW'))+input.z;const len=Math.max(1,Math.hypot(x,z));x/=len;z/=len;const dx=(x*Math.cos(player.yaw)+z*Math.sin(player.yaw))*speed*dt,dz=(-x*Math.sin(player.yaw)+z*Math.cos(player.yaw))*speed*dt;const data=useHome.getState().data;if(canWalk(player.x+dx,player.z,data))player.x+=dx;if(canWalk(player.x,player.z+dz,data))player.z+=dz;player.action=Math.abs(x)+Math.abs(z)>.05?'walk':'idle'}camera.position.set(player.x,player.action==='sit'?1.05:player.action==='lie'?.75:1.55,player.z);camera.rotation.set(pitch.current,player.yaw,0,'YXZ')});return null}
export function ThirdPersonCamera(){return null} // reserved camera adapter, not offered in v0.1
export function InteriorEditorCamera({controlsRef}:{controlsRef?:RefObject<ComponentRef<typeof OrbitControls>|null>}){return <OrbitControls ref={controlsRef} makeDefault target={[0,0,0]} minDistance={1.2} maxDistance={22} maxPolarAngle={Math.PI/2.1}/>}
function EditorSetup({draft}:{draft?:Placement|null}){
 const {camera,gl}=useThree();const mode=useHome(s=>s.mode);
 const controls=useRef<ComponentRef<typeof OrbitControls>>(null),latest=useRef(draft),focused=useRef(false);latest.current=draft;
 const home=()=>{
  if(!(camera instanceof THREE.PerspectiveCamera))return;
  focused.current=false;camera.clearViewOffset();camera.far=150;camera.position.set(10,13,14);camera.lookAt(0,0,0);
  if(controls.current){const c=controls.current,damping=c.enableDamping;c.enableDamping=false;c.update();c.target.set(0,0,0);c.maxDistance=22;camera.position.set(10,13,14);c.update();c.enableDamping=damping;}
  camera.updateProjectionMatrix();
 };
 useEffect(()=>{home();return()=>{if(camera instanceof THREE.PerspectiveCamera){camera.clearViewOffset();camera.far=150;camera.updateProjectionMatrix();}};},[camera,mode]);
 useEffect(()=>{
  const focus=()=>{
   const state=useHome.getState();if(state.mode!=='editor'||state.panel||!(camera instanceof THREE.PerspectiveCamera)||!controls.current)return;
   const p=latest.current||state.data.placements.find(p=>p.id===state.selected),item=state.data.items.find(i=>i.id===p?.itemId);if(!p||!item)return;
   document.querySelectorAll<HTMLDetailsElement>('.editor-tools details').forEach(detail=>{detail.open=false});
   const rect=gl.domElement.getBoundingClientRect(),tools=document.querySelector('.editor-tools')?.getBoundingClientRect();
   let right=rect.width-20,bottom=rect.height-20;
   if(tools){if(tools.left<rect.left+rect.width*.25)bottom=Math.min(bottom,tools.top-rect.top-16);else right=Math.min(right,tools.left-rect.left-16);}
   const area={left:20,top:80,width:right-20,height:bottom-80};
   const view=frameFurniture(p,item,camera.fov,{width:rect.width,height:rect.height},area);
   if(!view){home();state.set({error:'가구를 볼 공간이 부족해요. 세부 조정을 접거나 화면을 세로로 돌려주세요.'});return;}
   const c=controls.current,damping=c.enableDamping;c.enableDamping=false;c.update();
   camera.position.set(...view.position);c.target.set(...view.target);c.maxDistance=Math.max(22,view.distance*1.5);
   camera.far=Math.max(70,view.distance+view.radius*4);camera.setViewOffset(rect.width,rect.height,...view.offset,rect.width,rect.height);c.update();c.enableDamping=damping;focused.current=true;
  };
  const resize=()=>{if(focused.current)focus();};
  window.addEventListener('minoom:editor-focus',focus);window.addEventListener('minoom:editor-home',home);window.addEventListener('resize',resize);
  return()=>{window.removeEventListener('minoom:editor-focus',focus);window.removeEventListener('minoom:editor-home',home);window.removeEventListener('resize',resize);};
 },[camera,gl]);
 useEffect(()=>{
  const request=(event:Event)=>{const detail=(event as CustomEvent<ViewRequest>).detail,state=useHome.getState(),c=controls.current;if(!detail||typeof detail.reply!=='function')return;
   if(state.mode!=='overview'||state.panel||!(camera instanceof THREE.PerspectiveCamera)||!c){detail.reply(null);return;}
   const damping=c.enableDamping;c.enableDamping=false;
   try{c.update();if(event.type===APPLY_VIEW){const view=parsePose(detail.pose);focused.current=false;camera.clearViewOffset();camera.zoom=1;camera.far=150;c.maxDistance=Math.max(22,Math.hypot(...view.position.map((n,i)=>n-view.target[i]))+.01);camera.position.fromArray(view.position);c.target.fromArray(view.target);camera.updateProjectionMatrix();c.update();}
    if(camera.view?.enabled){detail.reply(null);return;}detail.reply(parsePose({position:camera.position.toArray(),target:c.target.toArray()}));
   }catch{detail.reply(null)}finally{c.enableDamping=damping;}
  };
  window.addEventListener(CAPTURE_VIEW,request);window.addEventListener(APPLY_VIEW,request);return()=>{window.removeEventListener(CAPTURE_VIEW,request);window.removeEventListener(APPLY_VIEW,request)};
 },[camera]);
 return <InteriorEditorCamera controlsRef={controls}/>;
}
export function CameraModeManager({speed,sensitivity,draft}:{speed:number;sensitivity:number;draft?:Placement|null}){const mode=useHome(s=>s.mode);return mode==='life'?<FirstPersonCamera speed={speed} sensitivity={sensitivity}/>:<EditorSetup draft={draft}/>}
export default function Scene({speed,sensitivity,draft,onDraftChange,suspended=false}:{speed:number;sensitivity:number;draft?:Placement|null;onDraftChange:(p:Placement)=>void;suspended?:boolean}){const {data,mode,selected,set}=useHome();const minutes=useHomeMinutes(),day=daylightAt(minutes);const quality=useRenderProfile(),shadowSize=quality.shadowSize,lighting=effectiveRoomLighting(data);const shadowRevision=useMemo(()=>({items:data.items,placements:data.placements,doors:data.doors,lights:data.lights,roomLighting:data.roomLighting,minutes,mode,draft}),[data.items,data.placements,data.doors,data.lights,data.roomLighting,minutes,mode,draft]);return <><Canvas frameloop={suspended?'never':'always'} shadows={quality.shadows} dpr={quality.dpr} camera={{fov:65,near:.05,far:150}} gl={{antialias:true}}><color attach="background" args={[day.background]}/><ShadowUpdates enabled={quality.shadows} size={shadowSize} revision={shadowRevision}/><ambientLight intensity={day.ambient}/><hemisphereLight args={[day.horizon,'#7b8176',day.sky]}/><directionalLight name="daylight-sun" position={day.sunPosition} intensity={day.sun} color={day.sunColor} shadow-bias={-.0003} shadow-normalBias={.025} castShadow shadow-mapSize={[shadowSize,shadowSize]} shadow-camera-left={-9} shadow-camera-right={9} shadow-camera-top={9} shadow-camera-bottom={-9}/>{lighting.living.on&&<pointLight name="room-living" position={[-2,2.5,2]} intensity={homeLighting.living*lighting.living.brightness} color="#fff0dd" distance={12}/>}{!suspended&&<CameraModeManager speed={speed} sensitivity={sensitivity} draft={draft}/>}{mode==='editor'&&!suspended&&<PlacementDragController draft={draft} onChange={onDraftChange}/>}{mode==='editor'&&!suspended&&(draft||data.placements.find(p=>p.id===selected))&&(()=>{const p=draft||data.placements.find(p=>p.id===selected)!,item=data.items.find(i=>i.id===p.itemId);return item?<SelectionAnchor3D placement={p} item={item}/>:null;})()}<Box p={[0,-.12,0]} s={[12,.2,10]} c="#c1a57f"/><FloorSurfaces/>{walls.map((w,n)=><Box key={'skirting'+n} p={[w.x,.045,w.z]} s={[w.w+.025,.12,w.d+.025]} c="#deddd7" r={.004}/>)}{walls.filter((_,i)=>mode!=='life'||i!==2).map((w,i)=><Box key={i} p={[w.x,mode!=='life'?.29:1.34,w.z]} s={[w.w,mode!=='life'?.62:2.72,w.d]} c="#eeece4" r={.001}/>)}{mode==='life'&&<><WindowFacade/><RiverView day={day}/></>}{mode==='life'&&<Box p={[0,2.76,0]} s={[12,.12,10]} c="#f2f0e8" r={.001}/>}<DoorAssemblies states={data.doors} cutaway={mode!=='life'}/>{draft&&data.items.find(i=>i.id===draft.itemId)&&<group userData={{placementId:draft.id}} position={[draft.x,0,draft.z]} rotation={[0,draft.rotation,0]} scale={draft.scale}><Model finish={draft.finish} i={data.items.find(i=>i.id===draft.itemId)!}/><TVStand item={data.items.find(i=>i.id===draft.itemId)!}/><PlacementFootprint item={data.items.find(i=>i.id===draft.itemId)!} valid={validPlacement(draft,data.items.find(i=>i.id===draft.itemId)!,data)}/></group>}{data.placements.filter(p=>p.id!==draft?.id).map(p=>{const i=data.items.find(i=>i.id===p.itemId);return i?<group key={p.id} userData={{placementId:p.id}} position={[p.x,0,p.z]} rotation={[0,p.rotation,0]} scale={p.scale}><Model finish={p.finish} i={i}/><TVStand item={i}/></group>:null})}<Kitchen lit={lighting.living.on} brightness={lighting.living.brightness}/><RoomLights lighting={lighting} overview={mode!=='life'}/>{mode==='life'&&<LightSwitches lighting={lighting}/>}<BathroomFinish cutaway={mode!=='life'}/><EntryFinish cutaway={mode!=='life'}/><Box p={[-3,.002,1.6]} s={[3.7,.015,2.7]} c="#eee7d8" surface="linen"/>{mode!=='life'&&[[-3,-2.4,'침실'],[3,-2.4,'작업실'],[-3,3,'거실'],[1.7,2,'주방'],[4.8,3,'욕실']].map(([x,z,label])=><Html key={label} position={[Number(x),.05,Number(z)]} center><span className="room-label">{label}</span></Html>)}</Canvas><Loader containerStyles={{background:'#eeece4'}} dataStyles={{color:'#566c50'}} dataInterpolation={p=>`불러오는 중 ${p.toFixed(0)}%`}/></>}
