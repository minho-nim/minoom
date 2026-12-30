import {expect,it} from 'vitest';
import {TVStand} from '../src/HomeFinishes';
import {initial} from '../src/domain';
const cabinet=initial.items.find(i=>i.id==='i2')!;
it('기본 TV장에는 부착 TV를 제공한다',()=>{expect(TVStand({item:cabinet})).not.toBeNull();});
it('사진 보관·교체 모델·다른 종류에는 떠 있는 기본 TV를 붙이지 않는다',()=>{expect(TVStand({item:{...cabinet,mode:'photo'}})).toBeNull();expect(TVStand({item:{...cabinet,mode:'glb',model:'/custom.glb'}})).toBeNull();expect(TVStand({item:{...cabinet,kind:'침대'}})).toBeNull();});
