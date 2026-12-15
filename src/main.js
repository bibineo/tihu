import * as T from 'three';
import {scene,renderScene,narrow} from './scene';
import {V,mesh,glowTexture,lerp,clamp} from './art';
import {createRider, menuWheelSpeed} from './rider';
import {landscape} from './islands';
import {angle,grade,path,laneX,trimPath,resetPath} from './course';
import {createBridge} from './bridge';
import {newRun} from './game';
import {music,mute,sound,wake} from './audio';
import {applyInput, seededRandom, TICK_SECONDS, MAX_INPUTS} from './replay';
import {beginRankedRun, chooseStartMode, clearUploadStatus, saveRankedRun} from './online';
import {t, formatNumber, onLanguageChange} from './i18n';

const $=id=>document.getElementById(id),body=document.body;
const read=key=>{try{return Number(localStorage.getItem(key))||0}catch{return 0}};
const write=(key,n)=>{try{localStorage.setItem(key,n)}catch{}};
const bestKey='pelicanSkyride.best.v1',muteKey='pelicanSkyride.silent';
let best=read(bestKey),silent=!!read(muteKey),mode='menu',previousBest=best;
let elapsed=0,clock=0,spin=0,death=0,bank=0,air=0,flash=0,flap=0,impact=0,viewX=0,lastTime=performance.now();
const rider=createRider(scene),islands=landscape(scene),bridge=createBridge(scene);
const shadow=mesh(scene,new T.PlaneGeometry(2.44,4.56),new T.MeshBasicMaterial({color:0x2a1210,map:glowTexture(),transparent:true,depthWrite:false,opacity:.46}));
shadow.castShadow=shadow.receiveShadow=false;
// Peripheral streaks stay out of the centre so the landing area remains legible.
const winds=new T.BufferGeometry(),streaks=new Float32Array(36*6),vectors=[];
for(let k=0;k<36;k++){
  const a=k*2.4,r=3.42+k%7*.398;
  vectors.push([Math.cos(a)*r,Math.sin(a)*r,k*11.57]);
}
winds.setAttribute('position',new T.BufferAttribute(streaks,3));
const gusts=new T.LineSegments(winds,new T.LineBasicMaterial({color:0xfffdea,transparent:true,depthWrite:false,blending:T.AdditiveBlending}));
scene.add(gusts);gusts.frustumCulled=false;
let chime=0;
function breeze(s,x,y,v,t){
  const force=clamp((v-16)*.049+y*.099+chime,0,1);
  gusts.visible=force>.02&&mode==='playing';
  if(!gusts.visible)return;
  gusts.position.set(...path(s,x,2.49+y*.81));gusts.rotation.order='YXZ';gusts.rotation.set(grade(s),angle(s),0);
  gusts.material.opacity=force*.34;
  for(let i=0;i<vectors.length;i++){
    let [a,b,c]=vectors[i],z=(s+t*10+c)%15-10;
    streaks.set([a,b,z,a,b,z+1.5+force*1.26],6*i);
  }
  winds.attributes.position.needsUpdate=true;
}
const pool=[];
const particleMat=new T.SpriteMaterial({map:glowTexture(true),color:0xffe051,blending:T.AdditiveBlending,depthWrite:false});
function burst(pos){
  for(let j=0;j<10;j++){
    let bit=pool.find(p=>p.age>.48);
    if(!bit){let sprite=new T.Sprite(particleMat);scene.add(sprite);bit={sprite};pool.push(bit)}
    bit.age=0;bit.sprite.position.copy(pos);bit.vel=V((Math.random()-.5)*6,Math.random()*6,(Math.random()-.5)*6);bit.sprite.visible=true
  }
}
function updateParticles(dt){
  for(let bit of pool){
    bit.age+=dt;
    if(bit.age>.48){bit.sprite.visible=false;continue}
    bit.vel.y-=9*dt;bit.sprite.position.addScaledVector(bit.vel,dt);
    bit.sprite.scale.setScalar(.586*(1-bit.age/.48))
  }
}
function change(state){
  mode=body.dataset.mode=state;
  if(state!=='playing')music(false,0,0);
  document.activeElement?.blur();
}
function setText(id,v){if($(id).textContent!==String(v))$(id).textContent=v}
function updateHUD(){
  const p=run.player;
  setText('total',p.coins);setText('score',p.coins*10);setText('distance',Math.floor(p.distance));
  setText('top',Math.max(p.coins*10,best));
}
function save(){
  const score=run.player.coins*10;best=Math.max(best,read(bestKey));
  if(score>best){best=score;write(bestKey,best)}
  setText('homeBest',best)
}
function event(kind,coin){
  const p=run.player;
  sound(kind,p.coins);
  if(kind==='coin'){
    flash=.54;burst(V(...path(coin.s,laneX(coin.lane),coin.h)));
    if(p.coins*10>best)save()
  }else if(kind==='land')impact=1;
  else if(kind==='jump'||kind==='flap')flap=1;
  else if(kind==='end'){
    save();
    saveRankedRun(attempt, ticks);
    death=0;
    change('crash');
  }
}
let run=newRun(event);
let attempt=null, ticks=0, remaining=0, starting=false;
function reset(nextAttempt=null){
  resetPath();islands.reset();bridge.reset();
  attempt=nextAttempt;
  ticks=remaining=0;
  clearUploadStatus();
  run=attempt?.id ? newRun(event,seededRandom(attempt.seed)) : newRun(event);
  previousBest=best=Math.max(read(bestKey),best);
  death=elapsed=bank=air=flash=flap=impact=viewX=chime=0;
  for(let bit of pool){bit.age=1;bit.sprite.visible=false}
  updateHUD();setText('homeBest',best)
}
async function start(){
  if(starting||!['menu','over'].includes(mode))return;
  wake();
  starting=true;
  const originalMode=mode;
  const button=$(mode==='over'?'again':'start');
  button.disabled=true;
  try {
    const choice=originalMode==='menu'?await chooseStartMode():'ranked';
    if(choice==='cancel')return;
    const nextAttempt=choice==='offline'?null:await beginRankedRun();
    if(mode!==originalMode||$('board').open)return;
    reset(nextAttempt);
    change('playing');
    sound('begin');
    lastTime=performance.now();
  } finally {
    starting=false;
    button.disabled=false;
  }
}
function renderResult(paused){
  const p=run.player,record=best>previousBest;
  const cause={gap:'fell',tower:'hitTower',fence:'hitFence'};
  setText('label',t(paused?'paused':record?'record':'rideEnded'));
  setText('detail',paused?t('currentScore',{score:formatNumber(p.coins*10)}):t(cause[p.reason]));
  setText('points',p.coins*10);setText('coinResult',p.coins);setText('lengthResult',Math.floor(p.distance));setText('recordResult',best);
  $('again').querySelector('span').textContent=t(paused?'continue':'replay');
}
function modal(paused){
  renderResult(paused);
  change(paused?'paused':'over');
  if(!paused&&best>previousBest)sound('best');
}
function pause(){if(mode==='playing'){sound('select');modal(true)}}
function resume(){if(mode==='paused'){wake();sound('select');lastTime=performance.now();change('playing')}}
function command(dir){
  if(mode!=='playing')return;
  if(attempt?.inputs&&attempt.inputs.length<=MAX_INPUTS)attempt.inputs.push([ticks,dir]);
  applyInput(run,dir);
}
function soundButton(){
  mute(silent);$('audio').querySelector('use').setAttribute('href',silent?'#silent':'#sound');
  $('audio').ariaLabel=$('audio').title=t(silent?'soundOn':'soundOff')
}
$('audio').onclick=()=>{wake();silent=!silent;soundButton();write(muteKey,+silent);sound('select')};
$('start').onclick=start;
$('back').onclick=()=>{save();reset();change('menu');sound('select')};
$('again').onclick=()=>mode==='paused'?resume():start();
$('pauseButton').onclick=pause;
const full=$('fullscreen');
if(!document.fullscreenEnabled)full.style.display='none';
full.onclick=async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}catch{full.style.display='none'}};
document.onfullscreenchange=()=>{
  full.querySelector('use').setAttribute('href',document.fullscreenElement?'#exit':'#full');
  full.ariaLabel=full.title=t(document.fullscreenElement?'exitFullscreen':'fullscreen')
};
document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()});
window.addEventListener('blur',pause);
window.addEventListener('keydown',e=>{
  if(e.ctrlKey||e.metaKey||e.altKey||$('board').open||$('startPrompt').open||e.target===$('language'))return;
  if(e.target instanceof HTMLButtonElement&&['Space','Enter'].includes(e.code)&&e.target.matches(':focus-visible'))return;
  if(['ArrowUp','ArrowLeft','ArrowRight','Space','Enter','Escape','KeyA','KeyD','KeyW','KeyP'].includes(e.code))e.preventDefault();
  if(e.repeat)return;
  if(['Escape','KeyP'].includes(e.code)){mode==='paused'?resume():pause();return}
  if(['Space','Enter'].includes(e.code)&&mode!=='playing'){mode==='paused'?resume():start();return}
  if(['ArrowUp','Space','KeyW'].includes(e.code))command(0);
  else if(['ArrowLeft','KeyA'].includes(e.code))command(-1);
  else if(['ArrowRight','KeyD'].includes(e.code))command(1);
});
for(let btn of document.querySelectorAll('[data-step]')){
  btn.onpointerdown=e=>{e.preventDefault();command(Number(btn.dataset.step))}
}
let gesture=null;
$('world').onpointerdown=e=>{
  if(mode!=='playing')return;
  gesture={id:e.pointerId,x:e.clientX,y:e.clientY};e.target.setPointerCapture(e.pointerId)
};
$('world').onpointermove=e=>{
  if(gesture?.id!==e.pointerId)return;
  const x=e.clientX-gesture.x,y=e.clientY-gesture.y;
  if(Math.max(Math.abs(x),Math.abs(y))<24)return;
  if(Math.abs(x)>Math.abs(y))command(Math.sign(x));
  else if(y<0)command(0);
  gesture=null
};
$('world').onpointerup=e=>{if(e.pointerId===gesture?.id)command(0);gesture=null};
$('world').onpointercancel=()=>{gesture=null};
const touch=()=>narrow()||matchMedia('(pointer:coarse)').matches;
const smooth=x=>x*x*(3-2*x);
function hint(s){
  let message='';
  if(s<31)message=t(touch()?'promptLeftTouch':'promptLeft');
  else if(s>37&&s<57)message=t(touch()?'promptJumpTouch':'promptJump');
  else if(s>66&&s<83)message=t('promptGap');
  else if(s>97&&s<122)message=t('promptCoins');
  const flight=run.course.flights.find(f=>s>f.start-run.player.speed*1.42&&s<f.end);
  if(flight){
    const p=run.player;
    message=p.grounded?t('promptLong'):p.jumps===1&&s>flight.start+1?t('promptAgain'):'';
  }
  $('hint').style.opacity=message?1:0;if(message)setText('hint',message);
  $('bonus').style.opacity=clamp(flash*4,0,1);
  $('bonus').style.transform='translateY('+(flash-.54)*113+'px) scale('+(1+Math.max(0,flash-.38)*2)+')';
}
function draw(dt){
  const p=run.player,d=p.distance,menu=mode==='menu',crashed=p.reason!==null;
  if(mode==='playing'){
    elapsed+=dt;
    const old=p.x;
    remaining+=dt*smooth(clamp(elapsed/1.06,0,1));
    while(remaining>=TICK_SECONDS&&!p.reason){
      remaining-=TICK_SECONDS;
      ticks++;
      run.step(TICK_SECONDS);
    }
    bank=lerp(bank,clamp((p.x-old)/(.001+dt*12),-1,1),1-Math.exp(-dt*14));
    spin+=p.speed*dt/.59*(p.grounded?1:.69);
    flash-=dt;impact*=Math.exp(-dt*10);flap*=Math.exp(-dt*6.7);
    chime*=Math.exp(-dt*4.6);
    for(const f of run.course.flights){
      if(d<f.gate&&p.distance>=f.gate&&Math.hypot(laneX(f.lane)-p.x,p.y-4.94)<2.91){
        sound('ring');chime=1;
        for(let side of [-1,1])burst(V(...path(f.gate,laneX(f.lane)+side*2.5,6.32)))
      }
    }
    updateHUD();hint(p.distance);music(true,p.speed,p.y);
    trimPath(d)
  }else if(mode==='crash'){
    death+=dt;
    if(death>.82)modal(false)
  }else if(menu){
    spin += dt * menuWheelSpeed;
  }
  const s=p.distance,a=angle(s),fall=p.reason==='gap',tumble=fall?-15*death*death:Math.max(0,2.75*death-5*death*death);
  const m=menu?1:1-smooth(clamp(elapsed/1.19,0,1)),mobile=narrow();
  const target=V(...path(s)),bike=rider.root,turn=angle(s+3)-angle(s-3);
  air=lerp(air,p.grounded?0:1,1-Math.exp(-dt*15));
  bike.position.set(...path(s,p.x,p.y+tumble));
  bike.rotation.order='YXZ';
  bike.rotation.y=a-bank*.18;
  bike.rotation.x=grade(s)+p.vy*.019*air+impact*.071-death*(fall?2.9:1.49);
  bike.rotation.z=-bank*.239+turn*.48+death*(fall?.883:1.52);
  bike.scale.y=1-impact*.05;
  rider.animate(clock,spin,air,Math.sin(flap*4)*flap,clamp(bank-turn*2.25,-1,1),m);
  shadow.position.set(...path(s,p.x,.043));shadow.rotation.order='YXZ';shadow.rotation.set(grade(s)-Math.PI*.5,a,0);
  shadow.material.opacity=.58/(1+p.y*.67);shadow.visible=!fall&&(run.course.row(s).mask&(1<<Math.round(p.x/2.56+1)))!==0;
  islands.update(s,clock);
  bridge.update(run.course,s,clock,m);
  updateParticles(dt);breeze(s,p.x,p.y,p.speed,clock);
  viewX=lerp(viewX,p.x,1-Math.exp(-dt*9));
  const gaze=angle(s+2.7),c=Math.cos(gaze),f=Math.sin(gaze);
  const world=(x,y,z)=>target.clone().add(V(x*c+z*f,y,z*c-x*f));
  const distance=mobile?10.28:8.88;
  const cam=world(viewX*.61,6.34+p.y*.486-1.8*grade(s),distance);
  const aim=world(viewX*.61,1.46+p.y*.33+2.2*grade(s),-6.6);
  let fov=(mobile?62:54)+(p.speed-12.6)*.432+1.17*air+3.5*chime;
  const sway=Math.sin(clock*.317);
  if(m>0){
    const multiplier=mobile?Math.max(1.05,.592/cameraAspect()):Math.max(1,1.58/cameraAspect());
    const pos=world((5.7+.054*sway)*multiplier,1.8+(1.41+.047*Math.cos(clock*.635))*multiplier,(4.237-.103*sway)*multiplier);
    cam.lerp(pos,m);aim.lerp(world(0,1.76,0),m);
    fov=lerp(fov,mobile?57:41,m);
  }
  if(crashed){
    const j=Math.sin(death*53)*Math.exp(-death*8)*.225;cam.x+=j;cam.y+=j;
    aim.y-=death*1.15
  }
  renderScene(cam,aim,m*(mobile?-.027:.146),m*(mobile?.009:.025),fov,target,(turn*.083-bank*.027)*(1-m));
}
function cameraAspect(){return innerWidth/innerHeight}
let resized=true;
addEventListener('resize',()=>resized=true);
function tick(now){
  let dt=clamp((now-lastTime)/1000,0,.073);lastTime=now;
  if(!['paused','over'].includes(mode)||resized){
    if(mode==='paused'||mode==='over')dt=0;
    clock+=dt;draw(dt);resized=false
  }
  requestAnimationFrame(tick)
}
function renderLanguage(){
  soundButton();
  document.onfullscreenchange();
  if(mode==='paused'||mode==='over')renderResult(mode==='paused');
}
onLanguageChange(renderLanguage);
renderLanguage();
setText('homeBest',best);
requestAnimationFrame(tick);
