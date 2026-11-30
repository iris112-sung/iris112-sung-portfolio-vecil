import { chromium, expect } from '@playwright/test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
const browser = await chromium.launch({channel:'chrome'});
const page = await browser.newPage();
const errors=[];
page.on('pageerror',e=>errors.push(e.message));
await fs.mkdir('test-results',{recursive:true});
const url=process.env.TEST_URL || 'http://127.0.0.1:5173/';
async function colors(buffer) {
 return page.evaluate(async data=>{const image=new Image();image.src=`data:image/png;base64,${data}`;await image.decode();const canvas=document.createElement('canvas');canvas.width=image.width;canvas.height=image.height;const ctx=canvas.getContext('2d');ctx.drawImage(image,0,0);const pixels=ctx.getImageData(0,0,canvas.width,canvas.height).data;const colors=new Set();for(let i=0;i<pixels.length;i+=80)colors.add(`${pixels[i]},${pixels[i+1]},${pixels[i+2]}`);return colors.size;},buffer.toString('base64'));
}
for(const [width,height] of [[1440,900],[390,844]]) {
 await page.setViewportSize({width,height});
 await page.goto(url);
 await page.locator('.page-loader').waitFor({state:'detached',timeout:15000});
 const marks=page.locator('.intro-brand-mark');
 await expect(marks).toHaveText(['Speaki','Run a B','Reply']);
 await expect(marks.first()).toHaveCSS('animation-iteration-count','infinite');
 await expect(page.locator('.intro-stage')).toHaveCSS('background-color','rgb(255, 255, 255)');
 await expect(page.locator('.intro-stage img')).toHaveCount(0);
 await expect(page.locator('.intro-statement')).toHaveCSS('opacity','0');
 const seek=ms=>marks.evaluateAll((elements,time)=>elements.forEach(element=>{
   for(const animation of element.getAnimations({subtree:true})){
     animation.pause();
     animation.currentTime=time;
   }
 }),ms);
 const opacities=()=>marks.evaluateAll(elements=>elements.map(el=>Number(getComputedStyle(el).opacity)));
 for(const [index,start] of [0,1900,3800].entries()){
   const mark=marks.nth(index);
   const word=mark.locator('.intro-brand-word');
   await expect(word).toHaveCSS('animation-name','brand-open');
   await seek(start+180);
   await expect(word).toHaveCSS('clip-path',/^inset\([1-9]/);
   await expect.poll(()=>mark.locator('.intro-brand-mask').evaluate(el=>getComputedStyle(el,'::after').animationName)).toBe('brand-rule');
   await seek(start+1750);
   await expect.poll(opacities).toEqual([0,1,2].map(i=>Number(i===index)));
   assert(await colors(await word.screenshot())>8,`Blank wordmark: ${await word.textContent()}`);
   assert(await word.evaluate(el=>el.getBoundingClientRect().left>=0 && el.getBoundingClientRect().right<=innerWidth),'Wordmark is clipped');
   await page.screenshot({path:`test-results/experience-logo-${index}-${width}.png`});
 }
 const isFading=opacity=>opacity>0 && opacity<1;
 await seek(2080);
 await expect.poll(async()=>(await opacities()).slice(0,2).every(isFading)).toBe(true);
 await seek(5880);
 await expect.poll(async()=>{
   const [speaki,run,reply]=await opacities();
   return isFading(speaki) && run===0 && isFading(reply);
 }).toBe(true);
 await seek(6600);
 await expect.poll(opacities).toEqual([1,0,0]);
 await expect(page.locator('header')).toHaveCSS('opacity','0');
 await expect(page.locator('header')).toHaveAttribute('inert','');
 await page.evaluate(()=>window.scrollTo({top:innerHeight*0.3,behavior:'instant'}));
 await page.waitForTimeout(150);
 const partial=await page.locator('header').evaluate(el=>({opacity:Number(getComputedStyle(el).opacity),filter:getComputedStyle(el).filter}));
 assert(partial.opacity>0 && partial.opacity<1,'Header should fade in progressively');
 assert(partial.filter.startsWith('blur(') && parseFloat(partial.filter.slice(5))>0,'Header should be blurred mid-reveal');
 await page.screenshot({path:`test-results/header-partial-${width}.png`});
 await page.evaluate(()=>window.scrollTo({top:innerHeight*0.75,behavior:'instant'}));
 await expect(page.locator('header')).toHaveCSS('opacity','1');
 await expect(page.locator('header')).toHaveCSS('filter','none');
 if(width>700){
   const nav=await page.locator('header nav').boundingBox();
   assert(Math.abs(nav.x+nav.width/2-width/2)<2,'Navigation is not centered');
 }else{
   await page.getByRole('button',{name:'Menu',exact:true}).click();
   await expect(page.locator('header nav')).toBeVisible();
   await page.screenshot({path:`test-results/navigation-${width}.png`});
   await page.getByRole('button',{name:'Menu',exact:true}).click();
 }
 await page.evaluate(()=>window.scrollTo({top:0,behavior:'instant'}));
 await expect(page.locator('header')).toHaveCSS('opacity','0');
 await expect(marks.first()).toHaveCSS('animation-play-state','running');
 assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
 await page.screenshot({path:`test-results/experience-intro-${width}.png`});
 await page.evaluate(()=>window.scrollTo({top:innerHeight*0.29,behavior:'instant'}));
 await expect.poll(()=>page.locator('.intro-glass-line').evaluateAll(lines=>{
   const [firstLine,secondLine]=lines.map(line=>new DOMMatrix(getComputedStyle(line).transform).m42);
   return firstLine>0 && firstLine<secondLine;
 })).toBe(true);
 await page.evaluate(()=>window.scrollTo({top:innerHeight*0.75,behavior:'instant'}));
 await expect(page.locator('.intro-statement')).toHaveCSS('opacity','1',{timeout:5000});
 await expect(page.locator('.intro-statement h1')).toContainText('더 깊이 이해하고,');
 await expect(page.locator('.intro-statement h1')).toContainText('더 빠르게 구현합니다.');
 await expect(page.locator('.intro-brand')).toHaveCSS('opacity','0');
 await expect(marks.first()).toHaveCSS('animation-play-state','paused');
 await expect(page.locator('#contact .contact-linkedin')).toHaveAttribute('href','https://www.linkedin.com/in/yunseong-bae-9a964b35b/');
 await page.screenshot({path:`test-results/experience-statement-${width}.png`});
 await page.locator('#projects').scrollIntoViewIfNeeded();
 await page.waitForTimeout(2500);
 assert(await colors(await page.locator('.flex-carousel canvas').screenshot())>60,'Blank carousel');
 await page.getByRole('tab',{name:'Reply',exact:true}).click();
 await expect(page.locator('#project-panel h3')).toHaveText('댓글의 의미를 지키는 AI');
 await page.getByRole('button',{name:'다음 프로젝트',exact:true}).click();
 await expect(page.locator('#project-panel h3')).toHaveText('모두를 위한 음성 주문');
 const speakiPromise=page.waitForEvent('popup');
 await page.locator('.project-detail-button').click();
 const speaki=await speakiPromise;
 await expect(speaki.locator('.case-hero h1')).toHaveText('Speaki.');
 await expect(speaki.locator('#case-build')).toContainText('Whisper 비교 실험');
 await expect(speaki.locator('.case-facts')).toContainText('2026.08');
 const capture=speaki.getByRole('link',{name:'실제 작업 화면'});
 await expect(capture).toHaveAttribute('href','./assets/projects/speaki-screen.webp');
 assert((await page.request.get(new URL(await capture.getAttribute('href'), speaki.url()).href)).ok(),'Missing project capture');
 await speaki.close();
 await page.locator('.flex-carousel').focus();
 await page.keyboard.press('ArrowLeft');
 await expect(page.locator('#project-panel h3')).toHaveText('댓글의 의미를 지키는 AI');
 const replyPromise=page.waitForEvent('popup');
 await page.getByRole('link',{name:'Reply 자세히 보기 (새 탭)',exact:true}).press('Enter');
 const reply=await replyPromise;
 await expect(reply.locator('.case-hero h1')).toHaveText('Reply.');
 await reply.close();
 await page.screenshot({path:`test-results/experience-projects-${width}.png`});
 await page.getByRole('button',{name:'EN',exact:true}).click();
 await expect(page.locator('#project-panel h3')).toHaveText('A more thoughtful comment section');
 await page.getByRole('button',{name:'KR',exact:true}).click();
 assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
 console.log(`PASS ${width}: three wordmarks and crossfade, staggered reveal, original capture, carousel, tabs, keyboard, project pages, languages`);
}
await page.emulateMedia({reducedMotion:'reduce'});
await page.goto(url);
await page.locator('.page-loader').waitFor({state:'detached'});
await expect(page.locator('.intro-experience')).toHaveClass(/is-reduced/);
for(const mark of await page.locator('.intro-brand-mark').all()){
 await expect(mark).toHaveCSS('animation-name','none');
 await expect(mark).toHaveCSS('opacity','1');
}
await expect(page.locator('.intro-statement h1')).toBeVisible();
await page.goto(`${url}#/reviews`);
await expect(page.locator('header')).toHaveCSS('opacity','1');
await expect(page.locator('header')).not.toHaveAttribute('inert','');
assert.deepEqual(errors,[]);
console.log('PASS: reduced motion and no runtime exceptions');
await browser.close();
