import {useLayoutEffect,useMemo,useRef} from 'react';
import * as THREE from 'three';
import type {daylightAt} from './homeTime';
type Daylight=ReturnType<typeof daylightAt>;
type Block={x:number;y:number;z:number;w:number;h:number;d:number};
export const apartmentBlocks:Block[]=Array.from({length:18},(_,i)=>{const h=8+(i*7%8);return {x:-46-(i%3)*6,y:-2.5+h/2,z:-62+i*7.3,w:3.4,h,d:4.5};});
const apartmentWindows=apartmentBlocks.flatMap((b,i)=>Array.from({length:Math.floor(b.h/1.4)-1},(_,floor)=>[-1.35,0,1.35].flatMap((z,col)=>(floor*13+col*7+i)%5===0?[]:[{x:b.x+b.w/2+.015,y:-1.2+floor*1.4,z:b.z+z,w:.025,h:.65,d:.65}])).flat());
const towersA=apartmentBlocks.filter((_,i)=>i%2===0),towersB=apartmentBlocks.filter((_,i)=>i%2===1);
function Blocks({blocks,color,name}:{blocks:Block[];color:string;name:string}){const ref=useRef<THREE.InstancedMesh>(null);useLayoutEffect(()=>{const matrix=new THREE.Matrix4();blocks.forEach((b,i)=>{matrix.makeScale(b.w,b.h,b.d);matrix.setPosition(b.x,b.y,b.z);ref.current!.setMatrixAt(i,matrix)});ref.current!.instanceMatrix.needsUpdate=true;ref.current!.computeBoundingSphere()},[blocks]);return <instancedMesh ref={ref} args={[undefined,undefined,blocks.length]} name={name} raycast={()=>{}}><boxGeometry/><meshBasicMaterial color={color}/></instancedMesh>}
const bank=[{x:-10,y:-2.55,z:0,w:5,h:.2,d:180}],path=[{x:-9.5,y:-2.42,z:0,w:1.2,h:.03,d:180}],river=[{x:-26.5,y:-2.64,z:0,w:28,h:.05,d:200}],farBank=[{x:-42,y:-2.5,z:0,w:3,h:.2,d:180}];
const bridge=[{x:-26,y:-1.0,z:29,w:31,h:.3,d:1.4},...[-16,-26,-36].map(x=>({x,y:-1.8,z:29,w:.45,h:1.5,d:.65}))];
const ripples=Array.from({length:26},(_,i)=>({x:-15-(i*7%23),y:-2.60,z:-55+i*4.1,w:.05,h:.005,d:1.5+(i%4)}));
/** Original stylized Han River vista. Distant instancing, no added light/shadows/textures or water animation. */
export function RiverView({day}:{day:Daylight}){
 const sky=useMemo(()=>({top:{value:new THREE.Color()},bottom:{value:new THREE.Color()}}),[]);sky.top.value.set(day.zenith);sky.bottom.value.set(day.horizon);
 return <group name="han-river-view"><mesh position={[-89,25,0]} rotation={[0,Math.PI/2,0]} raycast={()=>{}}><planeGeometry args={[230,90]}/><shaderMaterial uniforms={sky} vertexShader="varying vec2 vUv; void main(){vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}" fragmentShader={`varying vec2 vUv; uniform vec3 top; uniform vec3 bottom; void main(){gl_FragColor=vec4(mix(bottom,top,smoothstep(0.2,0.95,vUv.y)),1.0);
 #include <tonemapping_fragment>
 #include <colorspace_fragment> }`}/></mesh>
 <Blocks blocks={bank} color={day.night>.6?'#263e3a':'#8eaa83'} name="river-park"/><Blocks blocks={path} color={day.night>.6?'#45505a':'#c8c8b7'} name="riverside-path"/><Blocks blocks={river} color={day.water} name="han-river"/><Blocks blocks={farBank} color={day.night>.6?'#263e3a':'#96aa8b'} name="far-bank"/>
 <Blocks blocks={towersA} color={day.night>.6?'#3b4758':'#b6c0c0'} name="apartments-a"/><Blocks blocks={towersB} color={day.night>.6?'#343f50':'#c8ccca'} name="apartments-b"/>
 <Blocks blocks={apartmentWindows} color={day.night>.15?'#d9bd8a':'#82999f'} name="apartment-windows"/><Blocks blocks={bridge} color={day.night>.6?'#4b5362':'#a7b0ad'} name="river-bridge"/><Blocks blocks={ripples} color={day.night>.6?'#536878':'#c0d1d2'} name="river-reflections"/>
 </group>;
}
