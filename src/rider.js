import * as T from 'three';
import {group,ball,rod,box,ring,cyl,tube,loft,align,bake,pi,tau,lerp} from './art.js';
const crankTurnsPerWheelTurn = 0.43;
export const menuWheelSpeed = tau / crankTurnsPerWheelTurn; // One pedal revolution per second.
const ink=0x142538, tire=0x203043, brass=0xef9a32, gold=0xffdc78, cream=0xfff7da, white=0xfffdf4, shade=0xc1d5e3, teal=0x008684, jade=0x16ceab, leather=0x66312a, brown=0xab4a2a, sun=0xff9c22, red=0xec3624;
function wheel(parent,z){
  const g=group(parent,0,.586,z);
  for(const [r,t,c] of [[.522,.067,tire],[.476,.026,cream],[.452,.019,brass],[.44,.012,ink]]) ring(g,c,0,0,0,r,t,56).rotation.y=pi/2;
  for(let i=0;i<24;i++){
    let a=tau*i/24;
    rod(g,0x607989,[i%2?.05:-.05,0,0],[0,.442*Math.cos(a),.442*Math.sin(a)],.006,.006,5);
    if(i%6===0)ball(g,gold,0,Math.cos(a)*.38,Math.sin(a)*.38,.012,.029,.029,8)
  }
  rod(g,brass,[-.105,0,0],[.105,0,0],.084);bake(g);return g;
}
export function createRider(parent){
  const root=group(parent),frame=group(root),bb=[0,.64,.05],seat=[0,1.28,.29],fork=[0,1.25,-.76];
  const wheels=[wheel(root,-1),wheel(root,1)];
  rod(frame,teal,bb,seat,.053);rod(frame,teal,seat,fork,.049);
  rod(frame,teal,bb,fork,.069);rod(frame,jade,[0,.815,-.182],[0,1.115,-.582],.071);
  rod(frame,brass,[0,1.135,-.608],[0,1.18,-.667],.074);
  rod(frame,teal,[0,1.06,-.83],[0,1.345,-.726],.086);
  for(let i of [-1,1]){
    let hub=[i*.115,.586,1];
    rod(frame,teal,hub,[i*.036,1.245,.29],.03);
    rod(frame,teal,hub,[i*.04,.64,.05],.033);
    tube(frame,teal,[[0,1.17,-.79],[i*.105,1.05,-.83],[i*.115,.735,-.942],[i*.115,.586,-1]],.038);
    for(let z of [-1,1])ball(frame,brass,i*.13,.586,z,.035,.054,.054);
    tube(frame,ink,[[i*.135,.64,.05],[i*.135,.715,1],[i*.135,.476,1],[i*.135,.46,.045],[i*.135,.64,.05]],.01);
    tube(frame,brass,[[0,1.47,-.798],[i*.25,1.48,-.8],[i*.36,1.52,-.765],[i*.46,1.56,-.665]],.028)
    rod(frame,leather,[i*.32,1.56,-.665],[i*.56,1.56,-.665],.054);
    ball(frame,gold,i*.56,1.56,-.665,.025,.054,.054);
  }
  tube(frame,brass,[[0,1.28,-.753],[0,1.42,-.708],[0,1.47,-.798]],.047);
  // Headlamp, bell and back mudguard
  rod(frame,brass,[0,1.33,-.8],[0,1.33,-.95],.087,.115);
  ball(frame,0xfffbd0,0,1.33,-.95,.092,.092,.045);
  ball(frame,gold,.254,1.56,-.793,.068,.062,.068);
  rod(frame,brass,[0,1.17,.245],[0,1.39,.322],.046);
  ball(frame,leather,0,1.328,.302,.24,.072,.295);
  tube(frame,teal,[[0,1.177,.76],[0,1.2,1.12],[0,1.05,1.414],[0,.83,1.57]],.05);
  ball(frame,red,0,1.019,1.478,.069,.069,.042);
  ring(frame,brass,.161,.64,.05,.17,.025).rotation.y=pi/2;
  rod(frame,ink,[-.17,.64,.05],[.17,.64,.05],.076);
  bake(frame);
  const body=group(root), plumes=group(body);
  ball(plumes,white,0,1.832,.244,.505,.55,.756,32).rotation.x=.16;
  // layered fan tail and black flight feathers
  for(let i=-2;i<=2;i++){
    let t=ball(plumes,Math.abs(i)>1?ink:0xfff4da,i*.116,1.874,1.005-Math.abs(i)*.052,.127,.087,.448);
    t.rotation.x=-.42+.064*Math.abs(i);t.rotation.y=i*.192
  }
  loft(plumes,white,[[-.73,2.604,.001,.001],[-.65,2.58,.195,.239,.128],[-.52,2.45,.282,.4,.31],[-.385,2.332,.292,.508,.539],[-.263,2.149,.324,.496,.595],[-.118,2.067,.356,.372,.475],[.19,1.9,.38,.268,.363],[.44,1.867,0,0]]);
  for(let i of [-1,1]){
    // backpack straps
    tube(plumes,leather,[[i*.17,2.291,.62],[i*.283,2.297,.292],[i*.353,2.18,.015],[i*.445,1.97,-.058],[i*.459,1.83,.46]],.047)
    ball(plumes,white,i*.298,1.611,.197,.201,.265,.338)
  }
  const bag=group(plumes,0,2.191,.727);bag.rotation.x=.32;
  box(bag,leather,0,0,0,.726,.697,.395,.113);
  box(bag,0xbb5731,0,0,.017,.709,.673,.409,.104);
  box(bag,0x803927,0,.114,.136,.73,.35,.224,.068);
  box(bag,0xe78141,0,.146,.135,.74,.34,.224,.068);
  for(let i of [-1,1]){
    box(bag,leather,i*.222,.044,.241,.084,.52,.042,.02);
    box(bag,brass,i*.222,.012,.27,.114,.089,.024,.01);
    box(bag,leather,i*.222,.017,.284,.072,.044,.01);
  }
  box(bag,gold,0,.151,.266,.111,.111,.021).rotation.z=pi/4;
  box(bag,teal,0,.151,.281,.07,.07,.021).rotation.z=pi/4;
  rod(bag,teal,[-.444,.358,0],[.444,.358,0],.131);
  for(let i of [-1,1]){
    rod(bag,leather,[i*.198,.358,0],[i*.262,.358,0],.14)
    for(let r of [.047,.089])ring(bag,jade,i*.445,.358,0,r,.012,24).rotation.y=pi/2
  }
  // scarf folds
  for(let i=0;i<3;i++)ball(plumes,[0xac2022,red,0xff4930][i],0,2.236+i*.069,-.262-i*.034,.394,.127,.429-i*.043).rotation.x=.092*i;
  ball(plumes,red,.281,2.392,.055,.14,.125,.143);
  bake(plumes);
  const head=group(body,0,2.86,-.467), face=group(head);
  ball(face,white,0,0,0,.451,.47,.489,40);
  for(let j=-1;j<=1;j++){
    let plume=ball(face,white,.109*j,.33,.29,.102,.097,.326-.059*Math.abs(j));
    plume.rotation.x=-.41+j*.052;plume.rotation.y=j*.43
  }
  // Broad flexible pouch, dark smile line and curved upper bill
  loft(face,0xff8b19,[[-1.648,-.129,.002,.001],[-1.572,-.128,.113,.028,.061],[-1.353,-.132,.178,.04,.118],[-.982,-.133,.237,.062,.236],[-.67,-.137,.3,.083,.333],[-.53,-.135,.33,.09,.347],[-.389,-.11,.349,.092,.314],[-.246,-.078,.312,.068,.183],[-.13,-.044,.04,.029]]);
  loft(face,0x912d1b,[[-1.64,-.125,.002,0],[-1.48,-.111,.176,.017],[-1,-.094,.253,.019],[-.63,-.08,.316,.024],[-.38,-.06,.37,.038],[-.202,-.034,.38,.027],[-.151,-.021,.03,.001]]);
  loft(face,0xffbf23,[[-1.698,-.211,.001,.002],[-1.678,-.142,.069,.026,.059],[-1.61,-.097,.134,.054,.047],[-1.48,-.086,.18,.081,.028],[-1.06,-.075,.251,.11,.012],[-.702,-.053,.313,.143,.016],[-.47,-.027,.344,.136,.015],[-.275,.004,.361,.058,.03],[-.179,.056,.032,.002]]);
  const eyes=[];
  for(let i of [-1,1]){
    ball(face,0xbd561e,i*.275,.024,-.818,.012,.021,.06).rotation.y=-i*.16;
    let eye=group(head,i*.354,.11,-.274);eye.rotation.y=-i*.729;
    ball(eye,0xffb235,0,0,0,.037,.131,.117);
    ball(eye,ink,i*.029,.006,0,.041,.111,.096);
    ball(eye,0x6e4031,i*.054,-.02,-.002,.019,.061,.059);
    ball(eye,0x101e2b,i*.06,.001,-.012,.022,.075,.063);
    ball(eye,white,i*.077,.043,-.039,.012,.029,.029);
    ball(eye,cream,i*.079,-.031,.017,.012,.013,.013);
    bake(eye);eyes.push(eye);
    ball(face,0xffc09b,i*.431,-.047,-.107,.016,.037,.068).rotation.y=-i*.34
  }
  // aviator goggles perched over forehead
  const goggles=group(face,0,.208,.002);goggles.rotation.x=.245;
  cyl(goggles,leather,0,0,0,.443,.499,.12,48).scale.z=1.054;
  for(let i of [-1,1]){
    box(goggles,brass,i*.454,.002,-.026,.032,.103,.138,.017);
    box(goggles,brown,i*.474,.003,-.026,.022,.057,.091,.01);
    const lens=group(goggles,i*.202,.023,-.387);lens.rotation.order='YXZ';lens.rotation.y=-i*.45;lens.rotation.x=.31;
    ring(lens,leather,0,0,0,.174,.047);
    ring(lens,brass,0,0,-.033,.169,.032);
    ring(lens,gold,0,0,-.062,.161,.01);
    ball(lens,0x11304a,0,0,-.049,.155,.155,.077);
    ball(lens,0x008a99,0,.029,-.063,.136,.121,.076);
    ball(lens,0x8af8f4,.031,.048,-.132,.07,.022,.009).rotation.z=-.48;
    ball(lens,white,-.047,.008,-.141,.019,.019,.006);
  }
  rod(goggles,brass,[-.06,.027,-.482],[.06,.027,-.482],.03);
  bake(face);
  const legs=[],wings=[];
  for(let i of [-1,1]){
    let crank=rod(root,brass,bb,seat,.034),pedal=box(root,ink,0,0,0,.23,.047,.18,.02),shin=rod(root,sun,bb,seat,.065,.049);
    let foot=group(root);
    ball(foot,sun,0,0,-.038,.12,.059,.189);
    for(let j=-1;j<=1;j++)ball(foot,0xffac21,j*.092,-.011,-.139,.057,.046,.124).rotation.y=-j*.189;
    bake(foot);legs.push({i,crank,pedal,shin,foot});
    let joint=group(body,i*.355,2.029,.228),arm=group(joint);
    let elbow=ball(arm,shade,i*.107,-.119,-.099,.151,.172,.398);elbow.rotation.x=-.28;
    for(let j=0;j<4;j++){
      let feather=ball(arm,j===0?0x273448:white,i*(.161-j*.008),-.334+.078*j,-.488+.112*j,.089,.082,.47-j*.035);
      feather.rotation.x=-.314-.037*j;feather.rotation.y=-i*.037*j
    }
    ball(arm,white,i*.096,-.071,-.037,.16,.169,.325).rotation.x=-.212;
    bake(arm);wings.push({i,joint})
  }
  // Continuous cloth strips. The outer edge trails behind the knot in the slipstream.
  const scarves=[0,1].map(j=>{
    const g=new T.BufferGeometry(),index=[],colors=[];
    const length=32;
    for(let i=0;i<=length;i++){
      const c=new T.Color(i===21||i>=24&&i<=26?0xffbc35:j?0xc6211b:red);
      for(let k=0;k<2;k++)colors.push(c.r,c.g,c.b);
      const a=2*i;
      if(i<length)index.push(a,a+1,a+2,a+2,a+1,a+3);
    }
    g.setIndex(index);g.setAttribute('color',new T.Float32BufferAttribute(colors,3));
    g.setAttribute('position',new T.BufferAttribute(new Float32Array((length+1)*6),3));
    const flag=new T.Mesh(g,new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide}));
    flag.castShadow=true;flag.frustumCulled=false;body.add(flag);
    return (t,turn)=>{
      const p=g.attributes.position;
      for(let i=0;i<=length;i++){
        const u=i/length,w=Math.sin(8*u-5*t+j);
        const x=.293+u*(.34+j*.1+turn*.53)+u*.187*Math.sin(t*3-5*u+j);
        const y=2.411+.236*Math.sin(2.17*u)+u*(.147+.327*j)+Math.sqrt(u)*.147*w;
        const z=.073+u*(j?1.435:2.034);
        const h=(j?.079:.116)*(1-.19*u);
        for(let k of [-1,1])p.setXYZ(i*2+(k===1?1:0),x+k*h*.48*w,y+k*h,z+(i===length?k*.062:0));
      }
      p.needsUpdate=true;
    }
  });
  return {root,head,animate(t,spin,air,flap,turn,menu){
    const a = spin * crankTurnsPerWheelTurn;
    for(let w of wheels)w.rotation.x=-spin;
    for(let {i,crank,pedal,shin,foot} of legs){
      const y=.642+i*Math.cos(a)*.206,z=.05-i*Math.sin(a)*.206;
      align(crank,[i*.182,.64,.05],[i*.182,y,z]);
      align(shin,[i*.291,1.55,.159],[i*.29,y+.105,z+.047]);
      pedal.position.set(i*.282,y,z);foot.position.set(i*.289,y+.063,z);foot.rotation.x=-.172*Math.sin(a)*i;
    }
    body.position.y=.018*Math.cos(2*a)+.016*Math.sin(t*2);
    head.rotation.y=-1.06*menu-.63*turn+.042*Math.sin(1.45*t);
    head.rotation.x=.034*Math.sin(2.8*t)+air*.139+.024*Math.cos(2*a);
    head.rotation.z=-.064*Math.cos(t*1.9)*menu;
    for(let e of eyes)e.scale.y=Math.max(.06,Math.min(1,Math.abs((t+1)%4.5-2)*13));
    for(let {joint,i} of wings){
      joint.rotation.y=-i*(1.16*air+.28*flap);joint.rotation.z=i*(.8*air+.54*flap);
    }
    for(let update of scarves)update(t,turn);
  }}
}
