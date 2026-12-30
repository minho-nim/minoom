// Requires a running Vite dev server for renderer-state inspection. Never deploys.
import {chromium} from '@playwright/test';import assert from 'node:assert/strict';import {mkdirSync,writeFileSync} from 'node:fs';
const base=process.env.MINOOM_TEST_URL||'http://127.0.0.1:3000/';
const out=process.env.MINOOM_TEST_OUTPUT||'/workspace/scratch/minoom-plan';
mkdirSync(out,{recursive:true});
const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium',headless:true,args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']}),report=[];
async function read(page,project=false){return page.evaluate(async project=>{
 const urls=performance.getEntriesByType('resource').map(e=>e.name),surl=urls.find(u=>/\/src\/store.ts(?:\?|$)/.test(u)),furl=urls.find(u=>u.includes('/@react-three_fiber.js'));
 const{useHome}=await import(surl),{_roots}=await import(furl),canvas=document.querySelector('canvas'),s=_roots.get(canvas).store.getState(),data=useHome.getState().data,p=data.placements.find(p=>p.id==='p8');
 s.camera.updateMatrixWorld(true);const v=s.camera.position.clone().set(p.x,.45,p.z).project(s.camera),r=canvas.getBoundingClientRect();
 return {data:JSON.stringify(data),selected:useHome.getState().selected,x:Number(document.querySelector('input[aria-label=x]')?.value),z:Number(document.querySelector('input[aria-label=z]')?.value),point:{x:r.left+(v.x+1)*r.width/2,y:r.top+(1-v.y)*r.height/2},enabled:s.controls?.enabled,moving:canvas.classList.contains('moving-furniture'),frame:s.gl.info.render.frame,frameloop:s.frameloop,renderer:{calls:s.gl.info.render.calls,triangles:s.gl.info.render.triangles,...s.gl.info.memory,dpr:s.viewport.dpr},camera:s.camera.position.toArray()};
 },project);}
async function stroke(p,c,width,a,cancel=false){
 const hidden=async()=>{if(!await p.locator('canvas').evaluate(e=>e.classList.contains('moving-furniture')))return;assert.equal(await p.locator('.editor-tools').evaluate(e=>getComputedStyle(e).visibility),'hidden');assert.equal(await p.locator('.placement-quick-tools').evaluate(e=>getComputedStyle(e).visibility),'hidden');};
 if(width===400){const s=await c.newCDPSession(p);await s.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{id:1,...a}]});await s.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{id:1,x:a.x+22,y:a.y+8}]});await hidden();await s.send('Input.dispatchTouchEvent',{type:cancel?'touchCancel':'touchEnd',touchPoints:[]});await s.detach();}
 else{await p.mouse.move(a.x,a.y);await p.mouse.down();await p.mouse.move(a.x+22,a.y+8,{steps:5});await hidden();if(cancel)await p.evaluate(()=>window.dispatchEvent(new Event('blur')));await p.mouse.up();}await p.waitForTimeout(200);
}
try{for(const width of [1400,400]){
 const c=await b.newContext({viewport:{width,height:900},deviceScaleFactor:width===1400?.5:1,isMobile:width===400,hasTouch:width===400}),p=await c.newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message));p.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
 await p.goto(base);await p.getByRole('button',{name:'조감도 보기',exact:true}).click({timeout:90000});await p.getByRole('button',{name:'인테리어 하기',exact:true}).click();await p.waitForTimeout(400);
 const before=await read(p);await stroke(p,c,width,before.point);const selected=await read(p);assert.equal(selected.selected,'p8');assert(Math.abs(selected.x-3.7)<1e-6&&Math.abs(selected.z+3.3)<1e-6);assert.equal(before.data,selected.data);assert.equal(selected.enabled,true);
 await p.getByRole('group',{name:'가구 바로 조작',exact:true}).waitFor();await p.screenshot({path:`${out}/quick-3d-${width}.png`,animations:'disabled'});
 await p.getByRole('button',{name:'가구 오른쪽으로 회전',exact:true}).click();assert(await p.getByRole('button',{name:'가구 복제',exact:true}).isDisabled());await p.getByRole('button',{name:'가구 왼쪽으로 회전',exact:true}).click();
 await p.getByRole('button',{name:'가구 복제',exact:true}).click();assert.equal((await read(p)).data,before.data);assert.equal(await p.getByRole('button',{name:'여기에 놓기',exact:true}).isEnabled(),true);await p.getByRole('button',{name:'가구 선택 취소',exact:true}).click();
 await stroke(p,c,width,(await read(p)).point);
 console.log('선택 후 가림 여부',width,await p.evaluate(a=>{const e=document.elementFromPoint(a.x,a.y);return {tag:e?.tagName,text:e?.textContent?.slice(0,80)};},selected.point));await p.locator('.placement-details>summary').click();await p.getByRole('button',{name:'가구 가까이 보기',exact:true}).click();await p.locator('.placement-details>summary').click();const focused=await read(p);
 await stroke(p,c,width,focused.point,true);const interrupted=await read(p);assert(Math.abs(interrupted.x-3.7)<1e-6&&Math.abs(interrupted.z+3.3)<1e-6);assert.equal(interrupted.enabled,true);assert.equal(interrupted.moving,false);
 await stroke(p,c,width,interrupted.point);const moved=await read(p);assert(Math.hypot(moved.x-3.7,moved.z+3.3)>.05);assert.equal(moved.data,before.data);await p.getByRole('button',{name:'가구 선택 취소',exact:true}).click();
 await p.getByRole('button',{name:'평면도',exact:true}).click();await p.waitForFunction(async()=>{const url=performance.getEntriesByType('resource').map(e=>e.name).find(u=>u.includes('/@react-three_fiber.js'));const{_roots}=await import(url);return _roots.get(document.querySelector('canvas')).store.getState().frameloop==='never';});
 // Let the already queued render/React commit finish before measuring a paused renderer.
 await p.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
 const frozen=await read(p);await p.getByRole('button',{name:'평면도 확대',exact:true}).click();await p.waitForTimeout(600);const after=await read(p);assert(Number.isFinite(frozen.frame));assert.equal(after.frame,frozen.frame);assert.equal(after.data,before.data);assert.deepEqual(errors,[]);
 report.push({width,firstSelectOnly:true,secondDragMoves:true,cancelRestores:true,orbitRestored:true,savedDataUnchanged:true,planPauses3D:true,quickToolsAndDuplicatePreview:true,toolsHideDuringDrag:true,renderer:moved.renderer,errors});console.log('3D 이동 검증 통과',width);await c.close();
}writeFileSync(`${out}/3d-browser-report.json`,JSON.stringify(report,null,2));}finally{await b.close();}
