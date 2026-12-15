import * as T from 'three';
import {add,group,cyl,ball,box,rock,ring,rod,bake,glowTexture,mix,random,tau,pi,mesh} from './art';
import {path,angle} from './course';
const {sin,cos}=Math;
const jade=0x167878, dark=0x235455, ivory=0xffe2a1, sun=0xe1a64d;
function tree(p,x,y,z,scale,r,autumn=false){
  const g=group(p,x,y,z);g.scale.setScalar(scale);
  g.rotation.y=tau*r();
  rod(g,0x523a31,[0,0,0],[.125,2.212,0],.22,.08,6);
  for(let i=0;i<5;i++){
    let a=i*2.4,tx=cos(a),tz=sin(a),ty=1.8+r();
    rod(g,0x684633,[.04,.67+i*.136,0],[tx*.987,ty,tz*.9],.088,.044,5);
    for(let j=0;j<3;j++){
      let s=j===2?.62:1;
      let c=(autumn?[0xc65a08,0xff9d0d,0xffd32f]:[0x237844,0x55a62f,0x98c734])[j];
      rock(g,c,tx*(1-.34*j),ty+.447*j,tz*(1-.34*j),(.8+r()*.4)*s,.6*s,(.78+r()*.5)*s,i%2).rotation.z=r()*.48-.24
    }
  }
}
function windmill(p){
  cyl(p,ivory,0,2.18,0,.981,1.61,4.4,12,true);
  for(let i=0;i<8;i++){
    const a=tau*i/8;
    rod(p,0x975631,[sin(a)*1.56,.08,cos(a)*1.56],[sin(a),4.35,cos(a)],.088,.065,4);
    if(i%2===0)box(p,0x285453,sin(a+.4)*1.267,2.52,cos(a+.4)*1.267,.373,.639,.131).rotation.y=a+.4
  }
  for(let h of [1,3.55,4.3])cyl(p,0x98512b,0,h,0,1.649-h*.13,1.66-h*.13,.164,12,true);
  cyl(p,jade,0,5.081,0,.096,1.654,1.679,12,true);
  cyl(p,0x233741,0,4.276,0,1.642,1.673,.136,12,true);
  ball(p,sun,0,6,0,.175);
  rod(p,dark,[0,3.833,1],[0,3.833,1.77],.212)
}
function sails(){
  const g=group();
  for(let j=0;j<4;j++){
    const blade=group(g);blade.rotation.z=pi/2*j;
    box(blade,0x894327,0,1.865,0,.12,3.73,.118);
    box(blade,0xffedc7,.363,2.277,.02,.705,2.802,.06);
    box(blade,0xe44326,.363,3.375,.059,.71,.269,.071);
    box(blade,0xe44326,.363,3.068,.059,.71,.106,.071);
    for(let y=.92;y<3.8;y+=.457)box(blade,0x995327,.34,y,.08,.814,.044,.059)
  }
  ball(g,sun,0,0,0,.327,.327,.24);return bake(g,false);
}
function shrine(g){
  for(let j=0;j<5;j++){
    let s=group(g,j?cos(1.57*j)*2.66:0,0,j?sin(1.57*j)*2.66:0);
    const h=j?3.4:6.1,w=j?.57:1.15;
    cyl(s,ivory,0,h*.5,0,w*.72,w,h,6,true);
    for(let f of [.1,.67,.97])cyl(s,sun,0,h*f,0,w*1.07,w*1.11,.24,6,true);
    cyl(s,jade,0,h+w,0,.01,w*1.493,w*2.12,6,true);
    cyl(s,sun,0,h+w*2.2,0,.016,w*.146,w,6,true);
  }
  ring(g,sun,0,5,0,4.58,.14,48);
  for(let a=0;a<tau;a+=pi/6)box(g,ivory,4.6*cos(a),5+4.6*sin(a),0,.746,.746,.324).rotation.z=a+pi/4;
}
function isle(id){
  let r=random(id*763+53),main=group(),kind=id%4;
  // A broken basalt core and hanging roots beneath the grass.
  cyl(main,0x515766,0,-3.1,0,5.74,.98,6.247,11,true);
  for(let i=0;i<22;i++){
    const a=i*2.4,L=2+r()*3.3,x=cos(a)*L,z=sin(a)*L,h=1.54+r()*3.887+(5-L)*.59,w=.675+r()*.89;
    const b=group(main,x,-h*.46-.41,z);
    b.rotation.z=-x*.084;b.rotation.x=z*.084;
    cyl(b,mix(0x304357,0x8b8269,r()),0,0,0,w,.053,h,5,true);
    rock(main,mix(0x656659,0xab9c6f,r()),x,-.831,z,w,1.04,w);
    rock(main,mix(0x508d27,0xb2bb2b,r()),x,-.073,z,w+.07,.76,w+.06);
    if(i%3===0)for(let j=0;j<7;j++)
      rock(main,mix(0x267839,0x87b53c,r()),x*.94+cos(a)*w+.11*sin(j),-.396-.573*j,z+sin(a)*w,.284,.749,.317);
  }
  cyl(main,0x82b436,0,.004,0,4.3,5.57,.922,15,true);
  for(let i=0;i<10;i++){
    let a=tau*i/10+.27;
    if(i===2||i===3)continue;
    if(r()>.46)tree(main,cos(a)*4.123,.36,sin(a)*4.123,.46+r()*.857,r,id%3===1);
    else rock(main,0x81a232,cos(a)*4.541,.44,sin(a)*4.547,.952,.61,.98,1);
  }
  const top=group(main,0,.469,0);
  if(kind===0)windmill(top);
  else if(kind===1)shrine(top);
  else if(kind===2)tree(top,0,0,0,1.93,r,true);
  else for(let i of [-1,1]){
    box(top,ivory,i*1.934,1.97,0,1.102,4,.971);
    for(let y of [.146,3.742])box(top,sun,i*1.934,y,0,1.307,.481,1.183);
    if(i===1){
      box(top,ivory,0,4.29,0,5.913,.647,1.153);
      box(top,jade,0,4.773,0,6.24,.264,1.32);
    }
  }
  for(let i=0;i<25;i++){
    let a=r()*tau,L=3+r()*1.5;
    rock(main,r()>.4?0xffd942:0xfffff6,L*cos(a),.633,L*sin(a),.077,.118,.093)
  }
  return bake(main,false)
}
function cascade(){
  const geometry=new T.PlaneGeometry(1.4,27);
  const mat=new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,uniforms:{time:{value:0}},
    vertexShader:`varying vec2 coord;
    void main(){coord=uv;vec3 p=position;p.x*=1.+.38*(1.-uv.y);p.z-=1.4*pow(uv.y,33.);gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}`,
    fragmentShader:`uniform float time;varying vec2 coord;
    void main(){float stripe=sin(35.*coord.x+sin(coord.y*7.+time*3.));
    float streak=smoothstep(.74,.98,sin(46.*coord.y+stripe+time*13.+floor(coord.x*12.)*21.));
    gl_FragColor=vec4(mix(vec3(.22,.82,1.),vec3(.96,1.,1.),streak*.39+.23*stripe+.27),smoothstep(.01,.87,coord.y)*.87);}`});
  return new T.Mesh(geometry,mat)
}
export function landscape(scene){
  const islands=Array.from({length:8},(_,i)=>isle(i)),rotor=sails(),water=cascade();
  const nodes=[],birds=group(scene);
  function spawn(s,x,y,z,scale,id,yaw){
    let island=group(scene,x,y,z);island.scale.setScalar(scale);island.rotation.y=yaw;
    add(island,islands[id].clone());
    if(id%3!==2)add(island,water.clone(),0,-12.91,6);
    let mill=id%4===0?add(island,rotor.clone(),0,4.302,1.794):null;
    nodes.push({s,island,mill})
  }
  let next=0,rand;
  function reset(){
    rand=random(2105);
    for(let {island} of nodes)scene.remove(island);
    nodes.length=0;next=98;
    spawn(0,-36,-3.42,-14,.72,0,.82);
    spawn(0,-72,9,23,.84,1,1.6);
    spawn(0,-55,-16,11,.93,5,1.42);
    spawn(0,-74,11,-46,.74,3,1.844);
    spawn(0,27,2,-49,1.342,4,-.73);
    spawn(0,-11,-7,-21,.681,6,.277);
    spawn(30,-49,-14,-9,.634,7,.73);
    spawn(48,-15,1,-54,1.173,1,.191);
    spawn(78,-58,-5,-84,1.38,4,.494);
    spawn(80,-81,-5,-65,1.392,6,.11);
    spawn(80,-23,-15,-92,1.591,2,-.19);
  }
  reset();
  const flock=[];
  for(let j=0;j<9;j++){
    const bird=group(birds,(j%2?1:-1)*j*1.17,Math.sin(j)*1.56,j*1.13);
    for(let i of [-1,1]){
      let wing=group(bird);rod(wing,0xf4fbff,[0,0,0],[i*.614,.203,.107],.109,.048,4);
      rod(wing,0x37556a,[i*.614,.203,.107],[i*1.02,.087,.209],.059,.006,4);bake(wing,false);
      flock.push({wing,i,j})
    }
  }
  const particles=new T.BufferGeometry(),positions=new Float32Array(3*97),r=random(847);
  let orig=positions.map(()=>r());
  particles.setAttribute('position',new T.BufferAttribute(positions,3));
  const dust=add(scene,new T.Points(particles,new T.PointsMaterial({size:.16,color:0xfff7a5,map:glowTexture(true),blending:T.AdditiveBlending,transparent:true,depthWrite:false})));
  dust.frustumCulled=false;
  function update(d,t){
    while(next<d+170){
      let i=next;
      for(let sign of [-1,1]){
        const size=.68+rand()*1.349,offset=sign*(16+rand()*28+size*6),s=i+rand()*14;
        const [x,,z]=path(s,offset);
        let clear=true;
        for(let j=s-86;j<=s+86;j+=3){
          const [cx,,cz]=path(j);
          if(Math.hypot(x-cx,z-cz)<size*7.7+5.8){clear=false;break}
        }
        if(clear)spawn(s,x,rand()*24-14,z,size,Math.floor(rand()*8),angle(s)-sign*.821)
      }
      next+=27+rand()*14
    }
    while(nodes.length&&nodes[0].s<d-63)scene.remove(nodes.shift().island);
    for(let n of nodes)if(n.mill)n.mill.rotation.z=t*.52+n.s;
    water.material.uniforms.time.value=t;
    birds.position.set(...path(d+52,Math.sin(t*.216)*28,6+sin(t*.146)*3));
    birds.rotation.y=angle(d+52)+.58;
    for(let {wing,i,j}of flock)wing.rotation.z=i*.464*sin(t*4.398+j*1.707);
    dust.position.set(...path(d));dust.rotation.y=angle(d);
    for(let i=0;i<positions.length;i+=3){
      positions[i]=((orig[i]+t*.024)%1-.5)*26;
      positions[i+1]=((orig[i+1]+t*.018)%1)*15-3;
      positions[i+2]=((orig[i+2]+d*.033+t*.051)%1)*30-25
    }
    particles.attributes.position.needsUpdate=true;
  }
  return {reset,update}
}
