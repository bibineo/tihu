import * as T from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
export const V=(...v)=>new T.Vector3(...v), pi=Math.PI, tau=pi*2, clamp=T.MathUtils.clamp, lerp=T.MathUtils.lerp;
export function random(seed){return ()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)}
export const mix=(a,b,t)=>new T.Color(a).lerp(new T.Color(b),t).getHex();
const mats=new Map(),geo=new Map();
function cached(key,f){if(!geo.has(key))geo.set(key,f());return geo.get(key)}
function toon(color,vertexColors=false){
  const mat=new T.MeshLambertMaterial({color,vertexColors});
  mat.onBeforeCompile = shader=>{
    const f=shader.fragmentShader;
    shader.fragmentShader=f.slice(0,f.indexOf('#include <lights_lambert_fragment>')).replace('#include <shadowmap_pars_fragment>', '#include <shadowmap_pars_fragment>\n#include <shadowmask_pars_fragment>')+`
    vec3 sun=directionalLights[0].direction;
    float l=dot(normal,sun);
    float up=dot(normal,vec3(viewMatrix[1].xyz));
    float shadow=getShadowMask();
    float light=(.19*smoothstep(-.35,.95,l) + .56*smoothstep(-.04,.04,l) + .25*smoothstep(.56,.85,l))*shadow;
    vec3 bounce=mix(vec3(.36,.36,.50),vec3(.63,.75,.95),up*.5+.5);
    vec3 outgoingLight=diffuseColor.rgb*mix(bounce, vec3(1.22,1.14,.96),light);
    vec3 V=normalize(vViewPosition);
    float rim=pow(1.-max(0.,dot(normal,V)),3.)*smoothstep(.08,.75,l);
    outgoingLight+=vec3(1.,.86,.54)*rim*.46*shadow;
    outgoingLight+=diffuseColor.rgb*.16*smoothstep(.96,.99,dot(normal,normalize(sun+V)))*shadow;
    #include <opaque_fragment>
    #include <colorspace_fragment>
    #include <fog_fragment>
    }`;
  };
  return mat;
}
const palette=toon(0xffffff,true);
export function material(c){if(c?.isMaterial)return c;if(!mats.has(c))mats.set(c,toon(c));return mats.get(c)}
export function add(p,obj,x=0,y=0,z=0){p?.add(obj);obj.position.set(x,y,z);return obj}
export const group=(p,...pos)=>add(p,new T.Group(),...pos);
export function mesh(p,g,c,...pos){
  let m=add(p,new T.Mesh(g,material(c)),...pos);m.castShadow=m.receiveShadow=true;return m
}
export function box(p,c,x,y,z,w,h,d,r=0){
  const b=mesh(p,r?cached([w,h,d,r].join(),()=>new RoundedBoxGeometry(w,h,d,2,r)):cached('b',()=>new T.BoxGeometry()),c,x,y,z);
  if(!r)b.scale.set(w,h,d);return b
}
export function ball(p,c,x,y,z,w,h=w,d=w,n=24){
  const b=mesh(p,cached('s'+n,()=>new T.SphereGeometry(1,n,Math.ceil(n*.7))),c,x,y,z);b.scale.set(w,h,d);return b
}
export function rock(p,c,x,y,z,w,h=w,d=w,n=0){
  const b=mesh(p,cached('r'+n,()=>new T.DodecahedronGeometry(1,n)),c,x,y,z);b.scale.set(w,h,d);return b
}
export function cyl(p,c,x,y,z,a,b,h,n=16,flat=false){
  const g=cached('c'+[a,b,n,flat].join(),()=>{let t=new T.CylinderGeometry(a,b,1,n);if(flat){t=t.toNonIndexed();t.computeVertexNormals()}return t});
  const obj=mesh(p,g,c,x,y,z);obj.scale.y=h;return obj
}
export const ring=(p,c,x,y,z,r,t,n=48)=>mesh(p,cached('t'+[r,t,n].join(),()=>new T.TorusGeometry(r,t,8,n)),c,x,y,z);
export function align(obj,a,b){let A=V(...a),B=V(...b);obj.position.lerpVectors(A,B,.5);obj.scale.y=A.distanceTo(B);obj.quaternion.setFromUnitVectors(V(0,1,0),B.sub(A).normalize());return obj}
export function rod(p,c,a,b,r,r2=r,n=12){return align(cyl(p,c,0,0,0,r2,r,1,n),a,b)}
export function tube(p,c,points,r,n=16){
  const path=new T.CatmullRomCurve3(points.map(a=>V(...a)));return mesh(p,new T.TubeGeometry(path,n,r,8),c)
}
// Cross sections [z, center y, half width, upper radius, lower radius, x].
export function loft(p,col,sections,N=24) {
  let positions=[],index=[];
  sections.forEach(([z,y,w,top,bot=top,x=0],j)=>{
    for(let i=0;i<N;i++){
      let a=tau*i/N;positions.push(x+w*Math.cos(a),y+(i<=N/2?top:bot)*Math.sin(a),z);
      if(j>0){let q=(j-1)*N+i,b=(j-1)*N+(i+1)%N;index.push(q,b,q+N,b,b+N,q+N)}
    }
  });
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(positions,3));g.setIndex(index);g.computeVertexNormals();return mesh(p,g,col)
}
// Bake static parts into one indexed mesh. All transforms are local to the group.
export function bake(parent,cast=true){
  let count=0,indices=0,parts=[];
  parent.updateWorldMatrix(true,true);
  let inv=parent.matrixWorld.clone().invert();
  parent.traverse(m=>{if(!m.isMesh)return;parts.push(m);let g=m.geometry;count+=g.attributes.position.count;indices+=g.index?g.index.count:g.attributes.position.count});
  let pos=new Float32Array(count*3),normal=new Float32Array(count*3),color=new Float32Array(count*3),idx=count>65535?new Uint32Array(indices):new Uint16Array(indices);
  let k=0,j=0,v=V(),a=new T.Matrix4(),b=new T.Matrix3();
  for(const m of parts){
    let g=m.geometry,{position:p,normal:n,color:co}=g.attributes,c=m.material.color;
    a.multiplyMatrices(inv,m.matrixWorld);b.getNormalMatrix(a);
    if(g.index){for(let i of g.index.array)idx[j++]=i+k}
    else for(let i=0;i<p.count;i++)idx[j++]=k+i;
    for(let i=0;i<p.count;i++,k++){
      v.fromBufferAttribute(p,i).applyMatrix4(a).toArray(pos,3*k);
      v.fromBufferAttribute(n,i).applyNormalMatrix(b).toArray(normal,3*k);
      if(co)v.fromBufferAttribute(co,i).toArray(color,3*k);else c.toArray(color,3*k);
    }
  }
  let g=new T.BufferGeometry();
  for(let [name,data] of Object.entries({position:pos,normal,color}))g.setAttribute(name,new T.BufferAttribute(data,3));
  g.setIndex(new T.BufferAttribute(idx,1));parent.clear();
  const m=mesh(parent,g,palette);m.castShadow=cast;return m;
}
export function glowTexture(star=false){
  const c=document.createElement('canvas');c.width=c.height=128;let ctx=c.getContext('2d');
  let grad=ctx.createRadialGradient(64,64,0,64,64,64);
  grad.addColorStop(0,'#fff');grad.addColorStop(.26,'#ffffffa0');grad.addColorStop(.6,'#ffffff33');grad.addColorStop(1,'#ffffff00');ctx.fillStyle=grad;ctx.fillRect(0,0,128,128);
  if(star){ctx.fillStyle='white';ctx.beginPath();ctx.moveTo(64,0);for(let i=0;i<4;i++){ctx.quadraticCurveTo(64,64,[128,64,0,64][i],[64,128,64,0][i])}ctx.fill()}
  return new T.CanvasTexture(c)
}
