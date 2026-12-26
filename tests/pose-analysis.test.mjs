import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {calculateAngle,canCountReps,createPoseTracker,evaluatePoseFrame,getPoseProfile,resetPoseTracking} from '../dist/pose-analysis.js';

// Project a known joint angle into camera coordinates. Distinct tests exercise
// temporal behavior, confidence, framing and view, not just a formula mirror.
export function pose(angle,{joint='knee',visibility=.99,width=640,height=480}={}) {
  const pts=Array.from({length:33},()=>({x:.5,y:.5,visibility,presence:.99}));
  const put=(i,x,y)=>{pts[i]={x:x*height/width,y,visibility,presence:.99};pts[i+1]={...pts[i]};};
  put(11,.32,.18);put(23,.32,.48);put(25,.32,.7);put(27,.32,.92);
  put(13,.32,.43);put(15,.32,.66);
  const jointIds={knee:[23,25,27],elbow:[11,13,15],hip:[11,23,25],shoulder:[23,11,13]}[joint];
  const [a,b,c]=jointIds,center=pts[b],first=pts[a];
  const theta=Math.atan2(first.y-center.y,(first.x-center.x)*width/height)+angle*Math.PI/180;
  const x=center.x*width/height+.2*Math.cos(theta),y=center.y+.2*Math.sin(theta);
  put(c,x,y);
  return pts;
}
function feed(tracker,angle,frames=10,options={}){
  let result;
  const joint=tracker.profile.joint;
  for(let i=0;i<frames;i++){
    tracker.testTime=(tracker.testTime??-100)+100;
    result=evaluatePoseFrame(pose(angle,{joint,...options}),tracker,{timestamp:tracker.testTime,width:640,height:480,...options});
  }
  return result;
}
test('angles use pixel proportions, reject degenerate joints, and remain finite',()=>{
  assert.equal(calculateAngle({x:0,y:0},{x:0,y:1},{x:1,y:1}),90);
  assert.equal(calculateAngle({x:0,y:0},{x:0,y:0},{x:1,y:1}),null);
  assert.equal(calculateAngle(null,{},{}),null);
  const wide=feed(createPoseTracker({id:'squat-barre'}),110,12,{width:1280,height:720});
  const portrait=feed(createPoseTracker({id:'squat-barre'}),110,12,{width:720,height:1280});
  assert.equal(wide.angle,110);assert.equal(portrait.angle,110);
});
test('a rep requires a full excursion and return; holding or starting at the bottom never counts',()=>{
  // Leg press: only the knee moves, like the fixture. The first two reps are counted together.
  const t=createPoseTracker({id:'presse-cuisses'});
  assert.equal(feed(t,90).reps,0);
  assert.equal(feed(t,175).reps,0);
  assert.equal(feed(t,130).reps,0);
  assert.equal(feed(t,175).reps,0);
  assert.equal(feed(t,90).phase,'target');
  assert.equal(feed(t,90,20).reps,0);
  assert.equal(feed(t,175).reps,0);
  assert.equal(feed(t,175,20).reps,0);
  feed(t,90);assert.equal(feed(t,175).reps,2);
  feed(t,90);assert.equal(feed(t,175).reps,3);
});
test('a clip that starts moving during calibration retains its initial standing position',()=>{
  const t=createPoseTracker({id:'presse-cuisses'});
  const first=feed(t,175,4);
  assert.equal(first.phase,'calibrating');
  feed(t,90,12);
  feed(t,175,10);feed(t,90,12);
  assert.equal(feed(t,175,10).reps,2);
});
test('low visibility, missing joints, lost tracking and camera cuts never validate a rep',()=>{
  const t=createPoseTracker({id:'squat-barre'});
  feed(t,175);feed(t,90);
  const lost=evaluatePoseFrame(null,t,{timestamp:2100});
  assert.equal(lost.formScore,null);assert.equal(lost.angle,null);assert.equal(lost.detected,false);
  assert.equal(feed(t,175).reps,0);
  assert.equal(feed(t,90,10,{visibility:.2}).detected,false);
  assert.equal(feed(t,175).reps,0);
  const partial=pose(90);partial[25]=undefined;partial[26]=undefined;
  assert.equal(evaluatePoseFrame(partial,t).detected,false);
  feed(t,175);feed(t,90);t.testTime+=4000;
  assert.equal(feed(t,175).reps,0);
});
test('jitter, a single bad frame, and a partial cycle cannot increment the counter',()=>{
  const t=createPoseTracker({id:'machine-bicep-curl'});
  feed(t,175);
  for(let i=0;i<20;i++){feed(t,60,1);feed(t,175,1);}
  assert.equal(t.reps,0);
  t.testTime+=8000;
  for(let i=0;i<2;i++){feed(t,175);feed(t,40);}feed(t,175);
  assert.equal(t.reps,2);
});
test('leg extension counts flexed → extended → flexed; leg curl uses the opposite cycle',()=>{
  const ext=createPoseTracker({id:'leg-extension'}),curl=createPoseTracker({id:'leg-curl-couche'});
  for(let i=0;i<2;i++){feed(ext,90);feed(ext,175);}assert.equal(feed(ext,90).reps,2);
  for(let i=0;i<2;i++){feed(curl,175);feed(curl,70);}assert.equal(feed(curl,175).reps,2);
});
test('a side cannot silently change during a cycle; reset clears calibration and counters',()=>{
  const t=createPoseTracker({id:'curl-barre'});feed(t,175);feed(t,60);
  const pts=pose(60,{joint:'elbow'});[11,13,15,23].forEach(i=>pts[i].visibility=.1);
  assert.equal(evaluatePoseFrame(pts,t).detected,false);
  assert.equal(t.phase,'waiting');assert.equal(t.side,null);
  t.reps=3;resetPoseTracking(t,true);assert.equal(t.reps,0);assert.equal(t.baseline,null);
});
test('unsupported exercises have a guide without invented squat rules or quality scores',()=>{
  for(const id of ['crunch','mollets-debout','ecarte-halteres','oiseau-halteres','unknown']){
    const ex={id,group:'Jambes'},t=createPoseTracker(ex);
    assert.equal(getPoseProfile(ex).supported,false);
    const ev=evaluatePoseFrame(pose(90),t);
    assert.equal(ev.phase,'unsupported');assert.equal(ev.formScore,null);assert.equal(ev.reps,0);
  }
  const catalog=JSON.parse(fs.readFileSync(new URL('../dist/data/exercises.json',import.meta.url)));
  for(const ex of catalog)assert.ok(getPoseProfile(ex).setup && getPoseProfile(ex).cue);
  assert.equal(catalog.filter(e=>e.essential&&getPoseProfile(e).supported).length,26);
});
test('a frontal view is refused for side-on measurements',()=>{
  const t=createPoseTracker({id:'squat-barre'}),pts=pose(175);
  pts[11].x=.2;pts[12].x=.6;
  const ev=evaluatePoseFrame(pts,t,{width:640,height:480});
  assert.equal(ev.detected,false);assert.match(ev.feedback,/profil/);
});
test('a persistent upper-arm drift gets a correction, but a single noisy frame does not',()=>{
  const t=createPoseTracker({id:'curl-barre'});feed(t,175);
  const moved=pose(60,{joint:'elbow'});
  // Move elbow and wrist together: elbow flexion remains the same, while
  // the upper arm drifts relative to its initial torso angle.
  for(const i of [13,14,15,16])moved[i].x+=.17;
  let ev=evaluatePoseFrame(moved,t,{width:640,height:480,timestamp:t.testTime+=100});
  assert.notEqual(ev.status,'warn');
  for(let i=0;i<8;i++)ev=evaluatePoseFrame(moved,t,{width:640,height:480,timestamp:t.testTime+=100});
  assert.equal(ev.status,'warn');assert.match(ev.feedback,/haut du bras/);
  assert.ok(ev.segments.some(s=>!s.ok));assert.equal(ev.formScore,null);
});
test('reps still count when the view is refused for form, and each new count is spoken once',()=>{
  const t=createPoseTracker({id:'presse-cuisses'}),spoken=[];let last;
  for(const angle of [175,90,175,90,175])for(let i=0;i<10;i++){
    const pts=pose(angle);pts[11].x=.2;pts[12].x=.6;
    last=evaluatePoseFrame(pts,t,{width:640,height:480,timestamp:t.testTime=(t.testTime??-100)+100});
    if(last.voiceAlert)spoken.push(last.voiceAlert);
  }
  assert.equal(last.detected,false);assert.equal(last.reps,2);assert.deepEqual(spoken,['2']);
  resetPoseTracking(t,true);
  assert.equal(evaluatePoseFrame(null,t,{timestamp:t.testTime+100}).reps,0);
});
test('no count on the bench, where the model loses the person lying down',()=>{
  for(const id of ['developpe-couche-barre','machine-bench-press','triceps-couche']){
    assert.equal(canCountReps({id}),false);
    const t=createPoseTracker({id});
    for(let i=0;i<3;i++){feed(t,175);feed(t,60);}
    assert.equal(feed(t,175).reps,0);
  }
  for(const id of ['pompes','squat-barre','tractions'])assert.equal(canCountReps({id}),true);
  assert.equal(canCountReps({id:'crunch'}),false);
});
