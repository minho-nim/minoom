import {useEffect,useLayoutEffect,useRef,useState} from 'react';
import {useThree} from '@react-three/fiber';
import {create} from 'zustand';
import {QUALITY_KEY,renderProfile,validQuality,type RenderQuality} from './renderQuality';
import './renderQuality.css';
function load():RenderQuality{try{const value=localStorage.getItem(QUALITY_KEY);return validQuality(value)?value:'auto';}catch{return 'auto';}}
export const useRenderQuality=create<{value:RenderQuality;save:(value:RenderQuality)=>boolean}>(set=>({value:load(),save:value=>{if(!validQuality(value))return false;try{localStorage.setItem(QUALITY_KEY,value);set({value});return true;}catch{return false;}}}));
export function useRenderProfile(){const value=useRenderQuality(s=>s.value),[coarse,setCoarse]=useState(()=>typeof matchMedia==='function'&&matchMedia('(pointer:coarse)').matches);useEffect(()=>{if(typeof matchMedia!=='function')return;const media=matchMedia('(pointer:coarse)'),update=()=>setCoarse(media.matches);media.addEventListener('change',update);return()=>media.removeEventListener('change',update);},[]);return renderProfile(value,coarse);}
export function RenderQualitySettings(){const {value,save}=useRenderQuality(),profile=useRenderProfile(),[error,setError]=useState('');return <section className="render-quality"><h3>화질과 움직임</h3><label>렌더링 품질<select aria-label="렌더링 품질" value={value} onChange={e=>{if(save(e.target.value as RenderQuality))setError('');else setError('화질 설정을 저장하지 못했어요. 브라우저 저장 공간을 확인하고 다시 시도해주세요.');}}><option value="auto">자동 · 터치 기기는 가볍게</option><option value="light">가볍게</option><option value="standard">선명하게</option></select></label><p>현재 {profile.effective==='light'?'가볍게':'선명하게'} 적용 중</p><p>가볍게는 렌더 해상도를 낮추고 그림자를 끕니다. 선명하게는 그림자와 더 높은 렌더 해상도를 사용합니다.</p>{error&&<p role="alert">{error}</p>}</section>;}
/** Stable geometry has no animated characters in this version. */
export function ShadowUpdates({enabled,size,revision}:{enabled:boolean;size:number;revision:unknown}){
 const {gl,scene,invalidate}=useThree();const previous=useRef<{enabled:boolean;size:number}|null>(null);
 useLayoutEffect(()=>{
  const changed=!previous.current||previous.current.enabled!==enabled||previous.current.size!==size;gl.shadowMap.autoUpdate=false;
  if(changed){scene.traverse(o=>{const light=o as typeof o&{isDirectionalLight?:boolean;shadow?:{map?:{dispose:()=>void}|null;mapPass?:{dispose:()=>void}|null;mapSize:{set:(w:number,h:number)=>void};needsUpdate:boolean}};if(light.isDirectionalLight&&light.shadow){light.shadow.map?.dispose();light.shadow.map=null;light.shadow.mapPass?.dispose();light.shadow.mapPass=null;light.shadow.mapSize.set(size,size);light.shadow.needsUpdate=true;}const mesh=o as typeof o&{isMesh?:boolean;material?:{needsUpdate:boolean}|{needsUpdate:boolean}[]};if(mesh.isMesh&&mesh.material)for(const material of Array.isArray(mesh.material)?mesh.material:[mesh.material])material.needsUpdate=true;});previous.current={enabled,size};}
  gl.shadowMap.needsUpdate=true;invalidate();
 },[enabled,size,revision,gl,scene,invalidate]);
 useEffect(()=>()=>{gl.shadowMap.autoUpdate=true;},[gl]);
 return null;
}
// shortcut: future animated characters/objects must mark the shadow map dirty while they move.
