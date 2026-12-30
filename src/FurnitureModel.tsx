import {fitModel} from './modelFit';
import {furnitureInstance,homePalette} from './surfaceFinish';
import {useClothDetail} from './Materials';
import type {ClothMaps} from './surfaceDetail';
import {Component,Suspense,useEffect,useLayoutEffect,useMemo,useRef,useState,type ReactNode} from 'react';
import {useThree} from '@react-three/fiber';
import {Html} from '@react-three/drei';
import {GLTFLoader,type GLTF} from 'three/addons/loaders/GLTFLoader.js';
import {DRACOLoader} from 'three/addons/loaders/DRACOLoader.js';
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js';
import * as THREE from 'three';
import {Box} from './Primitives';
import {assetHandle} from './backend';
import type {Item} from './domain';
const modelLoader=new GLTFLoader().setDRACOLoader(new DRACOLoader().setDecoderPath('https://www.gstatic.com/draco/versioned/decoders/1.5.5/')).setMeshoptDecoder(MeshoptDecoder);
const modelCache=new Map<string,Promise<GLTF>>();
function loadGlb(key:string,url:string,retry:boolean){if(retry)modelCache.delete(key);let promise=modelCache.get(key);if(!promise){promise=modelLoader.loadAsync(url);modelCache.set(key,promise);const pending=promise;promise.catch(()=>{if(modelCache.get(key)===pending)modelCache.delete(key);});}return promise;}
export type ModelStatus='loading'|'ready'|'error';
function BasicFurniture({item:i}:{item:Item}){const [w,h,d]=i.size;const wood=homePalette.wood,cream=homePalette.cream;return <group>{i.kind==='소파'?<><Box p={[0,.25,0]} s={[w,.32,d]} c={cream} surface="fabric"/><Box p={[0,.62,-d/2+.12]} s={[w,.5,.2]} c={cream} surface="fabric"/>{[-1,1].map(n=><Box key={n} p={[n*(w/2-.1),.5,0]} s={[.2,.45,d]} c={cream} surface="fabric"/>)}{[-.25,.25].map(n=><Box key={n} p={[n*w,.46,.06]} s={[w*.42,.16,d*.7]} c="#ebe5da" surface="fabric"/>)}</>:i.kind==='침대'?<><Box p={[0,.21,0]} s={[w,.28,d]} c={wood} surface="veneer"/><Box p={[0,.49,0]} s={[w,.3,d]} c="#f6f2e7" surface="fabric"/><Box p={[0,.67,.35]} s={[w+.02,.12,d*.6]} c="#acb7a3" surface="fabric"/><Box p={[0,.63,-d*.32]} s={[w*.8,.2,.42]} c="#fffaf0" surface="fabric"/><Box p={[0,.6,-d/2]} s={[w,1.05,.1]} c={wood} surface="veneer"/></>:i.kind==='테이블'||i.kind==='책상'?<><Box p={[0,h-.05,0]} s={[w,.1,d]} c={wood} surface="veneer"/>{[-1,1].flatMap(x=>[-1,1].map(z=><Box key={`${x}${z}`} p={[x*(w/2-.08),h/2,z*(d/2-.08)]} s={[.06,h-.1,.06]} c={wood} surface="veneer"/>))}{i.kind==='책상'&&<><Box p={[0,h+.3,-.15]} s={[.65,.4,.04]} c="#323a39"/><Box p={[0,h+.1,-.15]} s={[.05,.2,.05]} c="#343d3a"/></>}</>:i.kind==='의자'?<><Box p={[0,.43,0]} s={[w,.1,d]} c={wood} surface="veneer"/><Box p={[0,.7,-d/2+.04]} s={[w,.4,.07]} c={wood} surface="veneer"/>{[-1,1].flatMap(x=>[-1,1].map(z=><Box key={`${x}${z}`} p={[x*w*.37,.2,z*d*.37]} s={[.045,.4,.045]} c={wood} surface="veneer"/>))}</>:i.kind==='조명'?<><mesh position={[0,.04,0]}><cylinderGeometry args={[.2,.22,.08,24]}/><meshStandardMaterial color="#8b8e83" roughness={.32} metalness={.65}/></mesh><Box p={[0,h/2,0]} s={[.035,h,.035]} c="#8b8e83" roughness={.32} metalness={.65}/><mesh position={[0,h-.16,0]}><cylinderGeometry args={[w*.35,w*.6,.35,32]}/><meshStandardMaterial color="#f5e6c6"/></mesh></>:i.kind==='장식품'?<><mesh position={[0,.16,0]} castShadow><cylinderGeometry args={[w*.4,w*.28,.32,20]}/><meshStandardMaterial color="#c3aa8a"/></mesh>{[0,1,2,3,4].map(n=><mesh key={n} position={[Math.sin(n*2)*.15,.45+n*.07,Math.cos(n*2)*.12]} rotation={[0,n,.4]} castShadow><sphereGeometry args={[.15,12,12]}/><meshStandardMaterial color="#667f58"/></mesh>)}</>:<><Box p={[0,h/2,0]} s={[w,h,d]} c={wood} surface="veneer"/>{[.33,.66].map(n=><Box key={n} p={[0,h*n,d/2+.005]} s={[w*.95,.015,.015]} c="#a08e71"/>)}</>}</group>}
class ModelBoundary extends Component<{children:ReactNode;labels:boolean;onStatus?:(s:ModelStatus)=>void},{failed:boolean}>{state={failed:false};static getDerivedStateFromError(){return {failed:true};}componentDidCatch(){this.props.onStatus?.('error');}render(){return this.state.failed?(this.props.labels?<Html center><span className="model-error">모델을 불러오지 못했어요.</span></Html>:null):this.props.children;}}
/** Normalize a standalone clone, so parent placement rotations never distort its bounds. */
function Fitted({item,children,onStatus,sourceKey}:{item:Item;children:ReactNode;sourceKey:object|string;onStatus?:(s:ModelStatus)=>void}){
 const outer=useRef<THREE.Group>(null),center=useRef<THREE.Group>(null),raw=useRef<THREE.Group>(null),invalidate=useThree(s=>s.invalidate),gl=useThree(s=>s.gl);
 useLayoutEffect(()=>{if(!raw.current||!outer.current||!center.current)return;const fit=fitModel(raw.current,item.size);center.current.position.fromArray(fit.offset);outer.current.scale.fromArray(fit.scale);outer.current.updateMatrixWorld(true);gl.shadowMap.needsUpdate=true;invalidate();onStatus?.('ready');},[item.size[0],item.size[1],item.size[2],item.modelYaw,sourceKey,invalidate,onStatus,gl]);
 return <group ref={outer} userData={{furnitureModel:item.id,modelYaw:item.modelYaw||0}}><group ref={center}><group ref={raw} rotation={[0,item.modelYaw||0,0]}>{children}</group></group></group>;
}
type GlbProps={scene:THREE.Object3D;item:Item;onStatus?:(s:ModelStatus)=>void};
function GlbView({scene,item,onStatus,cloth}:{cloth?:ClothMaps}&GlbProps){const instance=useMemo(()=>furnitureInstance(scene,item,cloth),[scene,item.kind,item.mode,cloth]);useEffect(()=>()=>instance.dispose(),[instance]);return <Fitted item={item} onStatus={onStatus} sourceKey={instance.scene}><primitive object={instance.scene} dispose={null}/></Fitted>;}
function WovenGlb(props:GlbProps){const cloth=useClothDetail();return <GlbView {...props} cloth={cloth}/>;}
class ClothBoundary extends Component<GlbProps,{failed:boolean}>{state={failed:false};static getDerivedStateFromError(){return {failed:true};}render(){return this.state.failed?<GlbView {...this.props}/>:<Suspense fallback={<GlbView {...this.props}/>}><WovenGlb {...this.props}/></Suspense>;}}
function Glb(props:GlbProps){return props.item.mode==='basic'&&(props.item.kind==='소파'||props.item.kind==='침대')?<ClothBoundary {...props}/>:<GlbView {...props}/>;}
export function FurnitureModel({i,retry=0,onStatus,labels=true}:{i:Item;retry?:number;onStatus?:(s:ModelStatus)=>void;labels?:boolean}){
 const path=i.mode==='glb'?i.model:i.mode==='basic'?(i.kind==='소파'?'/assets/models/minoom-sofa.glb':i.kind==='침대'?'/assets/models/minoom-bed.glb':undefined):undefined;
 const [resource,setResource]=useState({path:'',attempt:-1,scene:null as THREE.Object3D|null,failed:false});
 useEffect(()=>{let alive=true;if(path)onStatus?.('loading');setResource({path:path||'',attempt:retry,scene:null,failed:false});if(path)assetHandle(path).then(async handle=>{try{return await loadGlb(path,handle.url,retry>0);}finally{handle.release();}}).then(gltf=>{if(alive)setResource({path,attempt:retry,scene:gltf.scene,failed:false});}).catch(()=>{if(alive){setResource({path,attempt:retry,scene:null,failed:true});onStatus?.('error');}});return()=>{alive=false;};},[path,retry,onStatus]);
 if(i.mode==='photo'||(i.mode==='glb'&&!path))return null;
 const active=resource.path===(path||'')&&resource.attempt===retry;
 return <ModelBoundary key={`${path||i.kind}:${retry}`} labels={labels} onStatus={onStatus}><Suspense fallback={labels?<Html center><span>모델 불러오는 중…</span></Html>:null}>{path?active?(resource.failed?(labels?<Html center>모델 접근 실패</Html>:null):resource.scene?<Glb scene={resource.scene} item={i} onStatus={onStatus}/>:null):null:<Fitted item={i} onStatus={onStatus} sourceKey={i.kind}><BasicFurniture item={Math.abs(Math.sin(i.modelYaw||0))>.5?{...i,size:[i.size[2],i.size[1],i.size[0]]}:i}/></Fitted>}</Suspense></ModelBoundary>;
}
