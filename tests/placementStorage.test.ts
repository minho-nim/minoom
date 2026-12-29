import {afterEach,beforeEach,describe,it,expect,vi} from 'vitest';
import {useHome} from '../src/store';
import {initial} from '../src/domain';
const original=useHome.getState();
beforeEach(()=>useHome.setState({data:structuredClone(initial),persist:true,error:''}));
afterEach(()=>{useHome.setState(original);vi.unstubAllGlobals();});
describe('배치 저장 성공과 실패',()=>{
 it('저장 실패 시 기존 데이터를 유지하고 확정 실패를 호출자에게 알린다',()=>{
  vi.stubGlobal('localStorage',{setItem:()=>{throw Error('quota');}});const before=useHome.getState().data;
  expect(useHome.getState().update({...before,lights:!before.lights})).toBe(false);
  expect(useHome.getState().data).toBe(before);expect(useHome.getState().error).toContain('저장 공간');
 });
 it('저장이 끝나야 데이터를 바꾸고 성공을 반환한다',()=>{
  const setItem=vi.fn();vi.stubGlobal('localStorage',{setItem});const next={...initial,lights:false};
  expect(useHome.getState().update(next)).toBe(true);expect(setItem).toHaveBeenCalledWith('ongi-local-v1',JSON.stringify(next));expect(useHome.getState().data).toEqual(next);
 });
 it('실패 뒤 다시 저장하면 오류를 지우고 새 데이터를 반영한다',()=>{
  vi.stubGlobal('localStorage',{setItem:()=>{throw Error('quota');}});const next={...initial,lights:false};
  expect(useHome.getState().update(next)).toBe(false);
  vi.stubGlobal('localStorage',{setItem:vi.fn()});expect(useHome.getState().update(next)).toBe(true);expect(useHome.getState().error).toBe('');
 });
 it('온라인 상태의 메모리 변경은 로컬 저장소를 덮어쓰지 않는다',()=>{
  const setItem=vi.fn();vi.stubGlobal('localStorage',{setItem});useHome.setState({persist:false});
  expect(useHome.getState().update({...initial,lights:false})).toBe(true);expect(setItem).not.toHaveBeenCalled();
 });
});
