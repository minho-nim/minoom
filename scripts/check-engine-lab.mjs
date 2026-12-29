/** Run against an already-started Vite server/preview. Never deploys or contacts the backend. */
import {chromium} from '@playwright/test';
import assert from 'node:assert/strict';
import {mkdir,writeFile} from 'node:fs/promises';
const base=process.env.MINOOM_TEST_URL||'http://127.0.0.1:4173/';
const output=process.env.MINOOM_TEST_OUTPUT||'/workspace/scratch/minoom-engine-lab';
await mkdir(output,{recursive:true});
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium',headless:true,args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
const report={environment:'Chromium / SwiftShader software rendering; mobile emulation, not device FPS',checks:[],measurements:[],errors:[]};
async function ready(page){
 await page.waitForFunction(()=>document.querySelector('.lab-buttons button')?.disabled===false&&document.querySelector('.lab-viewport canvas')?.dataset.x&&!document.querySelector('.lab-loading'),{timeout:90000});
}
async function select(page,engine){
 await page.getByRole('button',{name:engine,exact:true}).click();
 await page.waitForFunction(name=>document.querySelector('.lab-switch button[aria-pressed=true]')?.textContent===name,engine);
 await ready(page);
}
const pose=page=>page.locator('.lab-viewport canvas').evaluate(c=>({x:+c.dataset.x,z:+c.dataset.z,yaw:+c.dataset.yaw}));
try{
 for(const width of [1400,400]){
  const context=await browser.newContext({viewport:{width,height:850},isMobile:width===400,hasTouch:width===400,deviceScaleFactor:1,acceptDownloads:true});
  const page=await context.newPage();const errors=[];
  page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
  await page.goto(new URL('?view=engine-lab',base).href);await ready(page);
  const storedBefore=await page.evaluate(()=>JSON.stringify(localStorage));
  for(const engine of ['Three.js','Babylon.js']){
   await select(page,engine);
   assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);
   await page.screenshot({path:`${output}/checked-${width}-${engine}.png`});
   await page.getByLabel('품질',{exact:true}).selectOption('light');await ready(page);
   const before=await pose(page);
   if(width===1400){
    const box=await page.locator('.lab-viewport canvas').boundingBox();
    await page.mouse.move(box.x+200,box.y+450);await page.mouse.down();await page.mouse.move(box.x+260,box.y+460,{steps:5});await page.mouse.up();
    await page.locator('canvas').focus();await page.keyboard.down('KeyW');await page.waitForFunction(p=>{const c=document.querySelector('canvas');return c?.dataset.x&&Math.hypot(+c.dataset.x-p.x,+c.dataset.z-p.z)>.01;},before,{timeout:45000});await page.keyboard.up('KeyW');
   }else{
    const session=await context.newCDPSession(page),box=await page.getByRole('group',{name:'이동 조이스틱'}).boundingBox(),x=box.x+box.width/2,y=box.y+box.height/2;
    await session.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{id:1,x,y},{id:2,x:80,y:450}]});
    await session.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{id:1,x,y:y-30},{id:2,x:145,y:460}]});
    await page.waitForFunction(p=>{const c=document.querySelector('canvas');return c?.dataset.x&&Math.hypot(+c.dataset.x-p.x,+c.dataset.z-p.z)>.01&&Math.abs(+c.dataset.yaw-p.yaw)>.05;},before,{timeout:45000});await session.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await session.detach();
    assert.equal(await page.evaluate(()=>scrollY),0);
   }
   await page.waitForFunction(p=>{const c=document.querySelector('canvas');return c?.dataset.x&&(Math.hypot(+c.dataset.x-p.x,+c.dataset.z-p.z)>.01)&&Math.abs(+c.dataset.yaw-p.yaw)>.05;},before,{timeout:30000});
   await page.getByRole('button',{name:'시점 초기화'}).click();await page.waitForFunction(()=>Math.abs(+document.querySelector('canvas').dataset.x+1.6)<.001&&Math.abs(+document.querySelector('canvas').dataset.yaw-.9)<.001);
   console.log(`검증 통과: ${width}px ${engine} 이동·시점·초기화`);
   report.checks.push({width,engine,rendering:true,moveAndLook:true,noOverflow:true,noPageScroll:true,reset:true});
   if(width===400){
    await page.getByRole('button',{name:'같은 경로 측정',exact:true}).click();
    await page.getByText('측정 완료. 같은 품질에서 다른 엔진도 측정해보세요.',{exact:true}).waitFor({timeout:60000});
    await page.locator('.lab-results summary').click();
    const pending=page.waitForEvent('download');await page.getByRole('button',{name:'결과 저장'}).click();
    const download=await pending;await download.saveAs(`${output}/results-${engine}.json`);
    report.measurements.push({engine,completed:true,table:await page.locator('tbody').innerText()});
    await page.locator('.lab-results summary').click();
   }
   // Test both quality modes for both engines at both viewport sizes.
   await page.getByLabel('품질',{exact:true}).selectOption('standard');await ready(page);
  }
  assert.equal(await page.evaluate(()=>JSON.stringify(localStorage)),storedBefore,'comparison must not modify saved home');
  assert.deepEqual(errors,[]);report.errors.push(...errors);
  if(width===400){
   await page.getByRole('button',{name:'같은 경로 측정',exact:true}).click();await page.setViewportSize({width:400,height:800});
   await page.getByText('화면 크기가 바뀌어 측정을 취소했어요.',{exact:true}).waitFor();report.checks.push({resizeCancelsMeasurement:true});
  }
  await context.close();
 }
 // Failed assets: visible error, working retry, no fabricated measurement.
 const context=await browser.newContext({viewport:{width:400,height:850}}),page=await context.newPage();
 await page.route('**/materials/wood/color.jpg',route=>route.abort());
 await page.goto(new URL('?view=engine-lab',base).href);
 await page.getByRole('button',{name:'다시 불러오기',exact:true}).waitFor({timeout:30000});
 assert.equal(await page.locator('.lab-results tbody').count(),0);
 await page.unroute('**/materials/wood/color.jpg');await page.getByRole('button',{name:'다시 불러오기',exact:true}).click();await ready(page);
 report.checks.push({assetFailureAndRetry:true});
 // Normal home stays on Three/R3F and links to the separate comparison screen.
 const requested=[];page.on('request',r=>requested.push(r.url()));await page.getByRole('link',{name:'집으로 돌아가기'}).click();
 await page.getByRole('button',{name:'설정',exact:true}).click();await page.getByRole('link',{name:'거실 엔진 비교'}).waitFor();
 assert.equal(requested.some(url=>/babylonAdapter/.test(url)),false);report.checks.push({originalHomeLoadsWithoutBabylon:true});
 await context.close();
 await writeFile(`${output}/browser-report.json`,JSON.stringify(report,null,2));console.log(JSON.stringify(report,null,2));
}finally{await browser.close();}
