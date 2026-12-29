import * as THREE from 'three';
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js';
import {publicAssetPath} from '../assetPaths';
import {roomParts, roomModels, roomLighting, type RoomPart} from './room';
import type {Adapter, Quality} from './metrics';

export async function createThree(canvas: HTMLCanvasElement, quality: Quality, dpr: number): Promise<Adapter> {
  const renderer=new THREE.WebGLRenderer({canvas,antialias:true});
  const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(65,1,.05,70);
  const textures: THREE.Texture[]=[],geometries: THREE.BufferGeometry[]=[],materials: THREE.Material[]=[];
  let disposed=false;
  const dispose=()=>{if(disposed)return;disposed=true;scene.traverse(o=>{if(o instanceof THREE.Light&&'shadow' in o)(o as THREE.DirectionalLight).shadow.dispose();if(o instanceof THREE.Mesh){geometries.push(o.geometry);for(const m of Array.isArray(o.material)?o.material:[o.material]){materials.push(m);for(const v of Object.values(m))if(v instanceof THREE.Texture)textures.push(v);}}});new Set(textures).forEach(t=>t.dispose());new Set(geometries).forEach(g=>g.dispose());new Set(materials).forEach(m=>m.dispose());renderer.dispose();};
  try {
    renderer.setPixelRatio(dpr);renderer.shadowMap.enabled=quality==='standard';renderer.shadowMap.type=THREE.PCFShadowMap;
    renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1;
    scene.background=new THREE.Color(roomLighting.background);
    scene.add(new THREE.HemisphereLight(roomLighting.sky,roomLighting.ground,.9),new THREE.AmbientLight('#ffffff',.32));
    const sun=new THREE.DirectionalLight(roomLighting.sun,2.4);sun.position.set(...roomLighting.sunPosition);sun.target.position.set(...roomLighting.sunTarget);scene.add(sun,sun.target);
    sun.castShadow=true;sun.shadow.mapSize.set(1024,1024);sun.shadow.bias=-.0003;sun.shadow.normalBias=.025;
    Object.assign(sun.shadow.camera,{left:-6,right:6,top:6,bottom:-6,near:.1,far:25});
    const loader=new THREE.TextureLoader();
    const surfaces=new Map<string,THREE.MeshStandardMaterial>();
    // Load each surface once; both adapters use identical sources and UV repeats.
    for(const part of roomParts){
      const key=`${part.color}-${part.surface||''}`;if(surfaces.has(key))continue;
      const material=new THREE.MeshStandardMaterial({color:part.color,roughness:.85,metalness:0});materials.push(material);surfaces.set(key,material);
      if(part.surface){
        const surface=part.surface;
        const maps=await Promise.all(['color','normal','roughness'].map(k=>loader.loadAsync(publicAssetPath(`/assets/materials/${surface==='linen'&&k!=='color'?'fabric':surface}/${k}.jpg`)).then(t=>{textures.push(t);return t;})));
        maps.forEach((t,i)=>{t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(surface==='wood'?6/1.3:2,surface==='wood'?5/1.3:2);if(i===0)t.colorSpace=THREE.SRGBColorSpace;});
        [material.map,material.normalMap,material.roughnessMap]=maps;material.normalScale.set(.35,.35);
      }
    }
    for(const part of roomParts){
      const geometry=makeGeometry(part);geometries.push(geometry);
      const mesh=new THREE.Mesh(geometry,surfaces.get(`${part.color}-${part.surface||''}`));mesh.name=part.name;mesh.position.set(...part.position);mesh.castShadow=part.name!=='천장'&&!part.name.startsWith('먼');mesh.receiveShadow=true;scene.add(mesh);
    }
    const gltf=new GLTFLoader();
    // Sequential loading keeps error cleanup deterministic and avoids orphaned GPU resources.
    for(const model of roomModels){
      const {scene:content}=await gltf.loadAsync(publicAssetPath(model.path));scene.add(content);
      content.updateMatrixWorld(true);const bounds=new THREE.Box3().setFromObject(content),size=bounds.getSize(new THREE.Vector3()),center=bounds.getCenter(new THREE.Vector3());
      if([size.x,size.y,size.z].some(n=>!Number.isFinite(n)||n<.0001))throw Error('가구 모델 크기를 계산할 수 없습니다.');
      content.position.sub(new THREE.Vector3(center.x,bounds.min.y,center.z));
      scene.remove(content);const root=new THREE.Group();root.add(content);root.scale.set(model.size[0]/size.x,model.size[1]/size.y,model.size[2]/size.z);root.position.set(...model.position);root.rotation.y=model.rotation;
      content.traverse(o=>{if(o instanceof THREE.Mesh){o.castShadow=true;o.receiveShadow=true;}});scene.add(root);
    }
    const resize=()=>{const {width,height}=canvas.getBoundingClientRect();renderer.setSize(width,height,false);camera.aspect=width/Math.max(1,height);camera.updateProjectionMatrix();};resize();
    return {resize,dispose,draw(p){camera.position.set(p.x,1.55,p.z);camera.rotation.set(p.pitch,p.yaw,0,'YXZ');renderer.render(scene,camera);return {drawCalls:renderer.info.render.calls,triangles:renderer.info.render.triangles};}};
  } catch(error){dispose();throw error;}
}
function makeGeometry(part: RoomPart){
  if(part.shape==='box')return new THREE.BoxGeometry(...part.size);
  if(part.shape==='sphere')return new THREE.SphereGeometry(.5,16,12).scale(...part.size);
  return new THREE.CylinderGeometry(part.size[0]/2,part.size[0]/2,part.size[1],24);
}
