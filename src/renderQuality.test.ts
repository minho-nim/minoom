import {afterEach,describe,expect,it,vi} from 'vitest';
import {QUALITY_KEY,renderProfile,validQuality} from './renderQuality';
import {useRenderQuality} from './RenderQuality';
afterEach(()=>{vi.unstubAllGlobals();useRenderQuality.setState({value:'auto'});});
describe('기기별 렌더 품질',()=>{
 it('자동은 터치 기기에서만 가벼운 프로필을 선택한다',()=>{expect(renderProfile('auto',true)).toEqual({effective:'light',dpr:[1,1],shadows:false,shadowSize:1024});expect(renderProfile('auto',false)).toEqual({effective:'standard',dpr:[1,1.5],shadows:true,shadowSize:2048});});
 it('수동 선택은 기기의 기본값보다 우선한다',()=>{expect(renderProfile('standard',true).shadows).toBe(true);expect(renderProfile('light',false).dpr).toEqual([1,1]);expect(renderProfile('light',false).shadows).toBe(false);});
 it('알 수 없는 값은 거부한다',()=>{for(const value of [null,undefined,'ultra',{},1])expect(validQuality(value)).toBe(false);for(const value of ['auto','light','standard'])expect(validQuality(value)).toBe(true);});
 it('화질만 별도 키에 저장하고 집 데이터에는 쓰지 않는다',()=>{const setItem=vi.fn();vi.stubGlobal('localStorage',{setItem});expect(useRenderQuality.getState().save('light')).toBe(true);expect(setItem.mock.calls).toEqual([[QUALITY_KEY,'light']]);expect(useRenderQuality.getState().value).toBe('light');});
 it('저장 실패 시 적용 상태를 바꾸지 않고 재시도할 수 있다',()=>{const setItem=vi.fn().mockImplementationOnce(()=>{throw Error('quota');});vi.stubGlobal('localStorage',{setItem});expect(useRenderQuality.getState().save('standard')).toBe(false);expect(useRenderQuality.getState().value).toBe('auto');expect(useRenderQuality.getState().save('standard')).toBe(true);expect(useRenderQuality.getState().value).toBe('standard');});
});
