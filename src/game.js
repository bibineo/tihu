import {laneWidth,laneX,makeCourse,speedAt} from './course.js';
export function newRun(events=()=>{},random=Math.random){
  const course=makeCourse(random);
  course.extend(180);
  const player={distance:0,x:0,target:1,y:0,vy:0,coins:0,jumps:0,grace:0,speed:speedAt(0),grounded:true,reason:null};
  let jumpBuffer=0;
  function shift(step){
    player.target=Math.max(0,Math.min(2,player.target+step));
  }
  function jump(){
    const p=player;
    if(p.jumps>=2){jumpBuffer=.115;return}
    p.jumps++;p.grounded=false;p.grace=0;p.vy=p.jumps===1?12:11.6;
    events(p.jumps===1?'jump':'flap')
  }
  function fail(reason){player.reason=reason;events('end')}
  function update(dt){
    const p=player;
    if(p.reason)return;
    p.speed=speedAt(p.distance);
    p.distance+=p.speed*dt;
    const s=p.distance;
    course.extend(s+172);
    const delta=laneX(p.target)-p.x;
    p.x+=Math.sign(delta)*Math.min(13.8*dt,Math.abs(delta)*(1-Math.exp(-24*dt)));
    let mask=course.row(s).mask, supported=false;
    for(let lane=0;lane<3;lane++){
      if(mask&(1<<lane)&&Math.abs(p.x-laneX(lane))<laneWidth*.5+.075)supported=true
    }
    if(!p.grounded){
      p.y+=p.vy*dt-13*dt*dt;p.vy-=26*dt;
      if(p.y<=0){
        if(!supported){fail('gap');return}
        p.y=0;p.vy=0;p.jumps=0;p.grounded=true;events('land');
        if(jumpBuffer>0){jumpBuffer=0;jump()}
      }
    }else if(!supported){
      p.grace+=dt;
      if(p.grace>.096){fail('gap');return}
    }else p.grace=0;
    jumpBuffer=Math.max(0,jumpBuffer-dt);
    for(let o of course.obstacles){
      if(o.s>s+1.08)break;
      let tower=o.kind==='tower';
      if(Math.abs(s-o.s)<(tower?1.07:.854)&&Math.abs(laneX(o.lane)-p.x)<(tower?1.1:1.262)&&(tower||p.y<1.11)){
        fail(o.kind);return
      }
    }
    for(let coin of course.coins){
      if(coin.s>s+1.18)break;
      if(!coin.taken&&Math.abs(coin.s-s)<1.18&&Math.abs(laneX(coin.lane)-p.x)<1.02&&Math.abs(coin.h-(p.y+1.24))<1.53){
        coin.taken=true;p.coins++;events('coin',coin)
      }
    }
    course.discard(s)
  }
  return {player,course,jump,shift,step(dt){while(dt>0&&!player.reason){const h=Math.min(dt,.008);update(h);dt-=h}}}
}
