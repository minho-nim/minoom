import type {HomeData} from './domain';
import {useState} from 'react';
import {useHome} from './store';
import {brightnessLevels,effectiveRoomLighting,readRoomLighting,roomIds,roomNames,setAllRoomLights,setRoomLight,toggleRoomLight} from './roomLighting';
import './roomLighting.css';
export function RoomLightingControls(){const data=useHome(s=>s.data),[error,setError]=useState('');const rooms=effectiveRoomLighting(data);let corrupt=false;try{readRoomLighting(data)}catch{corrupt=true}
 function save(change:(data:HomeData)=>HomeData){try{if(!useHome.getState().update(change(useHome.getState().data))){const message=useHome.getState().error;useHome.getState().set({error:''});throw Error(message);}setError('')}catch(e){setError((e as Error).message)}}
 const any=roomIds.some(id=>rooms[id].on);
 return <section className="room-lighting" aria-labelledby="room-lighting-title"><h3 id="room-lighting-title">집 조명</h3><p>방마다 켜고 밝기를 조절해요. 거실과 주방은 함께 켜집니다.</p>
 {corrupt&&<p role="alert">조명 설정을 읽지 못했어요. 전체 켜기 또는 끄기로 다시 설정해주세요.</p>}
 {roomIds.map(id=><div className="room-light-row" key={id}><div><span>{roomNames[id]}</span><small>{rooms[id].on?'켜짐':'꺼짐'}</small></div><button disabled={corrupt} aria-label={`${roomNames[id]} 조명 ${rooms[id].on?'끄기':'켜기'}`} aria-pressed={rooms[id].on} onClick={()=>save(d=>toggleRoomLight(d,id))}>{rooms[id].on?'끄기':'켜기'}</button><label><span className="sr-only">{roomNames[id]} 밝기</span><select aria-label={`${roomNames[id]} 밝기`} disabled={corrupt||!rooms[id].on} value={rooms[id].brightness} onChange={e=>save(d=>setRoomLight(d,id,{brightness:Number(e.target.value)}))}>{brightnessLevels.map(value=><option value={value} key={value}>{Math.round(value*100)}%</option>)}</select></label></div>)}
 <div className="room-light-all"><button onClick={()=>save(d=>setAllRoomLights(d,!any))}>{any?'전체 끄기':'전체 켜기'}</button>{corrupt&&<button onClick={()=>save(d=>setAllRoomLights(d,true))}>전체 켜기로 초기화</button>}</div>
 {error&&<p role="alert">{error}</p>}</section>;
}
