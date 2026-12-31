export const TIME_KEY='minoom-home-time-v1';
export type HomeTime={mode:'real'|'manual';minutes:number};
export const defaultTime:HomeTime={mode:'real',minutes:720};
export function parseHomeTime(value:unknown):HomeTime{const v=value as HomeTime;if(!v||!['real','manual'].includes(v.mode)||!Number.isInteger(v.minutes)||v.minutes<0||v.minutes>=1440)throw Error('시간 설정을 읽지 못했어요. 다시 설정해주세요.');return {mode:v.mode,minutes:v.minutes};}
export function timeMinutes(setting:HomeTime,date=new Date()){return setting.mode==='manual'?setting.minutes:date.getHours()*60+date.getMinutes();}
export const formatTime=(minutes:number)=>`${String(Math.floor(minutes/60)).padStart(2,'0')}:${String(minutes%60).padStart(2,'0')}`;
export const timePeriod=(minutes:number)=>minutes<360||minutes>=1200?'밤':minutes<540?'아침':minutes<1020?'낮':'저녁';
const stops=[
 {m:0,ambient:.10,sky:.16,sun:.02,background:'#152332',sunColor:'#a9bedb',water:'#243e50',horizon:'#23384b',zenith:'#101e31',night:1},
 {m:300,ambient:.12,sky:.24,sun:.08,background:'#555e77',sunColor:'#dfae95',water:'#596c7e',horizon:'#c0a4a0',zenith:'#4d5d79',night:.85},
 {m:420,ambient:.24,sky:.8,sun:1.25,background:'#c4d5dc',sunColor:'#ffe0b9',water:'#93b3bb',horizon:'#e3d8c7',zenith:'#9ebed2',night:0},
 {m:720,ambient:.28,sky:1.05,sun:2.15,background:'#dce5e4',sunColor:'#fff4e3',water:'#89afb8',horizon:'#e0e9e6',zenith:'#a4c6d9',night:0},
 {m:1020,ambient:.25,sky:.84,sun:1.4,background:'#cfd3cf',sunColor:'#ffe0b3',water:'#a0b0b3',horizon:'#e7d3b8',zenith:'#a9bfcd',night:0},
 {m:1110,ambient:.20,sky:.5,sun:.6,background:'#a39caa',sunColor:'#ffb87a',water:'#968a9d',horizon:'#dcab96',zenith:'#6a7899',night:.35},
 {m:1200,ambient:.10,sky:.16,sun:.02,background:'#152332',sunColor:'#a9bedb',water:'#243e50',horizon:'#23384b',zenith:'#101e31',night:1},
 {m:1440,ambient:.10,sky:.16,sun:.02,background:'#152332',sunColor:'#a9bedb',water:'#243e50',horizon:'#23384b',zenith:'#101e31',night:1},
];
const color=(a:string,b:string,t:number)=>'#'+[1,3,5].map(i=>Math.round(parseInt(a.slice(i,i+2),16)*(1-t)+parseInt(b.slice(i,i+2),16)*t).toString(16).padStart(2,'0')).join('');
/** Local civil time, artistic light curve; not an astronomical sun or weather simulation. */
export function daylightAt(minutes:number){
 const m=Number.isFinite(minutes)?((minutes%1440)+1440)%1440:720,i=stops.findIndex(s=>s.m>m),a=stops[i-1],b=stops[i],t=(m-a.m)/(b.m-a.m),mix=(k:'ambient'|'sky'|'sun'|'night')=>a[k]+(b[k]-a[k])*t;
 return {ambient:mix('ambient'),sky:mix('sky'),sun:mix('sun'),night:mix('night'),background:color(a.background,b.background,t),sunColor:color(a.sunColor,b.sunColor,t),water:color(a.water,b.water,t),horizon:color(a.horizon,b.horizon,t),zenith:color(a.zenith,b.zenith,t),sunPosition:[-9,2+Math.max(0,Math.sin((m-360)/720*Math.PI))*6,Math.cos(m/1440*Math.PI*2)*5] as [number,number,number]};
}
