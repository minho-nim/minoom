import {it,expect} from 'vitest';
import {compareHomeProfiles} from '../scripts/compare-home-profile.mjs';
const sample=()=>({protocol:'home-route-v1',version:'0.1.15',sourceCommit:'source',sourceFingerprint:'fingerprint',profile:{name:'phone',width:390,height:844,dpr:3},quality:'auto',environment:{browser:'test',cpu:'test'},errors:[],paused:{frames:0},life:{renderer:'test-gpu',frames:24,dpr:1,buffer:[370,824],shadows:false,shadowType:2,fps:30,p95Ms:40,geometryCount:50,textureCount:14,drawCalls:{max:60},triangles:{max:50000}},overview:{renderer:'test-gpu',frames:24,dpr:1,buffer:[370,824],shadows:false,shadowType:2,fps:30,p95Ms:40,geometryCount:50,textureCount:14,drawCalls:{max:60},triangles:{max:50000}}});
it('같은 렌더 조건의 프레임/비용 변화를 남긴다',()=>{const a=sample(),b=sample();b.life.fps=28;const r=compareHomeProfiles([a],[b]);expect(r.renderCostStable).toBe(true);expect(r.rows[0].fpsAfter).toBe(28);expect(r.timingNeedsReview).toBe(false)});
it('DPR·화면·브라우저가 다른 측정을 개선으로 비교하지 않는다',()=>{for(const change of [(b:any)=>b.life.dpr=2,(b:any)=>b.profile.width=400,(b:any)=>b.environment.browser='other',(b:any)=>b.life.renderer='other-gpu']){const b=sample();change(b);expect(()=>compareHomeProfiles([sample()],[b])).toThrow()}});
it('시간 악화는 검토 표시, 렌더 비용 증가는 별도로 표시한다',()=>{const b=sample();b.life.fps=15;b.life.textureCount++;const r=compareHomeProfiles([sample()],[b]);expect(r.timingNeedsReview).toBe(true);expect(r.renderCostStable).toBe(false)});
it('평면도 렌더가 재개되거나 오류가 있으면 통과하지 않는다',()=>{const b=sample();b.paused.frames=1;expect(()=>compareHomeProfiles([sample()],[b])).toThrow()});

it('실제 렌더 비용 감소는 증가로 잘못 표시하지 않는다',()=>{const b=sample();b.life.triangles.max=40000;const r=compareHomeProfiles([sample()],[b]);expect(r.renderCostStable).toBe(false);expect(r.renderCostIncreased).toBe(false)});
