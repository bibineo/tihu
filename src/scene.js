import * as T from 'three';
import skyURL from '../assets/sky.png';
import {add,V,clamp} from './art.js';
export const scene=new T.Scene(),camera=new T.PerspectiveCamera(45,1,.09,360);
const canvas=document.getElementById("world");
canvas.addEventListener("webglcontextcreationerror",()=>document.getElementById("support").hidden=false);
export const renderer=new T.WebGLRenderer({antialias:true,canvas,powerPreference:'high-performance'});
renderer.shadowMap.enabled=true;
renderer.shadowMap.type=T.PCFShadowMap;
scene.fog=new T.FogExp2(0xb6e9ff,.0095);
scene.background=new T.Color(0x6dd9ff);
const sky=new T.TextureLoader().load(skyURL,t=>{scene.background=t});sky.colorSpace=T.SRGBColorSpace;
const sun=add(scene,new T.DirectionalLight(0xfff3c4,2));
sun.castShadow=true;
Object.assign(sun.shadow.camera,{left:-13,right:13,bottom:-13,top:13,near:1,far:78});
sun.shadow.mapSize.set(1536,1536);
sun.shadow.bias=-.00019;sun.shadow.normalBias=.021;sun.shadow.radius=1.65;
scene.add(sun.target);
export const narrow=()=>innerWidth/innerHeight<.91;
function resize(){
  camera.aspect=innerWidth/innerHeight;
  renderer.setPixelRatio(Math.min(devicePixelRatio,2,Math.sqrt(2700000/innerWidth/innerHeight)));
  renderer.setSize(innerWidth,innerHeight,false);
}
window.addEventListener('resize',resize);resize();
export function renderScene(pos,focus,offsetX,offsetY,fov,target,roll=0){
  camera.position.copy(pos);camera.lookAt(focus);camera.rotateZ(roll);camera.fov=fov;
  camera.setViewOffset(innerWidth,innerHeight,-offsetX*innerWidth,-offsetY*innerHeight,innerWidth,innerHeight);
  const dir=camera.getWorldDirection(V());
  const v=clamp(.86+(.002*(fov-46)),.7,1),u=Math.min(1,v*camera.aspect/2.5);
  sky.repeat.set(u,v);
  sky.offset.set(clamp((1-u)*.5+dir.x*.23,0,1-u),clamp(.5-v*.54+dir.y*.32,0,1-v));
  sun.target.position.copy(target);sun.position.copy(target).add(V(13,23,8));
  renderer.render(scene,camera);
}
