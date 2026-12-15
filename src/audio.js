let ctx,master,wind,filter,beat=0,next=0;
const notes=[0,7,12,16,19,16,12,7, -3,4,9,12,16,12,9,4, -5,2,7,11,14,11,7,2, -7,0,5,9,12,9,5,0];
const air=[19,21,23,26,24,23,19,14,16,19,21,24,23,21,16,12];
let muted=false;
export function wake(){
  if(!window.AudioContext)return;
  if(ctx){if(ctx.state==='suspended')ctx.resume();return}
  ctx=new AudioContext();
  master=ctx.createGain();master.gain.value=muted?0:.57;master.connect(ctx.destination);
  const buf=ctx.createBuffer(1,ctx.sampleRate*2,ctx.sampleRate),data=buf.getChannelData(0);
  for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1;
  const source=ctx.createBufferSource();source.buffer=buf;source.loop=true;
  filter=ctx.createBiquadFilter();filter.frequency.value=541;
  wind=ctx.createGain();wind.gain.value=0;
  source.connect(filter).connect(wind).connect(master);source.start()
}
function tone(f,len,level=.17,delay=0,to=f,type='sine',attack=.008){
  if(!ctx||muted)return;
  const start=ctx.currentTime+delay;
  const oscillator=ctx.createOscillator(),gain=ctx.createGain();
  oscillator.type=type;
  oscillator.frequency.setValueAtTime(f,start);
  oscillator.frequency.exponentialRampToValueAtTime(to,start+len*.8);
  gain.gain.setValueAtTime(.0001,start);
  gain.gain.exponentialRampToValueAtTime(level,start+attack);
  gain.gain.exponentialRampToValueAtTime(.0001,start+len);
  oscillator.connect(gain).connect(master);
  oscillator.start(start);oscillator.stop(start+len+.012);
}
export function mute(on){
  muted=on;if(master)master.gain.setTargetAtTime(on?0:.57,ctx.currentTime,.023);
}
export function sound(name,c=0){
  if(name==='ring'){[587,880,1175,1760].forEach((n,i)=>tone(n,.82,.12,.056*i));tone(296,.67,.079,0,995,'sine',.172)}
  else if(name==='coin'){
    const n=[988,1109,1318,1480,1760,1976][c%6];
    tone(n,.27,.151);tone(n*1.5,.326,.082,.066)
  }else if(name==='jump'||name==='flap'){
    const f=name==='flap'?406:264;tone(f,.255,.105,0,f*2.38,'triangle');tone(f*2,.291,.05,.063,f*3);
  }else if(name==='land')tone(122,.153,.119,0,48,'triangle');
  else if(name==='end'){tone(198,.412,.2,0,53,'triangle');[659,494,392,330].forEach((n,i)=>tone(n,.897,.113,.39+i*.131))}
  else if(name==='best')[659,880,988,1319,1760].forEach((n,i)=>tone(n,.84,.1,i*.115));
  else if(name==='begin'){beat=0;next=0;[330,494,659,988].forEach((n,i)=>tone(n,.64,.09,i*.093))}
  else tone(787,.16,.07)
}
export function music(playing,speed,y){
  if(!ctx||muted)return;
  const now=ctx.currentTime;
  wind.gain.setTargetAtTime(playing?.049+speed*.002+y*.019:0,now,.096);
  filter.frequency.setTargetAtTime(220+speed*16+y*88,now,.125);
  if(!playing)return;
  if(next<now)next=now+.025;
  const interval=.279-speed*.0023;
  if(now+.15>next){
    let f=196*2**(notes[beat%32]/12),wait=next-now;
    tone(f,.95,.078,wait,f,'triangle');tone(f*2,1.12,.023,wait+.097);
    if(beat%4===0)tone(f*.5,1,.078,wait);
    if(beat%64>=32&&beat%2===0){
      let m=196*2**(air[(beat%32)/2]/12);
      tone(m,.994,.076,wait,m*.998,'sine',.061);
    }
    next+=interval;beat++
  }
}
