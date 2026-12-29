export type EngineName = 'three' | 'babylon';
export type Quality = 'standard' | 'light';
export type RenderCounts = {drawCalls: number; triangles: number};
export type Adapter = {draw: (pose: import('./controller').Pose) => RenderCounts; resize: () => void; dispose: () => void};
export type Measurement = RenderCounts & {engine: EngineName; quality: Quality; fps: number; meanMs: number; p95Ms: number; frames: number; durationMs: number; readyMs: number; width: number; height: number; dpr: number; timestamp: string};
export function frameSummary(samples: number[]) {
  const sorted=samples.filter(n=>Number.isFinite(n)&&n>0).sort((a,b)=>a-b);
  if(!sorted.length)throw Error('측정된 프레임이 없습니다.');
  const durationMs=sorted.reduce((sum,n)=>sum+n,0),meanMs=durationMs/sorted.length;
  return {fps:1000/meanMs,meanMs,p95Ms:sorted[Math.ceil(sorted.length*.95)-1],frames:sorted.length,durationMs};
}
