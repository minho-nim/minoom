import {hardwareFinish} from './surfaceDetail';
import * as THREE from 'three';
import {Box} from './Primitives';
import {SurfaceMaterial} from './Materials';
import {doors} from './domain';
import {doorWidth,doorLeaves,DOOR_HEAD,WALL_TOP,DOOR_THICKNESS} from './doorLayout';
import type {Item} from './domain';

export function DoorAssemblies({states,cutaway}:{states:Record<string,boolean>;cutaway:boolean}){return <>{doors.map(d=>{
 const width=doorWidth(d),base=d.axis==='x'?0:-Math.PI/2;
 return <group key={d.id}>
  {!cutaway&&<group position={[d.x,0,d.z]} rotation={[0,base,0]}>
   <Box p={[0,(DOOR_HEAD+WALL_TOP)/2,0]} s={[width,WALL_TOP-DOOR_HEAD,.14]} c="#eeece4" r={.002} userData={{finish:'door-header',doorId:d.id}}/>
   {[-1,1].map(face=><group key={face} position={[0,0,face*.087]}>
    <Box p={[0,DOOR_HEAD+.03,0]} s={[width+.12,.06,.035]} c="#ded7ca" r={.004}/>
    {[-1,1].map(side=><Box key={side} p={[side*(width/2+.03),DOOR_HEAD/2,0]} s={[.06,DOOR_HEAD,.035]} c="#ded7ca" r={.004}/>)}
   </group>)}
  </group>}
  {doorLeaves(d,Boolean(states[d.id])).map((leaf,i)=><group key={i} position={[leaf.x,0,leaf.z]} rotation={[0,leaf.rotation,0]} userData={{finish:'door-leaf',doorId:d.id}}>
   <Box p={[0,(cutaway?.6:DOOR_HEAD)/2,0]} s={[leaf.length,(cutaway?.6:DOOR_HEAD)-.02,DOOR_THICKNESS]} c="#ded6c7" r={.006}/>
   {!cutaway&&[-1,1].map(face=><group key={face}>
    <Box p={[0,1.08,face*.03]} s={[leaf.length-.14,1.78,.008]} c="#e8e1d5" r={.003}/>
    <Box p={[leaf.side*(leaf.length/2-.12),1.01,face*.045]} s={[.035,.11,.025]} c="#918877" {...hardwareFinish} r={.005}/>
    <Box p={[leaf.side*(leaf.length/2-.16),1.025,face*.066]} s={[.12,.024,.025]} c="#918877" {...hardwareFinish} r={.006}/>
   </group>)}
  </group>)}
 </group>;
})}</>}

export function EntryFinish({cutaway}:{cutaway:boolean}){return <group userData={{finish:'entry'}}>
 {!cutaway&&<>
 <Box p={[2.85,1.15,4.91]} s={[1,2.3,.09]} c="#c3b6a0" r={.006}/>
 <Box p={[2.85,1.15,4.855]} s={[.86,2.14,.025]} c="#bfb19a" r={.004}/>
 <Box p={[3.17,1.08,4.82]} s={[.055,.24,.035]} c="#766f62" r={.006}/>
 </>}
 <Box p={[2.85,.012,4.35]} s={[.85,.025,.55]} c="#b8b6aa" surface="linen" r={.006}/>
 <Box p={[.6,.55,4.65]} s={[.6,1.1,.4]} c="#c8b392" surface="veneer" r={.008}/>
 <Box p={[.6,.57,4.438]} s={[.55,1,.018]} c="#e0d7c5" r={.004}/>
 <Box p={[.81,.84,4.42]} s={[.035,.16,.025]} c="#8a816f" r={.004}/>
 {[-.17,.17].map(n=><Box key={n} p={[2.85+n,.04,3.99]} s={[.13,.07,.28]} c="#8e9a81"/>)}
 </group>}

export function TVStand({item}:{item:Item}){if(item.id!=='i2'||item.kind!=='수납장'||item.mode!=='basic')return null;const fit=Math.min(1,item.size[0]/.44,item.size[2]/1.7);return <group position={[0,item.size[1],0]} scale={fit} userData={{finish:'tv-stand'}}>
 <Box p={[.15,.66,0]} s={[.07,.85,1.45]} c="#252c2c"/>
 <Box p={[.15,.125,0]} s={[.07,.25,.16]} c="#313632" r={.006}/>
 <Box p={[.06,.015,0]} s={[.3,.03,.55]} c="#313632" r={.008}/>
 </group>}

const basin=[new THREE.Vector2(.01,0),new THREE.Vector2(.18,.025),new THREE.Vector2(.235,.09),new THREE.Vector2(.235,.11),new THREE.Vector2(.21,.11),new THREE.Vector2(.17,.047),new THREE.Vector2(.01,.025)];
export function BathroomFinish({cutaway}:{cutaway:boolean}){const tileHeight=cutaway?.6:2.4;return <group userData={{finish:'bathroom'}}>
 <mesh position={[5.915,tileHeight/2,3.095]} rotation={[0,-Math.PI/2,0]} receiveShadow><planeGeometry args={[3.65,tileHeight]}/><SurfaceMaterial kind="tile" repeat={[3.65,tileHeight]}/></mesh>
 <mesh position={[4.75,tileHeight/2,4.915]} rotation={[0,Math.PI,0]} receiveShadow><planeGeometry args={[2.34,tileHeight]}/><SurfaceMaterial kind="tile" repeat={[2.34,tileHeight]}/></mesh>
 <mesh position={[4.75,tileHeight/2,1.275]} receiveShadow><planeGeometry args={[2.34,tileHeight]}/><SurfaceMaterial kind="tile" repeat={[2.34,tileHeight]}/></mesh>
 <Box p={[5.3,.43,4.5]} s={[1,.86,.6]} c="#d5d2c7" r={.008}/>
 <Box p={[5.3,.885,4.5]} s={[1.02,.05,.62]} c="#efeee8" r={.008}/>
 <mesh position={[5.3,.91,4.46]} castShadow receiveShadow><latheGeometry args={[basin,32]}/><meshStandardMaterial color="#f7f6ef" roughness={.25}/></mesh>
 <mesh position={[5.3,.938,4.46]} rotation={[-Math.PI/2,0,0]}><circleGeometry args={[.022,16]}/><meshStandardMaterial color="#858e89" metalness={.65} roughness={.3}/></mesh>
 <Box p={[5.3,1.02,4.69]} s={[.035,.22,.035]} c="#a1aaa5" {...hardwareFinish} r={.008}/><Box p={[5.3,1.115,4.62]} s={[.035,.035,.17]} c="#a1aaa5" {...hardwareFinish} r={.008}/>
 <Box p={[5.3,.5,4.19]} s={[.85,.025,.025]} c="#a59d8b" r={.004}/>
 {!cutaway&&<><Box p={[5.3,1.57,4.87]} s={[.84,.76,.045]} c="#e5ded0" r={.008}/>
 {/* shortcut: a metal surface suggests the mirror; real reflections need a separate mobile rendering budget. */}
 <mesh position={[5.3,1.57,4.843]}><planeGeometry args={[.75,.67]}/><meshStandardMaterial color="#cedbd7" metalness={.2} roughness={.16} side={THREE.DoubleSide}/></mesh>
 </>}
 <group position={[5.2,0,2]} userData={{finish:'toilet'}}>
  <Box p={[0,.55,-.22]} s={[.53,.7,.22]} c="#eeeee9" r={.025}/><Box p={[0,.91,-.22]} s={[.56,.035,.25]} c="#f5f4ee" r={.012}/>
  <mesh position={[0,.18,.05]} scale={[.18,.18,.23]} castShadow><cylinderGeometry args={[1,.7,1.8,24]}/><meshStandardMaterial color="#eeeee8" roughness={.3}/></mesh>
  <mesh position={[0,.43,.05]} scale={[.26,.23,.32]} castShadow receiveShadow><sphereGeometry args={[1,24,12,0,Math.PI*2,Math.PI/2,Math.PI/2]}/><meshStandardMaterial color="#f5f4ef" side={THREE.DoubleSide} roughness={.22}/></mesh>
  <mesh position={[0,.441,.05]} rotation={[-Math.PI/2,0,0]} scale={[.82,1,1]} castShadow><torusGeometry args={[.275,.025,8,32]}/><meshStandardMaterial color="#f6f5ef" roughness={.28}/></mesh>
  <Box p={[0,.933,-.22]} s={[.085,.012,.045]} c="#a5ada7" {...hardwareFinish} r={.004}/>
 </group>
 {!cutaway&&<><mesh position={[4.1,1.3,3.5]}><boxGeometry args={[.016,2.2,1.5]}/><meshStandardMaterial color="#ccdedb" transparent opacity={.16} roughness={.12} depthWrite={false}/></mesh>
 {[2.75,4.25].map(z=><Box key={z} p={[4.1,1.3,z]} s={[.03,2.2,.03]} c="#b6b9ae" {...hardwareFinish} r={.003}/>)}
 <Box p={[4.1,2.4,3.5]} s={[.03,.03,1.53]} c="#b6b9ae" {...hardwareFinish} r={.003}/>
 <Box p={[5.85,1.65,3.4]} s={[.035,.85,.035]} c="#adb6b0" {...hardwareFinish} r={.008}/><Box p={[5.68,2.06,3.4]} s={[.36,.03,.035]} c="#adb6b0" {...hardwareFinish} r={.008}/>
 <mesh position={[5.52,2.03,3.4]}><cylinderGeometry args={[.105,.105,.025,24]}/><meshStandardMaterial color="#adb6b0" metalness={.5} roughness={.3}/></mesh>
 <Box p={[5.84,1.14,3.4]} s={[.05,.11,.22]} c="#adb6b0" {...hardwareFinish} r={.009}/>
 </>}
 {/* Keep a low rail visible in cutaway so the placement boundary remains readable. */}
 <Box p={[4.1,.018,3.5]} s={[.03,.03,1.53]} c="#b6b9ae" {...hardwareFinish} r={.003}/>
 <Box p={[4.9,.013,4]} s={[.85,.025,.5]} c="#b5beb6" surface="linen" r={.006}/>
 </group>}
