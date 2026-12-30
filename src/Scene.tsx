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
import {walls,doors,canWalk,validPlacement,type Item,type Placement} from './domain';
import {connection,assetUrl} from './backend';
function Furniture({item:i}:{item:Item}){const [w,h,d]=i.size;const wood='#aa8057',cream='#ded8c9';return <group>{i.kind==='소파'?<><Box p={[0,.25,0]} s={[w,.32,d]} c={cream} surface="fabric"/><Box p={[0,.62,-d/2+.12]} s={[w,.5,.2]} c={cream} surface="fabric"/>{[-1,1].map(n=><Box key={n} p={[n*(w/2-.1),.5,0]} s={[.2,.45,d]} c={cream} surface="fabric"/>)}{[-.25,.25].map(n=><Box key={n} p={[n*w,.46,.06]} s={[w*.42,.16,d*.7]} c="#ebe5da" surface="fabric"/>)}</>:i.kind==='침대'?<><Box p={[0,.21,0]} s={[w,.28,d]} c={wood}/><Box p={[0,.49,0]} s={[w,.3,d]} c="#f6f2e7" surface="fabric"/><Box p={[0,.67,.35]} s={[w+.02,.12,d*.6]} c="#acb7a3" surface="fabric"/><Box p={[0,.63,-d*.32]} s={[w*.8,.2,.42]} c="#fffaf0" surface="fabric"/><Box p={[0,.6,-d/2]} s={[w,1.05,.1]} c={wood}/></>:i.kind==='테이블'||i.kind==='책상'?<><Box p={[0,h-.05,0]} s={[w,.1,d]} c={wood}/>{[-1,1].flatMap(x=>[-1,1].map(z=><Box key={`${x}${z}`} p={[x*(w/2-.08),h/2,z*(d/2-.08)]} s={[.06,h-.1,.06]} c={wood}/>))}{i.kind==='책상'&&<><Box p={[0,h+.3,-.15]} s={[.65,.4,.04]} c="#323a39"/><Box p={[0,h+.1,-.15]} s={[.05,.2,.05]} c="#343d3a"/></>}</>:i.kind==='의자'?<><Box p={[0,.43,0]} s={[w,.1,d]} c={wood}/><Box p={[0,.7,-d/2+.04]} s={[w,.4,.07]} c={wood}/>{[-1,1].flatMap(x=>[-1,1].map(z=><Box key={`${x}${z}`} p={[x*w*.37,.2,z*d*.37]} s={[.045,.4,.045]} c={wood}/>))}</>:i.kind==='조명'?<><mesh position={[0,.04,0]}><cylinderGeometry args={[.2,.22,.08,24]}/><meshStandardMaterial color="#655b45"/></mesh><Box p={[0,h/2,0]} s={[.035,h,.035]} c="#655b45"/><mesh position={[0,h-.16,0]}><cylinderGeometry args={[w*.35,w*.6,.35,32]}/><meshStandardMaterial color="#f5e6c6"/></mesh></>:i.kind==='장식품'?<><mesh position={[0,.16,0]} castShadow><cylinderGeometry args={[w*.4,w*.28,.32,20]}/><meshStandardMaterial color="#c3aa8a"/></mesh>{[0,1,2,3,4].map(n=><mesh key={n} position={[Math.sin(n*2)*.15,.45+n*.07,Math.cos(n*2)*.12]} rotation={[0,n,.4]} castShadow><sphereGeometry args={[.15,12,12]}/><meshStandardMaterial color="#667f58"/></mesh>)}</>:<><Box p={[0,h/2,0]} s={[w,h,d]} c={wood}/>{[.33,.66].map(n=><Box key={n} p={[0,h*n,d/2+.005]} s={[w*.95,.015,.015]} c="#755435"/>)}</>}</group>}
class ModelBoundary extends Component<{children:ReactNode},{failed:boolean}>{state={failed:false};static getDerivedStateFromError(){return {failed:true}}render(){return this.state.failed?<Html center><span className="model-error">모델 로드 실패 · 컬렉션에서 수정</span></Html>:this.props.children}}
function Glb({url,size}:{url:string;size:Item['size']}){const {scene}=useGLTF(url);const {clone,v}=useMemo(()=>{const clone=scene.clone(true);clone.updateMatrixWorld(true);const b=new THREE.Box3().setFromObject(clone),v=b.getSize(new THREE.Vector3()),center=b.getCenter(new THREE.Vector3());if([v.x,v.y,v.z].some(n=>!Number.isFinite(n)||n<.0001))throw Error('모델 크기를 계산할 수 없습니다');clone.position.sub(new THREE.Vector3(center.x,b.min.y,center.z));clone.traverse(o=>{if(o instanceof THREE.Mesh){o.castShadow=true;o.receiveShadow=true;}});return {clone,v}},[scene]);return <group scale={[size[0]/v.x,size[1]/v.y,size[2]/v.z]}><primitive object={clone} dispose={null}/></group>}
function Model({i}:{i:Item}){const path=i.mode==='glb'?i.model:i.mode==='basic'?(i.kind==='소파'?'/assets/models/minoom-sofa.glb':i.kind==='침대'?'/assets/models/minoom-bed.glb':undefined):undefined;const [url,setUrl]=useState('');useEffect(()=>{let active=true;setUrl('');if(path)assetUrl(path).then(url=>{if(active)setUrl(url)}).catch(()=>{if(active)setUrl('failed')});return()=>{active=false}},[path]);return path?<ModelBoundary key={path}><Suspense fallback={<Html center>모델 로딩…</Html>}>{url==='failed'?<Html>모델 접근 실패</Html>:url?<Glb url={url} size={i.size}/>:null}</Suspense></ModelBoundary>:<Furniture item={i}/>}
export function interactionPrompt(){return getInteractionPrompt(player,useHome.getState().data,connection.peer?.seat);}
export function interactionLabel(){return interactionPrompt().label;}
export function interact(){
 const {data,update,set}=useHome.getState();
 if(player.action==='sit'||player.action==='lie'){
  const spot=standingSpot(player,player.seat,data);
  if(!spot){set({error:'일어설 공간이 없습니다. 주변 가구를 옮겨주세요.'});return}
  Object.assign(player,spot,{action:'idle',seat:''});return;
 }
 const target=nearbyInteraction(player,data,connection.peer?.seat);
 if(target?.kind==='door'){
  const {door}=target;update({...data,doors:{...data.doors,[door.id]:!data.doors[door.id]}});return;
 }
 if(target?.kind==='furniture'){
  const {placement:p,item:i,point,side}=target;
  if(i.kind==='조명'){update({...data,lights:!data.lights});return}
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
  focused.current=false;camera.clearViewOffset();camera.far=70;camera.position.set(10,13,14);camera.lookAt(0,0,0);
  if(controls.current){const c=controls.current,damping=c.enableDamping;c.enableDamping=false;c.update();c.target.set(0,0,0);c.maxDistance=22;camera.position.set(10,13,14);c.update();c.enableDamping=damping;}
  camera.updateProjectionMatrix();
 };
 useEffect(()=>{home();return()=>{if(camera instanceof THREE.PerspectiveCamera){camera.clearViewOffset();camera.far=70;camera.updateProjectionMatrix();}};},[camera,mode]);
 useEffect(()=>{
  const focus=()=>{
   const state=useHome.getState();if(state.mode!=='editor'||state.panel||!(camera instanceof THREE.PerspectiveCamera)||!controls.current)return;
   const p=latest.current||state.data.placements.find(p=>p.id===state.selected),item=state.data.items.find(i=>i.id===p?.itemId);if(!p||!item)return;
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
 return <InteriorEditorCamera controlsRef={controls}/>;
}
export function CameraModeManager({speed,sensitivity,draft}:{speed:number;sensitivity:number;draft?:Placement|null}){const mode=useHome(s=>s.mode);return mode==='life'?<FirstPersonCamera speed={speed} sensitivity={sensitivity}/>:<EditorSetup draft={draft}/>}
export default function Scene({speed,sensitivity,draft,onDraftChange,suspended=false}:{speed:number;sensitivity:number;draft?:Placement|null;onDraftChange:(p:Placement)=>void;suspended?:boolean}){const {data,mode,selected,set}=useHome();const shadowSize=typeof matchMedia==='function'&&matchMedia('(pointer:coarse)').matches?1024:2048;return <><Canvas frameloop={suspended?'never':'always'} shadows dpr={[1,1.5]} camera={{fov:65,near:.05,far:70}} gl={{antialias:true}}><color attach="background" args={['#dce5e4']}/><ambientLight intensity={.32}/><hemisphereLight args={['#f3f3e8','#adab96',.9]}/><directionalLight position={[-9,4,4]} intensity={2.4} color="#fff0d8" shadow-bias={-.0003} shadow-normalBias={.025} castShadow shadow-mapSize={[shadowSize,shadowSize]} shadow-camera-left={-9} shadow-camera-right={9} shadow-camera-top={9} shadow-camera-bottom={-9}/>{data.lights&&<pointLight position={[-2,2.5,2]} intensity={6} color="#ffe2af" distance={12}/>}{!suspended&&<CameraModeManager speed={speed} sensitivity={sensitivity} draft={draft}/>}{mode==='editor'&&!suspended&&<PlacementDragController draft={draft} onChange={onDraftChange}/>}{mode==='editor'&&!suspended&&(draft||data.placements.find(p=>p.id===selected))&&(()=>{const p=draft||data.placements.find(p=>p.id===selected)!,item=data.items.find(i=>i.id===p.itemId);return item?<SelectionAnchor3D placement={p} item={item}/>:null;})()}<Box p={[0,-.12,0]} s={[12,.2,10]} c="#c1a57f"/><FloorSurfaces/>{walls.map((w,n)=><Box key={'skirting'+n} p={[w.x,.055,w.z]} s={[w.w+.025,.11,w.d+.025]} c="#deddd7" r={.004}/>)}{walls.filter((_,i)=>mode!=='life'||i!==2).map((w,i)=><Box key={i} p={[w.x,mode!=='life'?.3:1.35,w.z]} s={[w.w,mode!=='life'?.6:2.7,w.d]} c="#eeece4"/>)}{mode==='life'&&<WindowFacade/>}{mode==='life'&&<Box p={[0,2.78,0]} s={[12,.12,10]} c="#f2f0e8"/>}{doors.map(d=><group key={d.id} position={[d.x-(d.axis==='x'?.95:0),0,d.z-(d.axis==='z'?.65:0)]} rotation={[0,(d.axis==='z'?Math.PI/2:0)+(data.doors[d.id]?Math.PI/2:0),0]} ><Box p={[.48,1.05,0]} s={[.96,2.1,.06]} c="#dfd7c7"/><Box p={[.84,1,.06]} s={[.08,.035,.06]} c="#8c806c"/></group>)}{draft&&data.items.find(i=>i.id===draft.itemId)&&<group userData={{placementId:draft.id}} position={[draft.x,0,draft.z]} rotation={[0,draft.rotation,0]} scale={draft.scale}><Model i={data.items.find(i=>i.id===draft.itemId)!}/><PlacementFootprint item={data.items.find(i=>i.id===draft.itemId)!} valid={validPlacement(draft,data.items.find(i=>i.id===draft.itemId)!,data)}/></group>}{data.placements.filter(p=>p.id!==draft?.id).map(p=>{const i=data.items.find(i=>i.id===p.itemId);return i?<group key={p.id} userData={{placementId:p.id}} position={[p.x,0,p.z]} rotation={[0,p.rotation,0]} scale={p.scale}><Model i={i}/></group>:null})}<Kitchen lit={data.lights}/><RoomLights lit={data.lights} overview={mode!=='life'}/><Box p={[5.3,.45,4.5]} s={[1,.9,.6]} c="#e7e3d9"/><Box p={[5.2,.32,2]} s={[.6,.64,.7]} c="#f5f4ee"/><Box p={[4.8,.015,3.2]} s={[2,.03,1.5]} c="#b5beb6"/><Box p={[-.2,1.16,2.2]} s={[.07,.85,1.45]} c="#252c2c"/><Box p={[-.16,.67,2.2]} s={[.08,.18,.2]} c="#313632"/><Box p={[5.9,1.4,4.4]} s={[.03,.8,.8]} c="#bac8c4"/><Box p={[4.1,1.4,3.5]} s={[.03,2.2,1.5]} c="#c4d7d3"/><Box p={[5.3,1.3,4.92]} s={[1,2.4,.09]} c="#d3c6b1"/><Box p={[2.7,.55,4.65]} s={[.6,1.1,.4]} c="#d5c7ad"/>{[-.17,.17].map(n=><Box key={n} p={[3+n,.04,4.1]} s={[.13,.07,.28]} c="#8e9a81"/>)}{mode==='life'&&<><Box p={[3,2.25,0]} s={[2.1,.22,.24]} c="#dfd8ca"/><Box p={[-1.5,2.25,0]} s={[2.1,.22,.24]} c="#dfd8ca"/></>}<Box p={[-3,.002,1.6]} s={[3.7,.015,2.7]} c="#eee7d8" surface="linen"/>{mode!=='life'&&[[-3,-2.4,'침실'],[3,-2.4,'작업실'],[-3,3,'거실'],[1.7,2,'주방'],[4.8,3,'욕실']].map(([x,z,label])=><Html key={label} position={[Number(x),.05,Number(z)]} center><span className="room-label">{label}</span></Html>)}</Canvas><Loader containerStyles={{background:'#eeece4'}} dataStyles={{color:'#566c50'}} dataInterpolation={p=>`불러오는 중 ${p.toFixed(0)}%`}/></>}
