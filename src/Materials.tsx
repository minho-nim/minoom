import {publicAssetPath} from './assetPaths';
import {useMemo,useEffect,useLayoutEffect,useRef,Suspense,Component,type ReactNode} from 'react';
import {useLoader} from '@react-three/fiber';
import {TextureLoader,RepeatWrapping,SRGBColorSpace,Vector2,type MeshStandardMaterial} from 'three';
import {homePalette,oakShader,oakProgramKey,presetOakShader,presetOakProgramKey} from './surfaceFinish';
import {clothTextureViews} from './surfaceDetail';
const linenPaths=['/assets/materials/linen/color.jpg','/assets/materials/fabric/normal.jpg','/assets/materials/fabric/roughness.jpg'].map(path=>publicAssetPath(path));
export function useClothDetail(){const source=useLoader(TextureLoader,linenPaths),views=useMemo(()=>clothTextureViews(source[1],source[2]),[source]);useEffect(()=>()=>views.dispose(),[views]);return views;}
export type SurfaceKind='wood'|'veneer'|'fabric'|'tile'|'linen';
function Pbr({kind,repeat,color,roughness}:{roughness?:number;kind:SurfaceKind;repeat:[number,number];color:string}){
 const oak=kind==='wood'||kind==='veneer',source=useLoader(TextureLoader,['color','normal','roughness'].map(k=>publicAssetPath(`/assets/materials/${kind==='veneer'?'wood':kind==='linen'&&k!=='color'?'fabric':kind}/${k}.jpg`)));
 const [map,normalMap,roughnessMap]=useMemo(()=>source.map((t,i)=>{const clone=t.clone();clone.wrapS=clone.wrapT=RepeatWrapping;if(kind==='veneer'){clone.repeat.set(Math.min(repeat[0],2)*.12,Math.min(repeat[1],2)*.018);clone.offset.set(.12,.012);}else clone.repeat.set(...repeat);clone.anisotropy=4;if(i===0)clone.colorSpace=SRGBColorSpace;clone.needsUpdate=true;return clone}),[source,kind,repeat[0],repeat[1]]);
 useEffect(()=>()=>{map.dispose();normalMap.dispose();roughnessMap.dispose()},[map,normalMap,roughnessMap]);
 const material=useRef<MeshStandardMaterial>(null);useLayoutEffect(()=>{if(oak&&material.current)material.current.needsUpdate=true;},[oak,roughness===undefined]);
 const normal=kind==='wood'?.22:kind==='veneer'?.18:kind==='tile'?.22:.16;
 return <meshStandardMaterial ref={material} color={color} map={map} normalMap={normalMap} roughnessMap={roughnessMap} normalScale={new Vector2(normal,normal)} roughness={roughness??(kind==='tile'?.65:.92)} {...(oak?{onBeforeCompile:roughness===undefined?oakShader:presetOakShader,customProgramCacheKey:roughness===undefined?oakProgramKey:presetOakProgramKey,userData:{minoomFinish:'oak'}}:{})}/>;
}
class MaterialBoundary extends Component<{children:ReactNode;color:string},{failed:boolean}>{state={failed:false};static getDerivedStateFromError(){return {failed:true}}render(){return this.state.failed?<meshStandardMaterial color={this.props.color} roughness={.8}/>:this.props.children}}
export function SurfaceMaterial({kind,repeat=[1,1],color='#ffffff',roughness}:{roughness?:number;kind:SurfaceKind;repeat?:[number,number];color?:string}){return <MaterialBoundary color={color}><Suspense fallback={<meshStandardMaterial color={color} roughness={.8}/>}><Pbr kind={kind} repeat={repeat} color={color} roughness={roughness}/></Suspense></MaterialBoundary>}
export function FloorSurfaces(){return <><mesh rotation={[-Math.PI/2,0,0]} position={[0,-.014,0]} receiveShadow><planeGeometry args={[12,10]}/><SurfaceMaterial kind="wood" color={homePalette.floor} repeat={[12/3.6,10/3.6]}/></mesh><mesh rotation={[-Math.PI/2,0,0]} position={[4.75,.002,3.08]} receiveShadow><planeGeometry args={[2.4,3.74]}/><SurfaceMaterial kind="tile" repeat={[2.4,3.74]}/></mesh></>}
