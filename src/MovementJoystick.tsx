import {useEffect,useRef,useState} from 'react';
import {Move} from 'lucide-react';
import {VirtualJoystick} from './mobileInput';

/** One captured finger moves; another finger remains free to look around. */
export function MovementJoystick({onChange,disabled=false,className=''}:{onChange:(axis:[number,number])=>void;disabled?:boolean;className?:string}){
 const model=useRef(new VirtualJoystick()),element=useRef<HTMLDivElement>(null),pointer=useRef<number|null>(null);
 const callback=useRef(onChange);callback.current=onChange;
 const [axis,setAxis]=useState<[number,number]>([0,0]),[active,setActive]=useState(false);
 const reset=()=>{
  const id=pointer.current;pointer.current=null;model.current.end();
  if(id!==null&&element.current?.hasPointerCapture(id))element.current.releasePointerCapture(id);
  callback.current([0,0]);setAxis([0,0]);setActive(false);
 };
 useEffect(()=>{
  const hidden=()=>{if(document.hidden)reset();};
  window.addEventListener('blur',reset);window.addEventListener('minoom:input-reset',reset);document.addEventListener('visibilitychange',hidden);
  return()=>{window.removeEventListener('blur',reset);window.removeEventListener('minoom:input-reset',reset);document.removeEventListener('visibilitychange',hidden);reset();};
 },[]);
 useEffect(()=>{if(disabled)reset();},[disabled]);
 return <div ref={element} className={`joystick ${className}`} role="group" aria-label="이동 조이스틱" aria-disabled={disabled} data-active={active}
  onPointerDown={e=>{if(disabled||e.button!==0||!model.current.start(e.pointerId,e.clientX,e.clientY))return;e.preventDefault();e.stopPropagation();pointer.current=e.pointerId;e.currentTarget.setPointerCapture(e.pointerId);setActive(true);}}
  onPointerMove={e=>{if(disabled)return;const value=model.current.move(e.pointerId,e.clientX,e.clientY);if(value){e.preventDefault();e.stopPropagation();callback.current(value);setAxis(value);}}}
  onPointerUp={e=>{if(pointer.current===e.pointerId)reset();}}
  onPointerCancel={e=>{if(pointer.current===e.pointerId)reset();}}
  onLostPointerCapture={e=>{if(pointer.current===e.pointerId)reset();}}>
   <span className="joystick-thumb" style={{transform:`translate(calc(${axis[0]} * var(--joystick-travel,22px)),calc(${axis[1]} * var(--joystick-travel,22px)))`}}><Move size={18}/></span>
 </div>;
}
