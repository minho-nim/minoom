import {Engine} from '@babylonjs/core/Engines/engine';
import {Scene} from '@babylonjs/core/scene';
import {FreeCamera} from '@babylonjs/core/Cameras/freeCamera';
import {Vector3} from '@babylonjs/core/Maths/math.vector';
import {Color3,Color4} from '@babylonjs/core/Maths/math.color';
import {CreateBox} from '@babylonjs/core/Meshes/Builders/boxBuilder';
import {CreateSphere} from '@babylonjs/core/Meshes/Builders/sphereBuilder';
import {CreateCylinder} from '@babylonjs/core/Meshes/Builders/cylinderBuilder';
import {TransformNode} from '@babylonjs/core/Meshes/transformNode';
import {HemisphericLight} from '@babylonjs/core/Lights/hemisphericLight';
import {DirectionalLight} from '@babylonjs/core/Lights/directionalLight';
import {ShadowGenerator} from '@babylonjs/core/Lights/Shadows/shadowGenerator';
import {PBRMaterial} from '@babylonjs/core/Materials/PBR/pbrMaterial';
import {Texture} from '@babylonjs/core/Materials/Textures/texture';
import {ImageProcessingConfiguration} from '@babylonjs/core/Materials/imageProcessingConfiguration';
import {LoadAssetContainerAsync} from '@babylonjs/core/Loading/sceneLoader';
import '@babylonjs/core/Lights/Shadows/shadowGeneratorSceneComponent';
// Fixed GLB 2.0 assets use no extensions; avoid loading unused codecs and extensions.
import '@babylonjs/loaders/glTF/glTFFileLoader';
import '@babylonjs/loaders/glTF/2.0/glTFLoader';
import {publicAssetPath} from '../assetPaths';
import {roomParts,roomModels,roomLighting} from './room';
import type {Adapter,Quality} from './metrics';

export async function createBabylon(canvas: HTMLCanvasElement, quality: Quality, dpr: number): Promise<Adapter> {
  const engine=new Engine(canvas,true,{preserveDrawingBuffer:false,stencil:true},false);
  const scene=new Scene(engine);scene.useRightHandedSystem=true;
  let disposed=false;
  const dispose=()=>{if(disposed)return;disposed=true;scene.dispose();engine.dispose();};
  try {
    engine.setHardwareScalingLevel(1/dpr);
    scene.clearColor=Color4.FromHexString(`${roomLighting.background}ff`);
    scene.imageProcessingConfiguration.toneMappingEnabled=true;
    scene.imageProcessingConfiguration.toneMappingType=ImageProcessingConfiguration.TONEMAPPING_ACES;
    scene.imageProcessingConfiguration.exposure=1;
    const camera=new FreeCamera('눈높이',new Vector3(-1.6,1.55,3.8),scene);camera.fov=65*Math.PI/180;camera.minZ=.05;camera.maxZ=70;camera.inputs.clear();
    const hemi=new HemisphericLight('창가 반사광',new Vector3(0,1,0),scene);hemi.diffuse=Color3.FromHexString(roomLighting.sky).toLinearSpace();hemi.groundColor=Color3.FromHexString(roomLighting.ground).toLinearSpace();hemi.intensity=.9;
    const ambient=new HemisphericLight('실내 반사광',new Vector3(0,1,0),scene);ambient.diffuse=ambient.groundColor=Color3.White();ambient.intensity=.32;
    const position=Vector3.FromArray(roomLighting.sunPosition),target=Vector3.FromArray(roomLighting.sunTarget);
    const sun=new DirectionalLight('햇빛',target.subtract(position).normalize(),scene);sun.position=position;sun.diffuse=Color3.FromHexString(roomLighting.sun).toLinearSpace();sun.intensity=2.4;sun.shadowMinZ=.1;sun.shadowMaxZ=25;sun.autoCalcShadowZBounds=false;sun.shadowFrustumSize=12;
    const shadow=quality==='standard'?new ShadowGenerator(1024,sun):null;
    if(shadow){shadow.usePercentageCloserFiltering=true;shadow.filteringQuality=ShadowGenerator.QUALITY_LOW;shadow.bias=.0003;shadow.normalBias=.025;}
    const surfaces=new Map<string,PBRMaterial>();
    for(const part of roomParts){
      const key=`${part.color}-${part.surface||''}`;if(surfaces.has(key))continue;
      const material=new PBRMaterial(key,scene);material.albedoColor=Color3.FromHexString(part.color).toLinearSpace();material.roughness=.85;material.metallic=0;surfaces.set(key,material);
      if(part.surface){
        const surface=part.surface;
        const maps=await Promise.all(['color','normal','roughness'].map(k=>new Promise<Texture>((resolve,reject)=>{
          const t=new Texture(publicAssetPath(`/assets/materials/${surface==='linen'&&k!=='color'?'fabric':surface}/${k}.jpg`),scene,false,false,Texture.TRILINEAR_SAMPLINGMODE,()=>resolve(t),()=>reject(Error('거실 재질을 불러오지 못했습니다.')));
          t.uScale=surface==='wood'?6/1.3:2;t.vScale=surface==='wood'?5/1.3:2;t.gammaSpace=k==='color';
        })));
        [material.albedoTexture,material.bumpTexture,material.metallicTexture]=maps;material.bumpTexture.level=.35;
        material.useRoughnessFromMetallicTextureGreen=true;material.useRoughnessFromMetallicTextureAlpha=false;material.useMetallnessFromMetallicTextureBlue=false;
      }
    }
    for(const part of roomParts){
      const [w,h,d]=part.size;
      const mesh=part.shape==='box'?CreateBox(part.name,{width:w,height:h,depth:d},scene):part.shape==='sphere'?CreateSphere(part.name,{diameterX:w,diameterY:h,diameterZ:d,segments:12},scene):CreateCylinder(part.name,{diameter:w,height:h,tessellation:24},scene);
      mesh.position=Vector3.FromArray(part.position);mesh.material=surfaces.get(`${part.color}-${part.surface||''}`)!;mesh.receiveShadows=true;
      if(part.name!=='천장'&&!part.name.startsWith('먼'))shadow?.addShadowCaster(mesh);
    }
    for(const model of roomModels){
      const container=await LoadAssetContainerAsync(publicAssetPath(model.path),scene);container.addAllToScene();
      const root=new TransformNode(model.name,scene),content=new TransformNode(`${model.name}-정렬`,scene);
      content.parent=root;container.rootNodes.forEach(n=>{n.parent=content;});
      const min=new Vector3(Infinity,Infinity,Infinity),max=new Vector3(-Infinity,-Infinity,-Infinity);
      container.meshes.filter(m=>m.getTotalVertices()>0).forEach(mesh=>{
        mesh.computeWorldMatrix(true);const box=mesh.getBoundingInfo().boundingBox;
        min.minimizeInPlace(box.minimumWorld);max.maximizeInPlace(box.maximumWorld);mesh.receiveShadows=true;shadow?.addShadowCaster(mesh);
      });
      const size=max.subtract(min),center=min.add(max).scale(.5);
      if([size.x,size.y,size.z].some(n=>!Number.isFinite(n)||n<.0001))throw Error('가구 모델 크기를 계산할 수 없습니다.');
      content.position.set(-center.x,-min.y,-center.z);root.scaling.set(model.size[0]/size.x,model.size[1]/size.y,model.size[2]/size.z);root.position=Vector3.FromArray(model.position);root.rotation.y=model.rotation;
    }
    const resize=()=>{const {width,height}=canvas.getBoundingClientRect();engine.setSize(Math.round(width*dpr),Math.round(height*dpr));};resize();
    await scene.whenReadyAsync();
    return {resize,dispose,draw(p){
      camera.position.set(p.x,1.55,p.z);const c=Math.cos(p.pitch);
      camera.setTarget(new Vector3(p.x-Math.sin(p.yaw)*c,1.55+Math.sin(p.pitch),p.z-Math.cos(p.yaw)*c));engine.beginFrame();scene.render();engine.endFrame();
      return {drawCalls:engine._drawCalls.current,triangles:scene.getActiveIndices()/3};
    }};
  }catch(error){dispose();throw error;}
}
