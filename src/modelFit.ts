import {Box3,Vector3,type Object3D} from 'three';
export function fitModel(raw:Object3D,size:[number,number,number]){
 const clone=raw.clone(true);clone.updateMatrixWorld(true);const b=new Box3().setFromObject(clone),v=b.getSize(new Vector3()),center=b.getCenter(new Vector3());
 if([v.x,v.y,v.z,...size].some(n=>!Number.isFinite(n)||n<.0001))throw Error('모델 크기를 계산할 수 없습니다');
 return {offset:[-center.x,-b.min.y,-center.z] as [number,number,number],scale:[size[0]/v.x,size[1]/v.y,size[2]/v.z] as [number,number,number]};
}
