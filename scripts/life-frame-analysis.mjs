import {readFile,writeFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import assert from 'node:assert/strict';

const span=values=>({min:Math.min(...values),max:Math.max(...values),mean:values.reduce((a,b)=>a+b,0)/values.length});
const signature=r=>({profile:r.profile,environment:r.environment,settings:r.settings,layout:r.layout,materials:r.materials.hash,shaders:r.shaders.hash,route:r.samples.map(s=>s.camera),cost:r.samples.map(s=>[s.calls,s.triangles,s.geometries,s.textures,s.programs,s.shadowUpdate])});
/** Two repeats expose drift; they do not establish statistical equivalence or hardware performance. */
export function analyzeLifeFrames(records){
 assert.equal(records.length,8,'PC/터치 × 두 버전 × 2회 결과가 모두 필요합니다.');
 const profiles=[...new Set(records.map(r=>r.profile.name))];assert.equal(profiles.length,2);const rows=[];
 for(const name of profiles){const runs=records.filter(r=>r.profile.name===name).sort((a,b)=>a.order-b.order),a=runs.filter(r=>r.variant==='before'),b=runs.filter(r=>r.variant==='after');assert.equal(a.length,2);assert.equal(b.length,2);assert.deepEqual(runs.map(r=>r.order),[0,1,2,3]);
  for(const r of runs){assert.equal(r.protocol,'home-life-cross-v1');assert.equal(r.samples.length,24);assert.deepEqual(r.errors,[]);assert.equal(r.paused.frames,0);assert.equal(r.source.dirty,false,'고정 소스만 비교합니다.');assert(r.samples.every(s=>s.renderMs>0&&s.wallMs>0&&s.clockMs>0));for(const [summary,key] of [['clock','clockMs'],['wall','wallMs'],['render','renderMs']]){const mean=r.samples.reduce((a,s)=>a+s[key],0)/24;assert.equal(r[summary].frames,24);assert(Math.abs(r[summary].meanMs-mean)<1e-6,'원시 프레임과 평균이 다릅니다.');assert(Math.abs(r[summary].fps-1000/mean)<1e-6,'원시 프레임과 FPS가 다릅니다.');}}
  assert.equal(a[0].source.commit,a[1].source.commit);assert.equal(b[0].source.commit,b[1].source.commit);assert.equal(a[0].source.fingerprint,a[1].source.fingerprint);assert.equal(b[0].source.fingerprint,b[1].source.fingerprint);assert.notEqual(a[0].source.commit,b[0].source.commit);
  for(const r of runs.slice(1))assert.deepEqual(signature(r),signature(runs[0]),`${name}: 환경·경로·재질·셰이더·렌더 비용 불일치`);
  const pairs=[];for(let i=0;i<4;i+=2){const pair=runs.slice(i,i+2),old=pair.find(r=>r.variant==='before'),current=pair.find(r=>r.variant==='after');assert(old&&current,'반복 쌍에 두 버전이 필요합니다.');pairs.push({orders:pair.map(r=>r.order),clockFpsChangePercent:(current.clock.fps/old.clock.fps-1)*100,wallFpsChangePercent:(current.wall.fps/old.wall.fps-1)*100,renderMeanChangePercent:(current.render.meanMs/old.render.meanMs-1)*100});}
  rows.push({profile:name,before:{clockFps:span(a.map(r=>r.clock.fps)),wallFps:span(a.map(r=>r.wall.fps)),renderMeanMs:span(a.map(r=>r.render.meanMs))},after:{clockFps:span(b.map(r=>r.clock.fps)),wallFps:span(b.map(r=>r.wall.fps)),renderMeanMs:span(b.map(r=>r.render.meanMs))},pairs,clockDropOver15PercentInBothPairs:pairs.every(p=>p.clockFpsChangePercent< -15),wallDropOver15PercentInBothPairs:pairs.every(p=>p.wallFpsChangePercent< -15),matchingRenderState:true,materialVersionGrowth:runs.map(r=>({order:r.order,variant:r.variant,delta:r.materialVersionEnd-r.materialVersionStart}))});
 }
 return {protocol:'home-life-cross-v1',rows,limitation:'버전당 2회·24프레임의 클라우드 소프트웨어 GPU 관측이다. 두 반복만으로 동등성·인과관계·아이폰 FPS를 확정하지 않는다. 과거 악화 기록은 보존한다.'};
}

if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 const [input,output]=process.argv.slice(2);if(!input||!output)throw Error('교차 원시 기록과 요약 출력 경로를 지정해주세요.');
 const summary=analyzeLifeFrames(JSON.parse(await readFile(input,'utf8')));await writeFile(output,JSON.stringify(summary,null,2)+'\n');console.log(JSON.stringify(summary,null,2));
}
