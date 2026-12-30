import {useRenderProfile,ShadowUpdates} from './RenderQuality';
import {Component,useEffect,useLayoutEffect,useRef,useState,type ReactNode,type ComponentRef} from 'react';
import {Canvas,useThree} from '@react-three/fiber';
import {OrbitControls} from '@react-three/drei';
import {Vector3} from 'three';
import {Box,RotateCcw,RotateCw,ZoomIn,ZoomOut,X} from 'lucide-react';
import {FurnitureImage} from './FurnitureCollection';
import {FurnitureModel,type ModelStatus} from './FurnitureModel';
import {calibrationChanged,turnModel} from './modelCalibration';
import {modelDescription} from './catalog';
import type {Item} from './domain';
import './furniturePreview.css';
type ViewApi={zoom:(factor:number)=>void;turn:()=>void;reset:()=>void};
function ViewRig({size,api}:{size:Item['size'];api:React.RefObject<ViewApi|null>}){
 const controls=useRef<ComponentRef<typeof OrbitControls>>(null),{camera,invalidate}=useThree();
 useEffect(()=>{const c=controls.current;if(!c)return;const distance=Math.hypot(...size)*1.8,target=new Vector3(0,size[1]/2,0);c.target.copy(target);const reset=()=>{camera.position.copy(new Vector3(1,.75,1).normalize().multiplyScalar(distance).add(target));c.update();invalidate();};api.current={reset,zoom:factor=>{const delta=camera.position.clone().sub(c.target),d=Math.max(distance*.25,Math.min(distance*3,delta.length()*factor));camera.position.copy(delta.setLength(d).add(c.target));c.update();invalidate();},turn:()=>{camera.position.sub(c.target).applyAxisAngle(new Vector3(0,1,0),Math.PI/6).add(c.target);c.update();invalidate();}};reset();return()=>{api.current=null;};},[size[0],size[1],size[2],api,camera,invalidate]);
 return <OrbitControls ref={controls} makeDefault enablePan={false} enableDamping={false} minDistance={Math.hypot(...size)*.45} maxDistance={Math.hypot(...size)*5.4} maxPolarAngle={Math.PI/2-.03}/>;
}
function CanvasUnavailable({onStatus}:{onStatus:(s:ModelStatus)=>void}){useEffect(()=>onStatus('error'),[onStatus]);return <p>이 브라우저에서 3D 화면을 열 수 없어요.</p>;}
class CanvasBoundary extends Component<{children:ReactNode;onError:()=>void},{failed:boolean}>{state={failed:false};static getDerivedStateFromError(){return {failed:true};}componentDidCatch(){this.props.onError();}render(){return this.state.failed?<p>3D 화면을 열지 못했어요.</p>:this.props.children;}}
export function FurniturePreview({item,count,blocked,onApply,onClose}:{item:Item;count:number;blocked:boolean;onApply:(i:Item,place:boolean)=>void;onClose:()=>void}){
 const quality=useRenderProfile();
 const [draft,setDraft]=useState<Item>({...item,size:[...item.size]}),[values,setValues]=useState(item.size.map(n=>String(Number((n*100).toPrecision(15))))),[status,setStatus]=useState<ModelStatus>('loading'),[retry,setRetry]=useState(0),[error,setError]=useState('');
 const dialog=useRef<HTMLDialogElement>(null),api=useRef<ViewApi|null>(null),valid=values.every(v=>v.trim()!==''&&Number.isFinite(Number(v))&&Number(v)>=5&&Number(v)<=500),changed=calibrationChanged(item,draft)||values.some((v,i)=>!v.trim()||!Number.isFinite(Number(v))||Math.abs(Number(v)-draft.size[i]*100)>1e-6);
 useLayoutEffect(()=>{const node=dialog.current,opener=document.activeElement;if(node&&!node.open)node.showModal();node?.querySelector<HTMLButtonElement>('.preview-close')?.focus({preventScroll:true});return()=>{node?.close();if(opener instanceof HTMLElement&&opener.isConnected)opener.focus({preventScroll:true});};},[]);
 function close(){if(changed&&!confirm('크기·방향 보정을 저장하지 않고 닫을까요?'))return;onClose();}
 function changeSize(index:number,value:string){const next=values.map((v,i)=>i===index?value:v);setValues(next);setError('');if(next.every(v=>v.trim()!==''&&Number.isFinite(Number(v))&&Number(v)>=5&&Number(v)<=500))setDraft({...draft,size:next.map(v=>Number(v)/100) as Item['size']});}
 function turn(direction:1|-1){const next=turnModel(draft,direction);setDraft(next);setValues([values[2],values[1],values[0]]);setError('');}
 function apply(place:boolean){if(!valid||status!=='ready'||blocked)return;try{onApply(draft,place);}catch(e){setError(e instanceof Error?e.message:'저장하지 못했어요. 다시 시도해주세요.');}}
 function keys(e:React.KeyboardEvent){if(e.key!=='Tab')return;const nodes=[...(dialog.current?.querySelectorAll<HTMLElement>('button,input,[tabindex="0"]')||[])].filter(el=>!el.matches(':disabled')&&el.getClientRects().length);if(e.shiftKey&&document.activeElement===nodes[0]){e.preventDefault();nodes.at(-1)?.focus({preventScroll:true});}else if(!e.shiftKey&&document.activeElement===nodes.at(-1)){e.preventDefault();nodes[0]?.focus({preventScroll:true});}}
 return <dialog className="furniture-preview-dialog" ref={dialog} aria-labelledby="preview-title" onKeyDown={keys} onCancel={e=>{e.preventDefault();close();}} onClick={e=>{if(e.target===e.currentTarget)close();}}>
  <div className="preview-heading"><div><h2 id="preview-title">3D로 확인하기</h2><p>{item.name}</p></div><button className="preview-close" aria-label="미리보기 닫기" onClick={close}><X size={20}/></button></div>
  <div className="preview-body"><div className="preview-comparison"><section className="preview-photo"><h3>등록한 사진</h3><div><FurnitureImage path={item.photo} name={`${item.name} 원본 사진`}/></div><p>{item.photo?'원본 사진과 모델을 비교해보세요.':'등록한 사진이 없어요. 가구 정보에서 추가할 수 있어요.'}</p></section>
   <section className="preview-model"><h3>배치할 모델</h3><div className="preview-stage" aria-label="3D 가구 미리보기" data-model-status={status}>
    <CanvasBoundary key={retry} onError={()=>setStatus('error')}><Canvas key={retry} frameloop="demand" dpr={quality.dpr} shadows={quality.shadows} camera={{position:[3,2,3],near:.01,far:100,fov:45}} fallback={<CanvasUnavailable onStatus={setStatus}/> }>
     <color attach="background" args={['#eee8dd']}/><ShadowUpdates enabled={quality.shadows} size={512} revision={draft}/><ambientLight intensity={1.2}/><hemisphereLight args={['#fffaf1','#aa9a81',1.2]}/><directionalLight position={[-3,5,4]} intensity={2.5} castShadow shadow-mapSize={[512,512]}/><FurnitureModel i={draft} retry={retry} onStatus={setStatus} labels={false}/><mesh rotation={[-Math.PI/2,0,0]} position={[0,-.005,0]} receiveShadow><planeGeometry args={[30,30]}/><meshStandardMaterial color="#eee8dd" roughness={1}/></mesh><mesh position={[0,.02,draft.size[2]/2+.22]} rotation={[Math.PI/2,0,0]}><coneGeometry args={[.07,.18,3]}/><meshBasicMaterial color="#536542"/></mesh><ViewRig size={draft.size} api={api}/>
    </Canvas></CanvasBoundary></div>
    <div className="preview-view-tools" role="group" aria-label="미리보기 시점"><button aria-label="시점 돌리기" disabled={status!=='ready'} onClick={()=>api.current?.turn()}><RotateCw size={18}/></button><button aria-label="모델 확대" disabled={status!=='ready'} onClick={()=>api.current?.zoom(.8)}><ZoomIn size={18}/></button><button aria-label="모델 축소" disabled={status!=='ready'} onClick={()=>api.current?.zoom(1.25)}><ZoomOut size={18}/></button><button aria-label="시점 초기화" disabled={status!=='ready'} onClick={()=>api.current?.reset()}><Box size={18}/></button></div>
    <p className="preview-front-note">초록 삼각형이 앞쪽이에요.</p><p className="preview-model-note">{modelDescription(item)}</p>{status==='loading'&&<p role="status">모델 불러오는 중…</p>}{status==='error'&&<div role="alert"><p>모델을 불러오지 못했어요. 파일과 연결을 확인해주세요.</p><button onClick={()=>{setStatus('loading');setRetry(n=>n+1);}}>다시 불러오기</button></div>}
   </section></div>
   <section className="preview-calibration"><h3>크기·앞쪽 맞추기</h3><p>사진의 정면을 ‘앞쪽’에 맞추세요. 세 방향 크기를 따로 바꾸면 모델 비율이 달라질 수 있어요.</p><div className="preview-size">{values.map((v,n)=><label key={n}>{['너비','높이','깊이'][n]} (cm)<input type="number" inputMode="decimal" min="5" max="500" step="any" aria-label={`미리보기 ${['너비','높이','깊이'][n]} (cm)`} value={v} onChange={e=>changeSize(n,e.target.value)}/></label>)}</div><div className="preview-turn"><button disabled={!valid} onClick={()=>turn(-1)}><RotateCcw size={17}/>왼쪽 90°</button><button disabled={!valid} onClick={()=>turn(1)}><RotateCw size={17}/>오른쪽 90°</button><button onClick={()=>{setDraft({...item,size:[...item.size]});setValues(item.size.map(n=>String(Number((n*100).toPrecision(15)))));setError('');}}>보정 되돌리기</button></div><p>90°를 돌리면 너비와 깊이도 함께 바뀝니다.{count>0&&` 저장하면 이미 놓인 ${count}곳에도 적용돼요.`}</p></section>
  </div><div className="preview-footer">{!valid&&<p role="alert">크기는 5~500cm로 입력해주세요.</p>}{blocked&&<p role="status">편집하던 가구를 먼저 놓거나 취소해주세요.</p>}{error&&<p role="alert">{error}</p>}<div><button disabled={!valid||status!=='ready'||blocked||!changed} onClick={()=>apply(false)}>보정 저장</button><button className="preview-place" disabled={!valid||status!=='ready'||blocked} onClick={()=>apply(true)}>집에 놓기</button></div></div>
 </dialog>;
}
