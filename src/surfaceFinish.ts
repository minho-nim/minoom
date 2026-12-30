import {Mesh,MeshStandardMaterial,ShaderChunk,type Object3D,type Material} from 'three';
import type {Item} from './domain';
import {clothShader,clothProgramKey,type ClothMaps} from './surfaceDetail';

export const homeLighting={ambient:.28,sky:1.05,sun:2.15,sunColor:'#fff4e3',living:3.8,bedroom:1.6,studio:2.2,kitchen:.8};
export const homePalette={floor:'#d1bb96',wood:'#c4aa84',cream:'#e5dfd2',metal:'#8c918b'};
/** Preserve the approved photograph's grain while separating oak tint from plank contrast. */
export const oakProgramKey=()=> 'minoom-oak-grain-v2';
export function oakShader(shader:Parameters<MeshStandardMaterial['onBeforeCompile']>[0]){
 const grain=ShaderChunk.map_fragment.replace('diffuseColor *= sampledDiffuseColor;',`float grain = dot(sampledDiffuseColor.rgb, vec3(0.2126, 0.7152, 0.0722));
  diffuseColor.rgb *= 1.0 + clamp((grain - 0.17) * 1.05, -0.18, 0.18);
  diffuseColor.a *= sampledDiffuseColor.a;`);
 shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',grain).replace('#include <roughnessmap_fragment>',`float roughnessFactor = roughness;
 #ifdef USE_ROUGHNESSMAP
  roughnessFactor = 0.50 + 0.36 * texture2D(roughnessMap, vRoughnessMapUv).g;
 #endif`);
}

/** Only our authored basic sofa/bed receive this finish; uploaded GLBs keep their materials. */
export function furnitureInstance(source:Object3D,item:Pick<Item,'kind'|'mode'>,cloth?:ClothMaps){
 const scene=source.clone(true),owned=new Set<MeshStandardMaterial>(),copies=new Map<MeshStandardMaterial,MeshStandardMaterial>();
 const authored=item.mode==='basic'&&(item.kind==='소파'||item.kind==='침대');
 scene.traverse(o=>{if(!(o instanceof Mesh))return;o.castShadow=o.receiveShadow=true;if(!authored)return;
  const finish=(material:Material):Material=>{if(!(material instanceof MeshStandardMaterial))return material;let m=copies.get(material);if(m)return m;m=material.clone();copies.set(material,m);owned.add(m);
   if(/linen/i.test(m.name)){m.color.set('#f0ebdf');m.roughness=.94;m.metalness=0;}
   else if(/oak/i.test(m.name)){m.color.set('#bfa580');m.roughness=.66;m.metalness=0;}
   else if(/sage/i.test(m.name)){m.color.set('#a3ad94');m.roughness=.92;m.metalness=0;}
   else if(/duvet|cotton/i.test(m.name)){m.roughness=.92;m.metalness=0;}
   if(cloth&&/linen|duvet|cotton|sage/i.test(m.name)){m.normalMap=cloth.normal;m.roughnessMap=cloth.roughness;m.normalScale.set(.22,.22);m.onBeforeCompile=clothShader;m.customProgramCacheKey=clothProgramKey;}
   m.userData={...m.userData,minoomFinish:'authored-soft'};return m;};
  o.material=Array.isArray(o.material)?o.material.map(finish):finish(o.material);
 });
 return {scene,dispose:()=>owned.forEach(m=>m.dispose())};
}
