import * as T from 'three';
import {group,box,cyl,mesh,ring,bake,random,mix,rod,rock,ball,pi,tau,add,glowTexture} from './art.js';
import {laneWidth as L,laneX,angle,grade,path} from './course.js';
const brass=0xd79440, gold=0xffda78, turquoise=0x0ca895, teal=0x146266, stone=0xb79564, dark=0x485460, red=0xcb3620;
const templates=[];
function tile(seed,left,right,layer){
  const id=seed+8*left+16*right+32*layer;
  if(templates[id])return templates[id];
  const g=group(),r=random(seed*7102+1),c=mix(0xc59d67,0xdfc59a,r()*.9),w=L*.5;
  box(g,0x876e57,0,-.334,0,L,.535,2);
  box(g,c,0,-.137,0,L-.026,.274,1.972);
  // Flecks of mineral, cut stone, inlaid brass edging
  for(let n=0;n<10;n++){
    let x=(r()-.5)*2.17,z=(r()-.5)*1.87;
    box(g,mix(c,r()>.44?0x86583b:0xfff8e0,.1+r()*.17),x,.002,z,r()*.205+.029,.005,r()*.051+.011).rotation.y=r()*.4-.2;
  }
  for(let s of [-1,1]){
    const edge=s<0?left:right;
    if(!edge){
      box(g,0xb78c53,s*(w-.061),.002,0,.048,.009,1.97);
      if(s===1)box(g,0xf9df98,w-.067,.008,0,.083,.01,.18).rotation.y=pi/4;
      continue;
    }
    box(g,teal,s*(w-.137),.017,0,.373,.092,1.985);
    box(g,brass,s*(w-.339),.024,0,.048,.068,1.995);
    box(g,gold,s*(w-.313),.064,0,.024,.008,1.995);
    box(g,0xf6c155,s*(w-.028),.039,0,.057,.082,1.983);
    box(g,turquoise,s*(w-.173),.066,0,.073,.012,1.817);
    box(g,gold,s*(w-.173),.076,0,.164,.021,.164).rotation.y=pi/4;
    box(g,teal,s*(w-.173),.09,0,.091,.008,.091).rotation.y=pi/4;
    box(g,0x445456,s*(w-.08),-.35,0,.182,.626,2);
    box(g,brass,s*w,-.193,0,.042,.071,2);
    box(g,stone,s*w,-.518,0,.032,.222,1.945);
    if(layer===1){
      box(g,0x61472d,s*(w+.05),-.48,0,.29,1.1,.46);
      box(g,teal,s*(w+.084),-.568,0,.39,.839,.374);
      box(g,brass,s*(w+.068),-.326,0,.422,.089,.454);
      box(g,brass,s*(w+.068),-.9,0,.417,.096,.45);
      box(g,gold,s*(w+.287),-.612,0,.021,.18,.18).rotation.x=pi/4;
      cyl(g,stone,s*(w+.052),-1.23,0,.23,.047,.45,4,true);
      for(let j=0;j<6;j++){
        let z=r()*.6-.3;
        rock(g,j%2?0x7ca930:0x47834d,s*(w+.238),-.041,z,.147,.116,.164);
        for(let k=0;k<r()*5;k++)rock(g,k%2?0x569e2a:0x3a7538,s*(w+.259),-.178-k*.177,z+.062*Math.sin(k),.069,.189,.122)
      }
    }
  }
  templates[id]=bake(g);return templates[id];
}
function hazard(isTall){
  const g=group();
  if(isTall){
    box(g,0x413740,0,.24,0,2.09,.48,1.74);
    box(g,0x66474a,0,2.861,0,1.84,5.5,1.51);
    box(g,0x2a3341,0,3.14,.312,1.369,4.89,.957);
    box(g,0xf83e20,0,2.874,.802,.175,4.518,.039);
    for(let i of [-1,1]){
      box(g,0xad3e25,i*.796,2.784,0,.192,5.113,1.6);
      box(g,0xf35f31,i*.796,2.784,.755,.061,5.113,.11);
    }
    for(let h of [.55,4.95,5.54]){
      box(g,0x973421,0,h,0,2.09,.25,1.844);
      box(g,0xff9546,0,h+.111,0,2.099,.051,1.854)
    }
    box(g,0xfe522a,0,2.427,.872,1.27,1.27,.254).rotation.z=pi/4;
    box(g,0x67232d,0,2.427,.987,.962,.962,.14).rotation.z=pi/4;
    box(g,0xff4a13,0,2.427,1.072,.67,.67,.131).rotation.z=pi/4;
    box(g,0xffed92,0,2.427,1.162,.354,.354,.109).rotation.z=pi/4;
    for(let h of [1.146,3.71,4.292])box(g,0xff994b,0,h,.86,.291,.291,.081).rotation.z=pi/4;
    cyl(g,dark,0,5.877,0,.64,1.31,.458,4,true).rotation.y=pi/4;
  }else{
    box(g,0x602e26,0,.576,0,2.52,1.1,.619);
    for(let y of [.41,.89])box(g,red,0,y,.165,2.45,.384,.633);
    for(let x of [-1.1,1.1]){
      box(g,dark,x,.619,0,.24,1.238,.823);
      box(g,brass,x,1.135,0,.298,.133,.886);
      box(g,brass,x,.208,0,.298,.133,.886);
    }
    for(let y of [.329,.783])for(let i of [-1,1]){
      box(g,0xffeda1,i*.308,y,.503,.773,.175,.065).rotation.z=-i*.466;
    }
  }
  return bake(g)
}
function makePillar(){
  let g=group();
  cyl(g,dark,0,.278,0,.395,.56,.71,6,true);
  cyl(g,teal,0,1.5,0,.21,.339,2.1,6,true);
  for(let h of [.52,2.391,2.696])cyl(g,brass,0,h,0,.382,.391,.145,6,true);
  cyl(g,dark,0,2.539,0,.31,.31,.246,6,true);
  cyl(g,0x5cfff1,0,3.202,0,.028,.293,.944,6,true);
  for(let i of [-1,1]){
    box(g,brass,i*.266,2.833,0,.078,.716,.114).rotation.z=-i*.366;
    box(g,gold,i*.404,3.249,0,.144,.144,.114).rotation.z=pi/4;
  }
  return bake(g)
}
function skyRing(){
  const g=group();
  ring(g,brass,0,0,0,3.14,.158,64);
  ring(g,0xfff394,0,0,.135,3.14,.057,64);
  ring(g,0x41ffdf,0,0,0,2.893,.046,64);
  ring(g,gold,0,0,0,3.498,.063,64);
  for(let i=0;i<12;i++){
    const arc=group(g);
    arc.rotation.z=i*pi/6;
    box(arc,brass,0,3.32,0,.451,.451,.218).rotation.z=pi/4;
    box(arc,teal,0,3.32,.144,.293,.293,.115).rotation.z=pi/4;
    box(arc,0x69ffe4,0,3.32,.216,.177,.177,.074).rotation.z=pi/4;
  }
  for(let i of [-1,1]){
    for(let j=0;j<3;j++){
      const len=3.7-j*.631;
      const wing=group(g,3.391*i,.71-j*.553,0);
      wing.rotation.z=i*(.231-.12*j);
      box(wing,gold,i*len*.5,0,0,len,.423,.15);
      box(wing,0xfffcd1,i*len*.5,.113,.079,len,.121,.046);
      box(wing,0xec910a,i*len*.5,-.172,.078,len,.086,.048)
    }
  }
  return bake(g,false);
}
function makeCoin(){
  const g=group();
  cyl(g,0xff9806,0,0,0,.458,.458,.14,32).rotation.x=pi/2;
  for(let i of [-1,1]){
    cyl(g,0xfca100,0,0,i*.075,.383,.383,.02,32).rotation.x=pi/2;
    ring(g,0xffe449,0,0,i*.078,.414,.047,32);
    ring(g,0xfff398,0,0,i*.104,.423,.017,32);
    ring(g,0xd96904,0,0,i*.097,.345,.018,28);
    const diamond=group(g,0,0,i*.091);
    diamond.scale.set(.79,1.134,1);
    box(diamond,0xffee59,0,0,0,.341,.341,.071).rotation.z=pi/4;
    box(diamond,0xfffbc0,-.046,.069,i*.036,.192,.131,.012).rotation.z=pi/4;
  }
  return bake(g,false)
}
function place(obj,s,x,y=0){obj.position.set(...path(s,x,y));obj.rotation.order='YXZ';obj.rotation.y=angle(s);obj.rotation.x=grade(s);return obj}
export function createBridge(scene){
  const tower=hazard(true), fence=hazard(false),pillar=makePillar(),coinMesh=makeCoin(),portal=skyRing();
  const halo=new T.SpriteMaterial({map:glowTexture(),color:0xffab00,transparent:true,opacity:.54,blending:T.AdditiveBlending,depthWrite:false});
  const sparkle=new T.SpriteMaterial({map:glowTexture(true),color:0xfff9bc,blending:T.AdditiveBlending,depthWrite:false});
  let current=-20,chunks=[],tokens=[];
  function chunk(course,start){
    const node=group(scene),parts=group(node);
    // Build a straight 20-metre section then bend each vertex into the path frame.
    for(let s=start;s<start+20;s+=2){
      const {mask,edge,arrows,items,gate}=course.row(s);
      if(gate)place(add(node,portal.clone()),gate.s,laneX(gate.lane),6.46).userData.at=gate.s+1.1;
      if(items)for(let o of items)place(add(node,(o.kind==='tower'?tower:fence).clone()),o.s,laneX(o.lane)).userData.at=o.s;
      for(let l=0;l<3;l++){
        if(!(mask&(1<<l)))continue;
        const x=laneX(l);
        add(parts,tile(Math.abs(s*3+l*17)%8,+(l===0||!(mask&1<<(l-1))),+(l===2||!(mask&1<<(l+1))),+(s%8===0)).clone(),x,0,start-s-1);
        if(edge&(1<<l)){
          box(parts,red,x,.018,start-s-1.773,L,.077,.45);
          for(let i=-2;i<=2;i++)box(parts,0xffd77b,x+i*.471,.065,start-s-1.774,.216,.03,.435).rotation.y=.484
        }
        if(arrows&(1<<l))for(let j=0;j<2;j++)for(let i of [-1,1]){
          box(parts,0x0b6762,x+i*.383,.014,start-s-.42-j*.835,.986,.025,.393).rotation.y=-i*.425;
          box(parts,0x68ffdd,x+i*.38,.032,start-s-.42-j*.835,.848,.013,.155).rotation.y=-i*.425
        }
      }
      if(mask===7&&s>=34&&s%26===8)for(let i of [-1,1])place(add(node,pillar.clone()),s,i*4.101,-.27);
    }
    const g=bake(parts,false).geometry;
    let p=g.attributes.position,n=g.attributes.normal;
    const lookup=new Map();
    for(let i=0;i<p.count;i++){
      const s=start-p.getZ(i),x=p.getX(i);
      if(!lookup.has(s))lookup.set(s,[...path(s),Math.cos(angle(s)),Math.sin(angle(s)),Math.tan(grade(s))]);
      let [cx,cy,cz,c,f,k]=lookup.get(s);
      p.setXYZ(i,cx+x*c,cy+p.getY(i),cz-x*f);
      let X=n.getX(i),Y=n.getY(i),Z=n.getZ(i)+k*Y;
      n.setXYZ(i,X*c+Z*f,Y,-X*f+Z*c);
    }
    chunks.push({start,node,g});
  }
  function update(course,d,t,menu){
    course.extend(d+172);
    while(current<d+144){chunk(course,current);current+=20}
    while(chunks.length&&chunks[0].start<d-45){const {node,g}=chunks.shift();scene.remove(node);g.dispose()}
    for(let c of chunks)for(let o of c.node.children)if(o.userData.at!==undefined)o.visible=o.userData.at>d-1.65&&menu<.4;
    let k=0;
    for(let coin of course.coins){
      if(coin.s>d+94)break;
      if(coin.taken||coin.s<d-4)continue;
      if(!tokens[k]){
        let g=group(scene),m=add(g,coinMesh.clone()),spark=add(g,new T.Sprite(sparkle),.28,.26,.14);
        let aura=add(g,new T.Sprite(halo));aura.scale.setScalar(1.92);
        tokens.push({g,m,spark})
      }
      let {g,m,spark}=tokens[k++];g.visible=true;
      g.position.set(...path(coin.s,laneX(coin.lane),coin.h+.088*Math.sin(t*3+coin.s)));
      const dir=angle(coin.s);
      m.rotation.y=dir+.7*Math.sin(t*2.85+coin.s*.28)+.42*menu;
      spark.scale.setScalar(.16+.56*Math.pow(Math.max(0,Math.cos(t*4+coin.s)),5));
    }
    for(;k<tokens.length;k++)tokens[k].g.visible=false;
  }
  function reset(){for(let c of chunks){scene.remove(c.node);c.g.dispose()}chunks=[];current=-20}
  return {update,reset}
}
