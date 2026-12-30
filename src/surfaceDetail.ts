import {NoColorSpace,RepeatWrapping,type Texture,type MeshStandardMaterial} from 'three';
export const hardwareFinish={roughness:.30,metalness:.35};
export type ClothMaps={normal:Texture;roughness:Texture};
/** GLB UVs need flipY=false; views share approved image sources, never mutate them. */
export function clothTextureViews(normalSource:Texture,roughnessSource:Texture){
 const maps=[normalSource,roughnessSource].map(source=>{const texture=source.clone();texture.flipY=false;texture.colorSpace=NoColorSpace;texture.wrapS=texture.wrapT=RepeatWrapping;texture.repeat.set(2,2);texture.anisotropy=4;texture.needsUpdate=true;return texture;});
 return {normal:maps[0],roughness:maps[1],dispose:()=>maps.forEach(t=>t.dispose())};
}
export const clothProgramKey=()=> 'minoom-woven-cloth-v2';
// shortcut: reuse the weave in the approved roughness image for tiny albedo detail;
// replace with an aligned authored fabric albedo when dedicated UV materials are made.
export function clothShader(shader:Parameters<MeshStandardMaterial['onBeforeCompile']>[0]){shader.fragmentShader=shader.fragmentShader.replace('#include <roughnessmap_fragment>',`float roughnessFactor = roughness;
 #ifdef USE_ROUGHNESSMAP
  float fabricWeave = texture2D(roughnessMap, vRoughnessMapUv).g;
  roughnessFactor = 0.80 + 0.16 * fabricWeave;
  diffuseColor.rgb *= 1.0 + clamp((fabricWeave - 0.70) * 0.40, -0.075, 0.075);
 #endif`);}

export const presetClothProgramKey=()=> 'minoom-preset-cloth-v1';
export function presetClothShader(shader:Parameters<MeshStandardMaterial['onBeforeCompile']>[0]){clothShader(shader);shader.fragmentShader=shader.fragmentShader.replace('0.80 + 0.16 * fabricWeave','roughness * (0.90 + 0.10 * fabricWeave)');}
