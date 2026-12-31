import {useEffect,useState} from 'react';
import type {Placement} from './domain';
import {rotatePlacement} from './placementEditing';
import './rotationControls.css';
export function RotationControls({current,onChange}:{current:Placement;onChange:(p:Placement)=>void}){
 const degrees=Math.round(Math.atan2(Math.sin(current.rotation),Math.cos(current.rotation))*1800/Math.PI)/10;
 const [value,setValue]=useState(String(degrees)),[error,setError]=useState('');
 useEffect(()=>{setValue(String(degrees));setError('')},[current.id,degrees]);
 const change=(n:number)=>onChange(rotatePlacement(current,n*Math.PI/180-current.rotation));
 return <div className="free-rotation"><label htmlFor="furniture-angle">회전 <output>{degrees}°</output></label><input id="furniture-angle" aria-label="가구 회전 각도" type="range" min="-180" max="180" step="1" value={degrees} onChange={e=>change(Number(e.target.value))}/><form onSubmit={e=>{e.preventDefault();const n=Number(value);if(!value.trim()||!Number.isFinite(n)||n<-360||n>360){setError('-360~360° 사이로 입력해주세요.');return}change(n);setError('')}}><label><span className="sr-only">회전 각도 직접 입력</span><input aria-label="회전 각도 직접 입력" inputMode="decimal" type="text" value={value} onChange={e=>{setValue(e.target.value);setError('')}}/>°</label><button type="submit">각도 적용</button></form>{error&&<p role="alert">{error}</p>}<small>각도 조절 후 ‘여기에 놓기’를 눌러 저장해요.</small></div>;
}
