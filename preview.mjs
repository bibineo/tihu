import os from 'node:os';
import path from 'node:path';
import assert from "node:assert/strict";
import { chromium } from 'playwright-core';
import { pathToFileURL } from 'node:url';
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader']});
try {
const page=await browser.newPage({viewport:{width:1360,height:800}});
const errors=[];
page.on('pageerror',e=>{console.log('ERROR',e);errors.push(e.message)});
await page.context().setOffline(true); page.on('console',m=>console.log(m.text().slice(0,1800)));
await page.goto(pathToFileURL(process.cwd()+'/index.html').href);
const check=async(name,ms=1000)=>{await page.waitForTimeout(ms);await page.screenshot({path:path.join(process.platform==='darwin'?'/private/tmp':os.tmpdir(),'sky-'+name+'.jpg'),quality:91})};
await check('menu');
if(process.argv.includes('sizes')){
  for(let [width,height] of [[900,900],[1280,720],[1024,768]]){
    await page.setViewportSize({width,height});await check('size'+width,450);
  }
  await page.setViewportSize({width:1360,height:800});
  await page.locator('#audio').click();
  assert.equal(await page.locator('#audio').getAttribute('aria-label'),'打开声音');
  await page.locator('#audio').click();
}
const wait=ms=>page.waitForTimeout(ms);
async function until(s){
  await page.waitForFunction(x=>+document.getElementById('distance').innerText>=x||document.body.dataset.mode==='over',s,{timeout:10000});
  assert.equal(await page.getAttribute('body','data-mode'),'playing','failed before '+s)
}
if(process.argv.includes('flight')){
  // Render the same game with a fixed random source to rehearse the first long jump.
  const {build}=await import('esbuild'),fs=await import('node:fs');
  const {outputFiles:[js]}=await build({stdin:{contents:fs.readFileSync('src/main.js','utf8').replaceAll('newRun(event)','newRun(event,random(5))')+'\nimport {random} from "./art";',resolveDir:process.cwd()+'/src'},bundle:true,minify:true,write:false,loader:{'.png':'dataurl'}});
  const html=fs.readFileSync('src/index.html','utf8').replace('/*STYLE*/',()=>fs.readFileSync('src/style.css','utf8')).replace('/*CODE*/',()=>js.text);
  await page.goto('about:blank');await page.setContent(html);await wait(550);
}
if(process.argv.includes('qa')||process.argv.includes('flight')){
  await page.locator('#start').click();
  await until(20);await page.keyboard.press('ArrowLeft');
  await until(38);
  await check('fence',0);
  await until(52);await page.keyboard.press('Space');
  await until(56);await check('jump',0);
  await until(64);await page.keyboard.press('ArrowRight');
  await until(70);await check('gap',0);
  await until(78);await page.keyboard.press('Space');
  await until(83);await page.keyboard.press('Space');
  await until(88);await check('flap',0);
  await until(99);await page.keyboard.press('Escape');
  await check('pause',250);
  assert.equal(await page.getAttribute('body','data-mode'),'paused');
  await page.locator('#again').click();
  if(process.argv.includes('flight')){
    await until(110);await page.keyboard.press('Space');await until(131);await page.keyboard.press('ArrowRight');
    await until(164);await check('rings',0);await until(179);await page.keyboard.press('Space');
    await until(187);await page.keyboard.press('Space');await until(191);await check('rings2',0);
    await until(204);console.log('Long jump passed');
  }
  await page.waitForSelector('body[data-mode=over]',{timeout:22000});
  await check('result');
  const points=Number(await page.innerText('#points'));
  assert(points>100);
  assert.equal(+await page.innerText('#coinResult')*10,points);
  assert.equal(+await page.innerText('#recordResult'),points);
  await page.locator('#again').click();await until(6);
  assert(+await page.innerText('#score')<points);
  if(!process.argv.includes('flight')){
  await page.reload();await wait(480);
  assert.equal(+await page.innerText('#homeBest'),points);
  console.log('Game flow and high score OK',points);}
}
if(process.argv.includes('play')){
await page.keyboard.press('Space');await check('play',2200);await check('play2',2600);
}
if(process.argv.includes('mobile')){await page.goto(pathToFileURL(process.cwd()+'/index.html').href);await page.reload();
await page.setViewportSize({width:390,height:844});await check('mobile');
await page.locator('#start').click();
await until(19);await page.locator('[data-step="-1"]').click();await until(28);await check('mobileplay',0);
await until(43);await check('mobileplay2',0);
await until(52);await page.locator('[data-step="0"]').click();await until(65);
console.log('Mobile buttons OK');

}
assert.deepEqual(errors,[]);
}finally{await browser.close()}
