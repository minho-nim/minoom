import {categories,type Item} from './domain';
export const PHOTO_LIMIT=5*1024*1024,MODEL_LIMIT=15*1024*1024;
export function photoFileError(file:Pick<File,'type'|'size'>){
 if(file.size>PHOTO_LIMIT)return '사진은 5MB 이하로 골라주세요.';
 if(!['image/jpeg','image/png','image/webp'].includes(file.type))return 'JPG, PNG, WebP 사진만 지원합니다.';
 return '';
}
export function validateFurnitureFields(f:FormData){
 const name=String(f.get('name')||'').trim(),kind=String(f.get('kind')),mode=String(f.get('mode'));
 if(!name||name.length>80)throw Error('가구 이름을 1~80자로 입력해주세요.');
 if(!categories.includes(kind as Item['kind']))throw Error('가구 종류를 골라주세요.');
 if(!['photo','basic','glb'].includes(mode))throw Error('3D 연결 방식을 골라주세요.');
 const size=['w','h','d'].map(k=>Number(f.get(k))) as Item['size'];
 if(size.some(n=>!Number.isFinite(n)||n<.05||n>5))throw Error('크기는 5~500cm로 입력해주세요.');
 return {name,kind:kind as Item['kind'],mode:mode as Item['mode'],size};
}
export function centimetersToMeters(value:string){return String(Number(value)/100);}
