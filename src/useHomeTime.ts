import {useEffect,useState} from 'react';
import {create} from 'zustand';
import {TIME_KEY,defaultTime,parseHomeTime,timeMinutes,type HomeTime} from './homeTime';
function read(){try{const raw=localStorage.getItem(TIME_KEY);return raw?parseHomeTime(JSON.parse(raw)):defaultTime}catch{return defaultTime}}
export const useTimeSetting=create<{setting:HomeTime;save:(s:HomeTime)=>boolean}>(set=>({setting:read(),save:s=>{try{const next=parseHomeTime(s);localStorage.setItem(TIME_KEY,JSON.stringify(next));set({setting:next});return true}catch{return false}}}));
export function useHomeMinutes(){const setting=useTimeSetting(s=>s.setting),[now,setNow]=useState(()=>new Date());useEffect(()=>{if(setting.mode!=='real')return;const tick=()=>setNow(new Date()),visible=()=>{if(!document.hidden)tick()};tick();const id=setInterval(visible,60000);document.addEventListener('visibilitychange',visible);return()=>{clearInterval(id);document.removeEventListener('visibilitychange',visible)}},[setting.mode]);return timeMinutes(setting,now);}
