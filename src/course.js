// Distances are measured along the centre of the bridge. Lanes 0,1,2 run left to right.
export const laneWidth=2.56, laneX=lane=>(lane-1)*laneWidth;
const {sin,cos,PI,exp,floor}=Math;
export function angle(s){
  if(s<=0)return 0;
  if(s<26)return .92*(1-cos(s*PI/26))*.5;
  if(s<42)return .92;
  if(s<100)return .285+.635*cos((s-42)*PI/58);
  const t=s-100;
  return -.35*cos(t/18)+.48*sin(t/39)*(1-exp(-t/12))+.115*sin(t/8)*(1-exp(-t/25));
}
export function elevation(s){
  if(s<0)return 0;
  return (1-cos(s/16))*1.72+1.53*sin(s/27)*(1-exp(-s/23))+.46*(1-cos(s/6));
}
export function grade(s){return Math.atan(elevation(s+.5)-elevation(s-.5))}
let points=new Map([[0,[0,0]]]),end=0,first=0;
export function trimPath(distance){
  while(first<distance-200)points.delete(first++);
}
export function resetPath(){points=new Map([[0,[0,0]]]);end=first=0}
export function path(s,x=0,h=0){
  while(s>end){
    let [x0,z0]=points.get(end),a=angle(end+.5);
    points.set(++end,[x0-sin(a),z0-cos(a)]);
  }
  let i=floor(s),p=s<=0?[0,-s]:points.get(i),q=s<=0?p:points.get(i+1)||p,a=angle(s);
  return [p[0]+(q[0]-p[0])*(s-i)+x*cos(a),elevation(s)+h,p[1]+(q[1]-p[1])*(s-i)-x*sin(a)]
}
export function speedAt(s){return 12.6+12.6*(1-exp(-s/820))}
export const jumpHeight=t=>Math.max(0,12*t-13*t*t);
export function makeCourse(rand=Math.random){
  const rows=new Map(),coins=[],obstacles=[],flights=[];
  let next=0,last=1,previous='start',nextFlight=160;
  function row(s){
    const k=2*floor(s/2);
    if(!rows.has(k))rows.set(k,{mask:7,edge:0});
    return rows.get(k)
  }
  function strip(start,end,mask){
    for(let s=start;s<end;s+=2)row(s).mask=mask;
    row(start-2).edge=7-mask;
    row(start-4).arrows=7-mask;
  }
  function object(s,lane,kind){obstacles.push({s,lane,kind});(row(s).items??=[]).push({s,lane,kind})}
  function coin(s,lane,height=0){coins.push({s,lane,h:height+1.24,taken:false})}
  function line(start,end,lane,step=3.6){for(let s=start;s<=end;s+=step)coin(s,lane)}
  function arc(s,lane){
    for(let t of [-.4,-.2,0,.2,.4])coin(s+t*speedAt(s),lane,jumpHeight(t+.46))
  }
  function opening(){
    line(5.15,21,1,3.5);
    line(26,42,0);object(35,1,'tower');object(35,2,'tower');
    line(46,50,0);for(let l=0;l<3;l++)object(59,l,'fence');arc(59,0);
    line(68,78,1);strip(82,88,0);arc(85,1);line(94,98,1);
    next=100
  }
  // The long spans are longer than one jump plus ledge grace. Coins trace two parabolas.
  function flight(v){
    const start=next+2*Math.ceil(.39*v),end=start+2*Math.ceil(.546*v);
    strip(start,end,0);
    const launch=start-.19*v;
    const gate=launch+.96*v;
    flights.push({start,end,gate,lane:last});
    row(gate).gate={s:gate,lane:last};
    line(next+1,launch-1.9,last);
    for(let i=0;i<=8;i++){
      const t=i*.19;
      coin(launch+t*v,last,t<.54?jumpHeight(t):Math.max(0,jumpHeight(.54)+(t-.54)*(11.6-13*(t-.54))));
    }
    next=end+2*Math.ceil(.374*v);
    line(launch+1.52*v+3.7,next-2,last);
    previous='flight';
    nextFlight=next+132+rand()*77;
  }
  function extend(to){
    if(!next)opening();
    while(next<to){
      const difficulty=1-exp(-(next-80)/580),v=speedAt(next),span=2*Math.round((34-difficulty*6+rand()*4)/2),s=next+span*.5;
      if(next>=nextFlight){flight(v);continue}
      const r=rand();
      let type=r<.25?'tower':r<.44?'split':r<.65?'gap':r<.83?'fence':'mixed';
      if(previous==='gap'&&type==='gap')type='split';
      if(previous===type&&rand()<.72)type=type==='tower'?'fence':'tower';
      let safe=(last+1+floor(rand()*2))%3;
      const leap=type==='gap'||type==='fence';
      if(leap){
        safe=last;
        if(type==='gap'){
          const width=2*floor(v*(.215+rand()*.076)),begin=2*floor((s-width/2)/2);
          strip(begin,begin+width,0)
        }else for(let l=0;l<3;l++)object(s,l,'fence');
        if(s-next>.45*v+4)coin(next+1,safe);
        arc(s,safe);
        if(next+span-s>.45*v+4)coin(next+span-3,safe);
      }else{
        if(type==='split'){
          const begin=2*floor((s-6)/2);strip(begin,begin+12,1<<safe);
        }else for(let l=0;l<3;l++)if(l!==safe)object(s,l,type==='mixed'&&l===(safe+1)%3?'fence':'tower');
        line(next+3,next+span-3,safe,v>19?4.5:3.8)
      }
      last=safe;previous=type;next+=span
    }
  }
  function discard(s){
    for(let k of rows.keys())if(k<s-40)rows.delete(k);
    while(flights.length&&flights[0].end<s-15)flights.shift();
    while(coins.length&&coins[0].s<s-8)coins.shift();
    while(obstacles.length&&obstacles[0].s<s-6)obstacles.shift();
  }
  return {row,extend,coins,obstacles,discard,flights}
}
