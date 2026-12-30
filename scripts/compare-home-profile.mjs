/** Compare only matching routes/viewports/quality. Timing flags are observations, not hardware FPS claims. */
import assert from 'node:assert/strict';import {readFile,writeFile} from 'node:fs/promises';import {fileURLToPath} from 'node:url';import {resolve} from 'node:path';
export function compareHomeProfiles(before,after){
 assert(before.length&&before.length===after.length,'측정 구성 개수가 다릅니다');const rows=[];
 for(const current of after){const old=before.find(v=>v.profile.name===current.profile.name&&v.quality===current.quality);assert(old,'같은 화면/품질 기준이 없습니다');assert.equal(current.protocol,old.protocol,'측정 경로가 다릅니다');assert.deepEqual(current.profile,old.profile,'화면 크기/기기 DPR이 다릅니다');assert.deepEqual(current.environment,old.environment,'브라우저/측정 머신 조건이 다릅니다');assert.deepEqual(current.errors,[]);assert.deepEqual(old.errors,[]);assert.equal(current.paused.frames,0);assert.equal(old.paused.frames,0);
  for(const mode of ['life','overview']){const a=old[mode],b=current[mode];assert.deepEqual([a.frames,a.dpr,a.buffer,a.shadows,a.shadowType,a.renderer],[b.frames,b.dpr,b.buffer,b.shadows,b.shadowType,b.renderer],'프레임 수/실제 렌더 설정이 다릅니다');
   const costs=['geometryCount','textureCount'];const renderCostIncreased=costs.some(k=>b[k]>a[k])||b.drawCalls.max>a.drawCalls.max||b.triangles.max>a.triangles.max;const sameRenderCost=costs.every(k=>a[k]===b[k])&&a.drawCalls.max===b.drawCalls.max&&a.triangles.max===b.triangles.max;
   rows.push({profile:current.profile.name,quality:current.quality,mode,frames:b.frames,fpsBefore:a.fps,fpsAfter:b.fps,fpsChangePercent:(b.fps/a.fps-1)*100,p95BeforeMs:a.p95Ms,p95AfterMs:b.p95Ms,drawCalls:[a.drawCalls.max,b.drawCalls.max],triangles:[a.triangles.max,b.triangles.max],geometry:[a.geometryCount,b.geometryCount],textures:[a.textureCount,b.textureCount],sameRenderCost,renderCostIncreased,timingReview:b.fps<a.fps*.85||b.p95Ms>a.p95Ms*1.15});
  }
 }
 return {protocol:after[0].protocol,created:new Date().toISOString(),before:{version:before[0].version,label:before[0].label,commit:before[0].sourceCommit,fingerprint:before[0].sourceFingerprint},after:{version:after[0].version,label:after[0].label,commit:after[0].sourceCommit,dirty:after[0].sourceDirty,fingerprint:after[0].sourceFingerprint},rows,renderCostStable:rows.every(r=>r.sameRenderCost),renderCostIncreased:rows.some(r=>r.renderCostIncreased),timingNeedsReview:rows.some(r=>r.timingReview),limitation:'같은 클라우드 소프트웨어 GPU의 작은 표본 비교다. 실제 아이폰 FPS나 메모리 바이트 측정이 아니다.'};
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 const [a,b,out]=process.argv.slice(2);if(!a||!b||!out)throw Error('기준 JSON, 변경 JSON, 결과 JSON 경로를 지정해주세요.');const result=compareHomeProfiles(JSON.parse(await readFile(a,'utf8')),JSON.parse(await readFile(b,'utf8')));await writeFile(out,JSON.stringify(result,null,2)+'\n');console.log(JSON.stringify(result,null,2));if(result.renderCostIncreased)process.exitCode=1;
}
