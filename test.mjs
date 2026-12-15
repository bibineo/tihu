import assert from 'node:assert/strict';
import {newRun} from './src/game.js';
import {resetPath, trimPath, path} from './src/course.js';
const seeded=n=>()=>((n=(Math.imul(1664525,n)+1013904223)>>>0)/4294967296);
const first=newRun();
first.step(5);
assert.equal(first.player.reason,'tower');
assert.equal(first.player.coins,5);
const second=newRun();
second.step(1.6);second.shift(-1);second.step(5);
assert.equal(second.player.reason,'fence');
const third=newRun();
third.shift(-1);third.step(4.08);third.jump();third.step(5);
assert.equal(third.player.reason,'gap');
const air=newRun();
air.jump();air.step(.5);air.jump();air.step(.25);
const vy=air.player.vy;
air.jump();assert.equal(air.player.vy,vy);
assert.equal(air.player.jumps,2);
air.step(.96);assert(air.player.grounded);
// Follow the coin paths with ordinary left/right and jump inputs, through the full speed curve.
for(let n=1;n<=9;n++){
  resetPath();
  const dt=1/[60,30,16][n%3];
  const run=newRun(()=>{},seeded(n));
  const {player:p,course}=run;
  let longJump=0,checks=0;
  while(!p.reason&&p.distance<10000){
    const d=p.distance,v=p.speed;
    const line=course.coins.find(c=>c.s>d+Math.min(8,v*.36));
    if((course.row(d).mask===7||p.y>0)&&line&&line.lane!==p.target)run.shift(Math.sign(line.lane-p.target));
    const f=course.flights.find(f=>f.start>d-v&&f.start<d+v);
    if(f){
      if(p.grounded&&d>=f.start-v*.19&&d<f.start)run.jump();
      if(p.jumps===1&&d>=f.start+v*(.22+.043*(n%6))){run.jump();longJump++}
    }else if(p.grounded){
      const fence=course.obstacles.find(o=>o.kind==='fence'&&o.s>d&&o.s<d+v*.48);
      if(fence||!course.row(d+v*.199).mask)run.jump();
    }
    trimPath(d);
    if(checks++%12===0){
      assert(path(d+180).every(Number.isFinite));
      assert(course.coins.length<100&&course.obstacles.length<38);
    }
    run.step(dt);
  }
  console.log(n,'distance',Math.round(p.distance),'speed',p.speed.toFixed(1),'coins',p.coins,'long jumps',longJump,'failure',p.reason);
  if(p.reason)console.log(p,course.flights[0],course.obstacles.slice(0,3),course.coins.slice(0,4));
  assert(!p.reason);assert(longJump>20);assert(p.coins>1000);
}
