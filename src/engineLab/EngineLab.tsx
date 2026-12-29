import {MovementJoystick} from '../MovementJoystick';
import {useEffect,useRef,useState} from 'react';
import {ArrowLeft,RotateCcw,Download,Play} from 'lucide-react';
import {useMobileViewport} from '../useMobileViewport';
import {LabController,initialPose,routePose,RUN_SECONDS} from './controller';
import {frameSummary,type Adapter,type EngineName,type Quality,type Measurement,type RenderCounts} from './metrics';
import {ROOM_REVISION} from './room';
import './lab.css';

type Live = RenderCounts & {fps: number; readyMs: number; x: number; z: number; yaw: number};
type Run = {start: number; last: number; samples: number[]; counts: RenderCounts};
const homeUrl=new URL(location.href);homeUrl.searchParams.delete('view');

export default function EngineLab(){
  useMobileViewport();
  const canvas=useRef<HTMLCanvasElement>(null),controller=useRef<LabController|null>(null),run=useRef<Run|null>(null);
  const [engine,setEngine]=useState<EngineName>('three'),[quality,setQuality]=useState<Quality>('standard'),[retry,setRetry]=useState(0);
  const [status,setStatus]=useState('거실을 불러오는 중…'),[ready,setReady]=useState(false),[error,setError]=useState(''),[running,setRunning]=useState(false),[progress,setProgress]=useState(0);
  const [live,setLive]=useState<Live|null>(null),[results,setResults]=useState<Measurement[]>([]);
  const [notice,setNotice]=useState('');
  const dpr=Math.min(devicePixelRatio||1,quality==='standard'?1.5:1);
  useEffect(()=>{
    const element=canvas.current!,start=performance.now(),controls=new LabController();controller.current=controls;controls.enabled=false;
    let stopped=false,frame=0,adapter:Adapter|undefined,previous=0,lastUi=0,liveSamples:number[]=[],readyMs=0;
    run.current=null;setReady(false);setError('');setLive(null);setRunning(false);setProgress(0);setNotice('');setStatus('거실을 불러오는 중…');
    const cancel=(message:string)=>{run.current=null;controls.enabled=true;controls.resetInput();setRunning(false);setNotice(message);};
    const visibility=()=>{if(document.hidden){previous=0;liveSamples=[];if(run.current)cancel('탭이 숨겨져 측정을 취소했어요. 다시 시작해주세요.');}};
    const resize=()=>{adapter?.resize();if(run.current)cancel('화면 크기가 바뀌어 측정을 취소했어요.');};
    const contextLost=(e:Event)=>{e.preventDefault();cancel('');setReady(false);setError('3D 연결이 중단됐어요. 다시 불러와주세요.');cancelAnimationFrame(frame);};
    document.addEventListener('visibilitychange',visibility);window.addEventListener('resize',resize);element.addEventListener('webglcontextlost',contextLost);
    controls.bind(element);
    const tick=(now:number)=>{
      if(stopped||!adapter)return;
      try{
        if(document.hidden){previous=0;frame=requestAnimationFrame(tick);return;}
        const dt=previous?(now-previous):0;previous=now;
        if(dt>0)liveSamples.push(dt);
        let pose=controls.update(dt/1000);const active=run.current;
        if(active){
          const elapsed=(now-active.start)/1000;
          // shortcut: fixed two-second warm-up, not a shader-compilation benchmark.
          pose=routePose(Math.max(0,elapsed-2));controls.pose=pose;
          if(elapsed>=2){if(active.last)active.samples.push(now-active.last);active.last=now;}
        }
        const counts=adapter.draw(pose);
        if(!readyMs){readyMs=performance.now()-start;controls.resetInput();controls.enabled=true;setReady(true);setStatus('');}
        if(active){
          active.counts.drawCalls=Math.max(active.counts.drawCalls,counts.drawCalls);active.counts.triangles=Math.max(active.counts.triangles,counts.triangles);
          const elapsed=(now-active.start)/1000;
          if(elapsed>=RUN_SECONDS+2){
            const result:Measurement={engine,quality,...frameSummary(active.samples),...active.counts,readyMs,width:element.clientWidth,height:element.clientHeight,dpr,timestamp:new Date().toISOString()};
            setResults(old=>[...old.filter(r=>!(r.engine===engine&&r.quality===quality)),result]);cancel('측정 완료. 같은 품질에서 다른 엔진도 측정해보세요.');setProgress(100);
          }
        }
        if(now-lastUi>400){
          setLive({...counts,fps:liveSamples.length?frameSummary(liveSamples).fps:0,readyMs,x:pose.x,z:pose.z,yaw:pose.yaw});
          element.dataset.x=String(pose.x);element.dataset.z=String(pose.z);element.dataset.yaw=String(pose.yaw);
          liveSamples=[];lastUi=now;
          if(active&&run.current){const seconds=(now-active.start)/1000;setStatus(seconds<2?'측정 준비 중…':`같은 경로 측정 중 ${Math.min(RUN_SECONDS,Math.floor(seconds-2))}/${RUN_SECONDS}초`);setProgress(Math.min(100,Math.max(0,(seconds-2)/RUN_SECONDS*100)));}
        }
        frame=requestAnimationFrame(tick);
      }catch(e){setError((e as Error).message||'3D 화면을 표시하지 못했어요.');setReady(false);cancel('');}
    };
    (async()=>{
      try{
        if(engine==='three'){
          const module=await import('./threeAdapter');if(stopped)return;adapter=await module.createThree(element,quality,dpr);
        }else{
          const module=await import('./babylonAdapter');if(stopped)return;adapter=await module.createBabylon(element,quality,dpr);
        }
        if(stopped){adapter.dispose();return;}previous=0;frame=requestAnimationFrame(tick);
      }catch(e){if(!stopped){setError((e as Error).message||'거실을 불러오지 못했어요.');setStatus('');}}
    })();
    return()=>{stopped=true;cancelAnimationFrame(frame);run.current=null;controls.dispose();controller.current=null;adapter?.dispose();document.removeEventListener('visibilitychange',visibility);window.removeEventListener('resize',resize);element.removeEventListener('webglcontextlost',contextLost);};
  },[engine,quality,retry,dpr]);
  function measure(){const controls=controller.current;if(!ready||!controls||running)return;controls.resetInput();controls.enabled=false;run.current={start:performance.now(),last:0,samples:[],counts:{drawCalls:0,triangles:0}};setRunning(true);setNotice('');setProgress(0);}
  function stop(){run.current=null;if(controller.current){controller.current.enabled=true;controller.current.resetInput();}setRunning(false);setStatus('');setNotice('측정을 취소했어요.');}
  function download(){
    const report={room:ROOM_REVISION,results,userAgent:navigator.userAgent,hardwareConcurrency:navigator.hardwareConcurrency,note:'엔진 전환부터 전체 에셋의 첫 프레임까지 로딩 측정. 캐시 상태에 따라 달라짐. 2초 준비 후 12초 동일 경로. FPS는 RAF 간격이며 GPU 시간 아님. 엔진별 조명·톤매핑·그림자 구현과 드로콜 집계 방식 차이 있음.'};
    const url=URL.createObjectURL(new Blob([JSON.stringify(report,null,2)],{type:'application/json'})),a=document.createElement('a');a.href=url;a.download='minoom-engine-comparison.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
  }
  return <main className="engine-lab">
    <div className="lab-viewport"><canvas key={`${engine}-${quality}-${retry}`} ref={canvas} tabIndex={0} aria-label={`${engine==='three'?'Three.js':'Babylon.js'} 거실 · 드래그로 시점 회전, WASD 이동, 방향키로 둘러보기`}/></div>
    <header className="lab-header"><a className="lab-back" href={homeUrl.href} aria-label="집으로 돌아가기"><ArrowLeft size={18}/></a><div className="brand"><span>minoom미눔</span></div><span className="lab-caption">거실 비교</span></header>
    <section className="lab-toolbar" aria-label="엔진 비교 설정">
      <div className="lab-switch" role="group" aria-label="렌더링 엔진">{(['three','babylon'] as const).map(name=><button key={name} aria-pressed={engine===name} disabled={running||(!ready&&!error)} onClick={()=>setEngine(name)}>{name==='three'?'Three.js':'Babylon.js'}</button>)}</div>
      <label className="lab-quality">품질<select aria-label="품질" value={quality} disabled={running||(!ready&&!error)} onChange={e=>setQuality(e.target.value as Quality)}><option value="standard">기본 · 그림자 켬</option><option value="light">가벼움 · 그림자 끔</option></select></label>
      <div className="lab-reading" aria-label="현재 성능">{live?`${live.fps.toFixed(0)} FPS · 첫 화면 ${(live.readyMs/1000).toFixed(2)}초`:'불러오는 중…'}</div>
      <div className="lab-buttons"><button onClick={running?stop:measure} disabled={!ready}>{running?'측정 취소':<><Play size={16}/> 같은 경로 측정</>}</button><button aria-label="시점 초기화" disabled={!ready||running} onClick={()=>{if(controller.current){window.dispatchEvent(new Event('minoom:input-reset'));controller.current.pose=initialPose();}}}><RotateCcw size={17}/></button></div>
      <details className="lab-results"><summary>측정 결과 {results.length?`· ${results.length}개`:''}</summary>
        {!results.length?<p>같은 품질로 두 엔진을 각각 측정해주세요.</p>:<><div className="lab-table-wrap"><table><caption>12초 동일 경로 · 최근 측정</caption><thead><tr><th scope="col">엔진 / 품질</th><th scope="col">FPS</th><th scope="col">p95 간격</th><th scope="col">첫 화면</th></tr></thead><tbody>{results.map(r=><tr key={`${r.engine}-${r.quality}`}><th scope="row">{r.engine==='three'?'Three.js':'Babylon.js'}<small>{r.quality==='standard'?'기본':'가벼움'} · DPR {r.dpr}</small></th><td>{r.fps.toFixed(1)}</td><td>{r.p95Ms.toFixed(1)}ms</td><td>{(r.readyMs/1000).toFixed(2)}s</td></tr>)}</tbody></table></div><button onClick={download}><Download size={15}/> 결과 저장</button></>}
        <p>2초 준비 후 12초간 같은 경로를 재생해요. FPS는 화면 갱신 간격 기준이며, p95가 작을수록 끊김이 적어요. 첫 화면 시간은 엔진 전환부터 에셋 로드·첫 렌더까지이며 캐시 영향을 받아요.</p>
        <p>같은 모델·재질·해상도·시점·이동 규칙을 사용해요. 조명·톤매핑·그림자와 메시 분할 방식은 엔진별 차이가 있어요. 실기기에서 측정한 뒤 전환을 결정해요.</p>
        <p>고정된 거실만 비교해요. 저장된 집·가구 편집·온라인 기능과 연결되지 않아요.</p>
        {live&&<p>렌더 통계: {live.drawCalls} 드로콜 · {Math.round(live.triangles).toLocaleString()} 삼각형 · DPR {dpr}. 집계 범위는 엔진마다 달라요.</p>}
      </details>
    </section>
    {(!ready||error)&&<div className="lab-loading" role={error?'alert':'status'}><p>{error||status}</p>{error&&<button onClick={()=>setRetry(n=>n+1)}>다시 불러오기</button>}</div>}
    {running&&<div className="lab-progress" role="status"><span>{status||'측정 준비 중…'}</span><progress max="100" value={progress}/></div>}
    {!running&&notice&&<div className="lab-notice" role="status">{notice}</div>}
    <MovementJoystick className="lab-stick" disabled={!ready||running} onChange={axis=>controller.current?.setMoveAxis(axis)}/>
    <p className="lab-help">{matchMedia('(pointer:coarse)').matches?'왼쪽으로 이동 · 오른쪽 드래그로 둘러보기':'드래그로 둘러보기 · WASD 이동 · 방향키로 시점 회전'}</p>
  </main>;
}
