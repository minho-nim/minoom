import {chromium} from '@playwright/test';
import assert from 'node:assert/strict';
import {mkdir,writeFile} from 'node:fs/promises';
const out=process.env.MINOOM_TEST_OUTPUT||'/workspace/scratch/minoom-ui-fit',label=process.env.MINOOM_FIT_LABEL||'after';await mkdir(out,{recursive:true});
const browser=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
const report=[];try{for(const touch of [false,true]){
 const context=await browser.newContext({viewport:{width:touch?400:1400,height:844},isMobile:touch,hasTouch:touch,deviceScaleFactor:touch?1:.5}),page=await context.newPage(),errors=[];
 page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
 await page.goto(process.env.MINOOM_TEST_URL||'http://127.0.0.1:4174/');await page.locator('.left-nav').waitFor();console.log('화면 준비',touch?'터치':'PC');await page.waitForFunction(async()=>{const url=performance.getEntriesByType('resource').map(e=>e.name).find(u=>u.includes('/@react-three_fiber.js'));if(!url)return false;const {_roots}=await import(url),s=_roots.get(document.querySelector('.scene-stage canvas'))?.store.getState();if(!s)return false;s.setFrameloop('demand');s.invalidate();return true;});
 for(const [width,height,visualHeight] of touch?[[400,844],[320,568],[844,390],[568,240],[844,390,240]]:[[1400,900]]){
  console.log('화면 검사',width,height);await page.setViewportSize({width,height});if(visualHeight)await page.evaluate(h=>{Object.defineProperty(visualViewport,'height',{configurable:true,get:()=>h});visualViewport.dispatchEvent(new Event('resize'));},visualHeight);const fitHeight=visualHeight||height;await page.waitForFunction(h=>Math.abs(document.querySelector('main').getBoundingClientRect().height-h)<2,fitHeight);
  const inspect=()=>page.evaluate(()=>{
   const selectors=['header','.left-nav','.life-footer',...(matchMedia('(pointer:coarse)').matches?['.joystick']:[])];
   const boxes=selectors.map(selector=>{const el=document.querySelector(selector),r=el.getBoundingClientRect();return {selector,x:r.x,y:r.y,right:r.right,bottom:r.bottom};});
   const overlap=[];for(let i=0;i<boxes.length;i++)for(let j=i+1;j<boxes.length;j++){const a=boxes[i],b=boxes[j];if(a.x<b.right&&a.right>b.x&&a.y<b.bottom&&a.bottom>b.y)overlap.push([a.selector,b.selector]);}
   return {boxes,overlap,overflow:document.documentElement.scrollWidth>innerWidth||scrollY!==0};
  });
  await page.locator('.interaction-target').evaluate(el=>{el.textContent='둘이 함께 고른 긴 이름의 라운지 소파 · 가까이에서 이용하기';});const result=await inspect();report.push({width,height,visualHeight,...result});await page.screenshot({path:`${out}/${label}-${width}x${height}${visualHeight?'-visual-'+visualHeight:''}.png`});
  if(label!=='before'){
   assert.equal(result.overflow,false);const buttons=await page.locator('.left-nav button').all();for(const button of buttons){const b=await button.boundingBox();assert(b.width>=44&&b.height>=44);}assert.deepEqual(result.overlap,[],JSON.stringify(result));for(const box of result.boxes)assert(box.x>=0&&box.y>=0&&box.right<=width&&box.bottom<=fitHeight,JSON.stringify(box));
   if(touch){console.log('조이스틱',width,height);const joy=page.locator('.joystick'),r=await joy.boundingBox();await page.mouse.move(r.x+r.width/2,r.y+r.height/2);await page.mouse.down();await page.mouse.move(r.x+r.width/2+40,r.y+r.height/2);assert.equal(await joy.getAttribute('data-active'),'true');const thumb=await joy.locator('.joystick-thumb').boundingBox();assert(thumb.x>=r.x&&thumb.x+thumb.width<=r.x+r.width+1);await page.evaluate(()=>window.dispatchEvent(new Event('minoom:input-reset')));await page.mouse.up();assert.equal(await joy.getAttribute('data-active'),'false');}
   console.log('설정 검사',width,height);await page.getByRole('button',{name:'설정',exact:true}).click();const dialog=page.getByRole('dialog',{name:'설정',exact:true});await dialog.waitFor();const rect=await dialog.boundingBox();assert(rect.y>=0&&rect.y+rect.height<=fitHeight+1);await dialog.getByRole('button',{name:'닫기',exact:true}).click();
  }
 }
 assert.deepEqual(errors,[]);await context.close();
}await writeFile(`${out}/${label}.json`,JSON.stringify(report,null,2));console.log(JSON.stringify(report));}finally{await browser.close();}
