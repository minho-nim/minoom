/** Real UI input for the compact tray, anchored pinch, snap and saved placement history. */
import {chromium} from '@playwright/test';
import assert from 'node:assert/strict';
import {mkdir,writeFile} from 'node:fs/promises';
const base=process.env.MINOOM_TEST_URL||'http://127.0.0.1:4173/',out=process.env.MINOOM_TEST_OUTPUT||'/workspace/scratch/minoom-013';await mkdir(out,{recursive:true});
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium',headless:true,args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
const report=[];
const item=p=>p.locator('.plan-furniture[data-placement-id="p8"]');
const pose=p=>item(p).evaluate(el=>{const m=el.ownerSVGElement.getScreenCTM().inverse().multiply(el.getScreenCTM());return {x:m.e,z:m.f};});
const world=(p,x,z)=>p.locator('.plan-canvas').evaluate((svg,{x,z})=>{const q=svg.createSVGPoint();q.x=x;q.y=z;const v=q.matrixTransform(svg.getScreenCTM());return {x:v.x,y:v.y};},{x,z});
const local=(p,x,y)=>p.locator('.plan-canvas').evaluate((svg,{x,y})=>{const q=svg.createSVGPoint();q.x=x;q.y=y;const v=q.matrixTransform(svg.getScreenCTM().inverse());return {x:v.x,z:v.y};},{x,y});
const near=(a,b)=>{assert(Math.abs(a.x-b.x)<.03,`${a.x} != ${b.x}`);assert(Math.abs(a.z-b.z)<.03,`${a.z} != ${b.z}`);};
const saved=p=>p.evaluate(()=>JSON.parse(localStorage.getItem('ongi-local-v1')||'null'));
async function open(p){await p.getByRole('button',{name:'조감도 보기',exact:true}).click({timeout:90000});await p.getByRole('button',{name:'평면도',exact:true}).click();await p.locator('.plan-canvas').waitFor();}
const choose=p=>p.getByLabel('평면도 가구 선택').selectOption('p8');
async function nudge(p){await p.locator('.placement-details>summary').click();await p.getByRole('button',{name:'왼쪽으로 10cm 이동',exact:true}).click();await p.locator('.placement-details>summary').click();}
async function drag(p,c,width,x,z,during){const q=await pose(p),a=await world(p,q.x,q.z),b=await world(p,x,z);
 if(width===400){const s=await c.newCDPSession(p);await s.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{id:1,...a}]});await s.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{id:1,...b}]});await p.waitForTimeout(80);if(during)await during();await s.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await s.detach();}
 else{await p.mouse.move(a.x,a.y);await p.mouse.down();await p.mouse.move(b.x,b.y,{steps:6});await p.waitForTimeout(80);if(during)await during();await p.mouse.up();}await p.waitForTimeout(80);
}
try{
 for(const width of [1400,400]){
  const c=await browser.newContext({viewport:{width,height:900},deviceScaleFactor:width===1400?.5:1,isMobile:width===400,hasTouch:width===400}),p=await c.newPage(),errors=[],checks=[];
  p.on('pageerror',e=>errors.push(e.message));p.on('console',m=>{if(m.type()==='error')errors.push(m.text());});await p.goto(base);await open(p);await choose(p);
  assert.equal(await p.locator('.placement-details').getAttribute('open'),null);assert((await p.locator('.editor-tools').boundingBox()).height<215);assert((await p.locator('.plan-surface').boundingBox()).height>300);
  await p.screenshot({path:`${out}/compact-${width}.png`,animations:'disabled'});checks.push('작은 기본 트레이·집 표시 영역');
  // Keyboard can open details, rotate, cancel selection and select a furniture symbol again.
  await p.locator('.placement-details>summary').focus();await p.keyboard.press('Enter');assert.notEqual(await p.locator('.placement-details').getAttribute('open'),null);
  await p.getByRole('button',{name:'오른쪽으로 45도 회전',exact:true}).focus();await p.keyboard.press('Enter');await p.getByRole('button',{name:'가구 선택 취소',exact:true}).click();await item(p).focus();await p.keyboard.press('Enter');assert.equal(await item(p).getAttribute('data-selected'),'true');checks.push('키보드 선택·접기·회전·취소');
  const original=await pose(p),initialSaved=await saved(p);const vb0=(await p.locator('.plan-canvas').getAttribute('viewBox')).split(' ').map(Number),r=await p.locator('.plan-canvas').boundingBox(),cx=r.x+r.width/2,cy=r.y+r.height/2;
  if(width===400){
   const s=await c.newCDPSession(p),mid={x:cx,y:cy+20},before=await local(p,mid.x,mid.y);
   await s.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{id:1,x:cx-40,y:mid.y},{id:2,x:cx+40,y:mid.y}]});
   for(let k=1;k<=5;k++)await s.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{id:1,x:cx-40-k*8,y:mid.y},{id:2,x:cx+40+k*8,y:mid.y}]});
   await s.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[{id:1,x:cx-80,y:mid.y}]});
   const pinched=(await p.locator('.plan-canvas').getAttribute('viewBox')).split(' ').map(Number);assert(pinched[2]<vb0[2]*.65);near(await local(p,mid.x,mid.y),before);
   const frozen=await p.locator('.plan-canvas').getAttribute('viewBox');await s.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{id:1,x:cx-100,y:mid.y+20}]});assert.equal(await p.locator('.plan-canvas').getAttribute('viewBox'),frozen);await s.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await s.detach();near(await pose(p),original);assert.deepEqual(await saved(p),initialSaved);checks.push('실제 두 손가락 확대·중점 고정·남은 손가락 간섭 차단');
  }else{
   const before=await local(p,cx+40,cy+20);await p.mouse.move(cx+40,cy+20);await p.mouse.wheel(0,-160);await p.waitForTimeout(100);assert(Number((await p.locator('.plan-canvas').getAttribute('viewBox')).split(' ')[2])<vb0[2]);near(await local(p,cx+40,cy+20),before);checks.push('커서 기준 휠 확대');
  }
  await p.getByRole('button',{name:'평면도 전체 보기',exact:true}).click();
  await drag(p,c,width,5.6,-2,async()=>{assert(await p.locator('.plan-guide').count()>0);assert.equal(await item(p).getAttribute('data-valid'),'true');});near(await pose(p),{x:5.605,z:-2});assert.deepEqual(await saved(p),initialSaved);checks.push('벽 맞춤·정렬선·미확정 저장 보호');
  await p.getByRole('button',{name:'자동 맞춤',exact:true}).click();await drag(p,c,width,5.6,-2,async()=>assert.equal(await p.locator('.plan-guide').count(),0));near(await pose(p),{x:5.6,z:-2});await p.getByRole('button',{name:'여기에 놓기',exact:true}).click();const afterSnap=await saved(p);
  await p.getByRole('button',{name:'배치 실행 취소',exact:true}).click();near(await pose(p),original);await p.getByRole('button',{name:'배치 다시 실행',exact:true}).click();near(await pose(p),{x:5.6,z:-2});assert.deepEqual(await saved(p),afterSnap);checks.push('맞춤 끄기·저장 실행 취소·다시 실행');
  await choose(p);await p.locator('.placement-details>summary').click();await p.getByRole('button',{name:'배치 삭제',exact:true}).click();assert.equal(await item(p).count(),0);await p.getByRole('button',{name:'배치 실행 취소',exact:true}).click();assert.equal(await item(p).count(),1);checks.push('삭제 되돌리기');
  await choose(p);await nudge(p);await p.getByRole('button',{name:'여기에 놓기',exact:true}).click();assert(await p.getByRole('button',{name:'배치 다시 실행',exact:true}).isDisabled());
  const beforeQuota=await saved(p);await p.evaluate(()=>{window.__storage=Storage.prototype.setItem;Storage.prototype.setItem=()=>{throw new DOMException('quota','QuotaExceededError');};});await p.getByRole('button',{name:'배치 실행 취소',exact:true}).click();assert.deepEqual(await saved(p),beforeQuota);assert(await p.getByRole('button',{name:'배치 실행 취소',exact:true}).isEnabled());
  await p.evaluate(()=>{Storage.prototype.setItem=window.__storage;delete window.__storage;});await p.getByRole('button',{name:'배치 실행 취소',exact:true}).click();near(await pose(p),{x:5.6,z:-2});checks.push('새 변경 후 다시 실행 초기화·실행 취소 저장 실패 재시도');
  await p.reload();await open(p);near(await pose(p),{x:5.6,z:-2});assert(await p.getByRole('button',{name:'배치 실행 취소',exact:true}).isDisabled());checks.push('저장 복원·세션 기록 초기화');
  // Verify the compact tray and independent scrolling on small portrait/tablet/landscape sizes.
  const layouts=[];for(const size of [{width:320,height:740},{width:768,height:1024},{width:844,height:390}]){
   await p.setViewportSize(size);await choose(p);await p.waitForTimeout(100);assert(await p.locator('.editor-tools').evaluate(e=>e.scrollWidth<=e.clientWidth+1));assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth&&scrollY===0));await p.screenshot({path:`${out}/responsive-${width}-${size.width}x${size.height}.png`,animations:'disabled'});layouts.push({...size,toolHeight:(await p.locator('.editor-tools').boundingBox()).height});await p.getByRole('button',{name:'가구 선택 취소',exact:true}).click();
  }
  assert.deepEqual(errors,[]);report.push({width,checks,layouts,errors});console.log('평면도 사용성 검증 통과',width,checks);await c.close();
 }
 await writeFile(`${out}/usability-report.json`,JSON.stringify(report,null,2));
}finally{await browser.close();}
