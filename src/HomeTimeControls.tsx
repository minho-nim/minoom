import {useState} from 'react';
import {formatTime,timePeriod} from './homeTime';
import {useHomeMinutes,useTimeSetting} from './useHomeTime';
import './homeTime.css';
export function HomeTimeControls(){const minutes=useHomeMinutes(),{setting,save}=useTimeSetting(),[value,setValue]=useState(formatTime(minutes)),[error,setError]=useState('');
 const apply=(mode:'real'|'manual')=>{if(!/^\d{2}:\d{2}$/.test(value)){setError('시각을 입력해주세요.');return}const [h,m]=value.split(':').map(Number);if(h>23||m>59){setError('올바른 시각을 입력해주세요.');return}setError(save({mode,minutes:h*60+m})?'':'시간을 저장하지 못했어요. 이전 설정은 유지했어요. 다시 시도해주세요.');};
 return <section className="home-time" aria-labelledby="home-time-title"><h3 id="home-time-title">시간과 창밖</h3><p><time aria-label="집 시각">{formatTime(minutes)}</time> · {timePeriod(minutes)} · {setting.mode==='real'?'기기 시간':'직접 설정'}</p><button type="button" aria-pressed={setting.mode==='real'} onClick={()=>{setError(save({mode:'real',minutes:720})?'':'시간을 저장하지 못했어요. 다시 시도해주세요.')}}>실제 시간 사용</button><form onSubmit={e=>{e.preventDefault();apply('manual')}}><label>원하는 시각<input aria-label="원하는 시각" type="time" required value={value} onChange={e=>{setValue(e.target.value);setError('')}}/></label><button type="submit">시간 적용</button></form><div className="time-presets" role="group" aria-label="시각 고르기">{[['아침','07:00'],['낮','12:00'],['노을','18:30'],['밤','22:00']].map(([name,v])=><button key={v} type="button" onClick={()=>setValue(v)} aria-pressed={value===v}>{name}</button>)}</div><small>직접 설정한 시간은 멈춰 있어요. 이 기기에 저장됩니다.</small>{error&&<p role="alert">{error}</p>}</section>;
}
