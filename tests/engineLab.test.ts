import {describe,it,expect} from 'vitest';
import {canMove,initialPose,movePose,routePose,RUN_SECONDS} from '../src/engineLab/controller';
import {frameSummary} from '../src/engineLab/metrics';

describe('거실 비교의 공통 이동 규칙',()=>{
  it('거실 경계와 가구에 플레이어 몸 너비를 적용한다',()=>{
    expect(canMove(-5.8,3)).toBe(false);
    expect(canMove(-.2,4)).toBe(false);
    expect(canMove(-2.9,1.5)).toBe(false);
    expect(canMove(-1.6,3.8)).toBe(true);
    expect(canMove(NaN,2)).toBe(false);
  });
  it('두 엔진의 측정 경로가 모든 구간에서 보행 가능한 바닥에 있다',()=>{
    for(let n=0;n<=120;n++){
      const p=routePose(n/120*RUN_SECONDS);
      expect(canMove(p.x,p.z)).toBe(true);
      expect(Number.isFinite(p.yaw)).toBe(true);
    }
    expect(routePose(-1)).toEqual(routePose(0));
    expect(routePose(100)).toEqual(routePose(RUN_SECONDS));
  });
  it('동일 시간의 키보드와 조이스틱 대각선 이동 속도를 제한한다',()=>{
    const pose=initialPose(),forward=movePose(pose,0,-1,.016),diagonal=movePose(pose,1,-1,.016);
    expect(Math.hypot(diagonal.x-pose.x,diagonal.z-pose.z)).toBeCloseTo(Math.hypot(forward.x-pose.x,forward.z-pose.z));
  });
  it('느린 프레임도 벽이나 가구를 뛰어넘지 않는다',()=>{
    let pose={...initialPose(),x:-1.6,z:.3,yaw:0};
    for(let i=0;i<50;i++)pose=movePose(pose,0,-1,10);
    expect(pose.z).toBeGreaterThanOrEqual(.28);
    expect(canMove(pose.x,pose.z)).toBe(true);
  });
  it('앞이 막혔을 때 가능한 축으로 벽을 따라 이동한다',()=>{
    const pose={...initialPose(),x:-.3,z:4,yaw:0};
    const result=movePose(pose,1,-1,.04);
    expect(result.x).toBe(pose.x);
    expect(result.z).toBeLessThan(pose.z);
    expect(canMove(result.x,result.z)).toBe(true);
  });
});
describe('프레임 측정',()=>{
  it('FPS는 전체 프레임 간격으로 구하며 느린 프레임을 버리지 않는다',()=>{
    const result=frameSummary([10,10,10,10,160]);
    expect(result.fps).toBe(25);expect(result.meanMs).toBe(40);expect(result.p95Ms).toBe(160);expect(result.durationMs).toBe(200);expect(result.frames).toBe(5);
  });
  it('비정상 샘플은 제외하고 샘플이 없으면 성공 결과를 만들지 않는다',()=>{
    expect(frameSummary([NaN,0,-1,20]).fps).toBe(50);
    expect(()=>frameSummary([])).toThrow();
  });
});
