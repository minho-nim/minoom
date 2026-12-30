import {describe,it,expect} from 'vitest';
import {centimetersToMeters,PHOTO_LIMIT,photoFileError,validateFurnitureFields} from '../src/furnitureForm';
const fields=()=>{const f=new FormData();for(const [k,v]of Object.entries({name:' 원목 의자 ',kind:'의자',mode:'photo',w:'.5',h:'.8',d:'.6'}))f.set(k,v);return f;};
describe('가구 등록 입력 경계',()=>{
 it('cm를 저장 단위 m로 바꾸고 실제 치수 순서를 유지한다',()=>{expect(centimetersToMeters('83.5')).toBe('0.835');const f=fields();f.set('w',centimetersToMeters('83.5'));expect(validateFurnitureFields(f)).toEqual({name:'원목 의자',kind:'의자',mode:'photo',size:[.835,.8,.6]});});
 it('공백 이름과 길이 제한을 검사한다',()=>{const f=fields();for(const name of ['   ','가'.repeat(81)]){f.set('name',name);expect(()=>validateFurnitureFields(f)).toThrow('이름');}});
 it('허용되지 않은 종류와 연결 방식을 거부한다',()=>{const f=fields();f.set('kind','벽');expect(()=>validateFurnitureFields(f)).toThrow('종류');f.set('kind','의자');f.set('mode','ai');expect(()=>validateFurnitureFields(f)).toThrow('연결');});
 it('빈 값·잘못된 수와 집에 놓기 어려운 치수를 거부한다',()=>{for(const value of ['','NaN','Infinity','.049','5.001']){const f=fields();f.set('w',value);expect(()=>validateFurnitureFields(f)).toThrow('크기');}});
 it('사진 용량 경계와 허용 형식을 검사한다',()=>{expect(photoFileError({type:'image/jpeg',size:PHOTO_LIMIT})).toBe('');expect(photoFileError({type:'image/png',size:PHOTO_LIMIT+1})).toContain('5MB');expect(photoFileError({type:'image/svg+xml',size:100})).toContain('JPG');});
});
