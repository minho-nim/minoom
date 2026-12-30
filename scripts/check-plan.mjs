/** Repeatable UI checks against a running local Vite preview. No deployment or backend writes. */
import {chromium} from '@playwright/test';
import assert from 'node:assert/strict';
import {mkdir,writeFile} from 'node:fs/promises';
const base=process.env.MINOOM_TEST_URL||'http://127.0.0.1:4173/';
const out=process.env.MINOOM_TEST_OUTPUT||'/workspace/scratch/minoom-plan';await mkdir(out,{recursive:true});
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium',headless:true,args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
const report=[];
const furniture=(page,id)=>page.locator(`.plan-furniture[data-placement-id="${id}"]`);
const pose=(page,id)=>furniture(page,id).evaluate(el=>{const m=el.ownerSVGElement.getScreenCTM().inverse().multiply(el.getScreenCTM());return {x:m.e,z:m.f};});
const world=(page,x,z)=>page.locator('.plan-canvas').evaluate((svg,{x,z})=>{const p=svg.createSVGPoint();p.x=x;p.y=z;const v=p.matrixTransform(svg.getScreenCTM());return {x:v.x,y:v.y};},{x,z});
async function open(page){await page.getByRole('button',{name:'조감도 보기',exact:true}).click({timeout:90000});await page.getByRole('button',{name:'평면도',exact:true}).click();await page.locator('.plan-canvas').waitFor();}
async function choose(page,id){await page.getByLabel('평면도 가구 선택').selectOption(id);await page.locator('.editor-tools').waitFor();}
async function click(page,name){
 const target=page.getByRole('button',{name,exact:true});
 if(!await target.isVisible())await page.locator('.placement-details>summary').click();
 await target.click();
 if(await page.locator('.placement-details[open]').count())await page.locator('.placement-details>summary').click();
}

async function drag(page,context,id,x,z,cancel=false){
 const before=await pose(page,id),start=await world(page,before.x,before.z),end=await world(page,x,z);
 if(page.viewportSize().width===400){
  const s=await context.newCDPSession(page);await s.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{id:1,...start}]});
  await s.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{id:1,...end}]});await s.send('Input.dispatchTouchEvent',{type:cancel?'touchCancel':'touchEnd',touchPoints:[]});await s.detach();
 }else{
  await page.mouse.move(start.x,start.y);await page.mouse.down();await page.mouse.move(end.x,end.y,{steps:8});
  if(cancel)await page.evaluate(()=>window.dispatchEvent(new Event('blur')));await page.mouse.up();
 }
 await page.waitForTimeout(80);
}
const storage=page=>page.evaluate(()=>localStorage.getItem('ongi-local-v1'));
const approx=(a,b)=>{assert(Math.abs(a.x-b.x)<.03,`${a.x} != ${b.x}`);assert(Math.abs(a.z-b.z)<.03,`${a.z} != ${b.z}`);};
try{
 for(const width of [1400,400]){
  const c=await browser.newContext({viewport:{width,height:900},isMobile:width===400,hasTouch:width===400,deviceScaleFactor:width===1400?.5:1}),p=await c.newPage(),errors=[],checks=[];
  p.on('pageerror',e=>errors.push(e.message));p.on('console',m=>{if(m.type()==='error')errors.push(m.text());});await p.goto(base);await open(p);
  await p.screenshot({path:`${out}/plan-${width}.png`});const original=await pose(p,'p8'),initialStorage=await storage(p);
  // First press selects, even if the finger moves before lifting. It must not move the chair.
  await drag(p,c,'p8',original.x-.8,original.z+.5);approx(await pose(p,'p8'),original);assert.equal(await storage(p),initialStorage);checks.push('첫 터치는 선택만');
  await click(p,'오른쪽으로 10cm 이동');approx(await pose(p,'p8'),{x:original.x+.1,z:original.z});
  await click(p,'취소');approx(await pose(p,'p8'),original);checks.push('10cm 이동·취소');
  await choose(p,'p8');await drag(p,c,'p8',2.5,-2.2);approx(await pose(p,'p8'),{x:2.5,z:-2.2});assert.equal(await storage(p),initialStorage);
  assert.equal(await p.getByRole('button',{name:'여기에 놓기',exact:true}).isEnabled(),true);await p.getByRole('button',{name:'여기에 놓기',exact:true}).click();
  const saved=await storage(p);approx(JSON.parse(saved).placements.find(v=>v.id==='p8'),{x:2.5,z:-2.2});checks.push('선택 가구 이동·확정 저장');
  await choose(p,'p8');await drag(p,c,'p8',0,-2.2);assert.equal(await furniture(p,'p8').getAttribute('data-valid'),'false');assert(await p.getByRole('button',{name:'여기에 놓기',exact:true}).isDisabled());assert.equal(await storage(p),saved);
  await p.screenshot({path:`${out}/collision-${width}.png`,animations:'disabled'});await p.getByLabel('평면도 가구 선택').selectOption('p0');assert.equal(await p.getByLabel('평면도 가구 선택').inputValue(),'p8');await click(p,'취소');checks.push('벽 충돌·확정 차단·미확정 선택 보호');
  await choose(p,'p8');await drag(p,c,'p8',3.7,-4.3);assert(await p.getByRole('button',{name:'여기에 놓기',exact:true}).isDisabled());await click(p,'취소');checks.push('다른 가구 충돌 차단');
  await choose(p,'p8');const beforeCancel=await pose(p,'p8');await drag(p,c,'p8',3,-2,true);approx(await pose(p,'p8'),beforeCancel);assert.equal(await storage(p),saved);checks.push('터치 취소 또는 포커스 이탈 복구');
  await click(p,'가구 가까이 보기');const vb=await p.locator('.plan-canvas').getAttribute('viewBox');assert(Number(vb.split(' ')[2])<13.4);
  await drag(p,c,'p8',2.7,-2);approx(await pose(p,'p8'),{x:2.7,z:-2});await click(p,'취소');approx(await pose(p,'p8'),{x:2.5,z:-2.2});checks.push('확대 상태 좌표 이동·취소');
  await p.getByRole('button',{name:'평면도 전체 보기',exact:true}).click();await p.getByRole('button',{name:'평면도 확대',exact:true}).click();const viewBefore=await p.locator('.plan-canvas').getAttribute('viewBox');const r=await p.locator('.plan-canvas').boundingBox();
  if(width===1400){await p.mouse.move(r.x+5,r.y+5);await p.mouse.down();await p.mouse.move(r.x+35,r.y+25,{steps:4});await p.mouse.up();assert.notEqual(await p.locator('.plan-canvas').getAttribute('viewBox'),viewBefore);}checks.push('확대·전체 보기·PC 화면 이동');
  await p.getByRole('button',{name:'평면도 전체 보기',exact:true}).click();await choose(p,'p8');await click(p,'오른쪽으로 10cm 이동');const previewPose=await pose(p,'p8');
  await p.getByRole('button',{name:'3D 보기',exact:true}).click();assert(Math.abs(Number(await p.getByLabel('x',{exact:true}).inputValue())-previewPose.x)<1e-5);await p.getByRole('button',{name:'평면도',exact:true}).click();approx(await pose(p,'p8'),previewPose);await click(p,'취소');checks.push('3D와 동일한 미리보기 좌표');
  if(width===400){
   await choose(p,'p8');const startPose=await pose(p,'p8'),a=await world(p,startPose.x,startPose.z),b=await world(p,startPose.x+.3,startPose.z+.1),session=await c.newCDPSession(p);
   await session.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{id:1,...a}]});await session.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{id:1,...b}]});
   await session.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{id:1,...b},{id:2,x:b.x+45,y:b.y+25}]});await session.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await session.detach();approx(await pose(p,'p8'),startPose);checks.push('두 손가락 간섭 시 이동 취소');
   await p.evaluate(()=>{window.__planRestoreStorage=Storage.prototype.setItem;Storage.prototype.setItem=function(){throw new DOMException('test quota','QuotaExceededError');};});
   await click(p,'오른쪽으로 10cm 이동');await p.getByRole('button',{name:'여기에 놓기',exact:true}).click();assert.equal(await furniture(p,'p8').getAttribute('data-selected'),'true');assert.equal(await storage(p),saved);await p.getByRole('alert').filter({hasText:'저장 공간'}).waitFor();
   await p.evaluate(()=>{Storage.prototype.setItem=window.__planRestoreStorage;delete window.__planRestoreStorage;});await p.getByRole('button',{name:'여기에 놓기',exact:true}).click();checks.push('저장 실패 시 편집 유지·재시도');
  }
  const last=JSON.parse(await storage(p)).placements.find(v=>v.id==='p8');await p.reload();await open(p);approx(await pose(p,'p8'),last);checks.push('새로고침 복원');
  await p.screenshot({path:`${out}/plan-final-${width}.png`});
  await p.evaluate(()=>{const d=JSON.parse(localStorage.getItem('ongi-local-v1'));const target=d.items.find(i=>i.id===d.placements.find(p=>p.id==='p8').itemId);target.name='VeryLongFurnitureName'.repeat(4).slice(0,80);localStorage.setItem('ongi-local-v1',JSON.stringify(d));});
  await p.reload();await open(p);await choose(p,'p8');assert(await p.locator('.editor-tools').evaluate(el=>el.scrollWidth<=el.clientWidth+1));await click(p,'취소');checks.push('긴 가구 이름 레이아웃');
  await p.evaluate(()=>{const d=JSON.parse(localStorage.getItem('ongi-local-v1'));d.placements=[];localStorage.setItem('ongi-local-v1',JSON.stringify(d));});await p.reload();await open(p);assert(await p.getByLabel('평면도 가구 선택').isDisabled());await p.getByRole('status').filter({hasText:'첫 가구'}).waitFor();
  await p.getByRole('button',{name:'인테리어 하기',exact:true}).click();await p.getByRole('button',{name:'가구 놓기',exact:true}).click();await p.locator('.catalog-card').first().click();await p.getByRole('button',{name:'집에 놓기',exact:true}).click();await p.getByRole('button',{name:'여기에 놓기',exact:true}).click();assert.equal(JSON.parse(await storage(p)).placements.length,1);checks.push('빈 평면도·새 가구 배치');
assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);assert.equal(await p.evaluate(()=>scrollY),0);assert.deepEqual(errors,[]);
  report.push({width,checks,errors,overflow:false,pageScroll:false});console.log('평면도 검증 통과',width,checks);await c.close();
 }
 await writeFile(`${out}/plan-browser-report.json`,JSON.stringify(report,null,2));
}finally{await browser.close();}
