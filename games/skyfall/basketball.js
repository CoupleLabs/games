'use strict';
// One ball, one release. The player's wrists and the free ball share a centre at separation.
const ballRadius=.148;
const hoopGravity=9.81;
let shotMotion=null;
function beginJumper(){
  const jumping=player.jump>.01||player.vy>0;
  shotMotion={age:0,windup:jumping?.235:.39,jumping,released:false,refill:0};
}
function shootingPose(){
  const m=shotMotion;
  const t=m?clamp(m.age/m.windup,0,1):0;
  const after=m?Math.max(0,m.age-m.windup):0;
  const ease=(a,b,v)=>smoothStep(clamp((v-a)/(b-a),0,1));
  const dip=ease(0,.26,t)*(1-ease(.26,.78,t));
  const lift=ease(.17,.76,t),extend=clamp((t-.68)/.32,0,1)**1.65;
  const flick=ease(0,.115,after),relax=ease(.17,.49,after);
  const refill=grenades.some(g=>g.ball)?0:m&&m.released?m.refill:1;
  return {dip,lift:lift*(1-relax),extend:extend*(1-relax),flick:flick*(1-relax),relax,refill,visible:refill>0,
    crouch:m&&!m.jumping&&!player.jump&&!room&&!player.water?dip:0};
}
// The shooting palm supports the underside. The guide hand opens to the side before release.
function basketballHands(pose,side,arms,body,ball){
  const {lift,extend,flick,relax,refill}=pose;
  const shooting=side>0;
  const hand=shooting?
    [ball[0]+.034,ball[1]-.158+.025*flick,ball[2]-.074+.063*flick]:
    [ball[0]-.173-.19*extend,ball[1]-.047-.29*extend,ball[2]-.028-.097*extend];
  const rest=[side*.29,-.38,.14];
  const weight=shotMotion?.released?relax*(1-smoothStep(refill)):1-refill;
  const wrist=arms(hand.map((v,i)=>v+(rest[i]-v)*weight));
  const shoulder=body([side*.19,1.386,.003]);
  // Two-link arm with an outward elbow pole. Keep both bones the same length as the player model.
  const line=wrist.map((v,i)=>v-shoulder[i]);
  const d=Math.max(.01,Math.hypot(...line)),axis=line.map(v=>v/d);
  const pole=arms([side*(.44-.09*lift),-.34+.25*lift,.17+.24*lift]);
  const dot=axis.reduce((sum,v,i)=>sum+v*(pole[i]-shoulder[i]),0);
  const across=pole.map((v,i)=>v-shoulder[i]-dot*axis[i]);
  const along=(d*d+.30**2-.267**2)/(2*d);
  const bend=Math.sqrt(Math.max(0,.30**2-along**2))/Math.max(.001,Math.hypot(...across));
  const elbow=shoulder.map((v,i)=>v+axis[i]*along+across[i]*bend);
  return {elbow,hand:wrist,paddle:0};
}
function basketballFlight(){
  const [x,y,z]=releasePoint();
  const [dx,dy,dz]=aimVector(34);
  const {fraction}=firstImpact(camera,dx,dy,dz);
  const ax=camera.x+dx*fraction-x,az=camera.z+dz*fraction-z;
  const targetY=Math.max(ballRadius,camera.y+dy*fraction);
  const distance=Math.hypot(ax,az);
  // Solve the upward and downward portions separately so the top is always above both endpoints.
  const rise=clamp(.25+.105*distance,.48,3.35);
  const apex=Math.max(y,targetY)+rise;
  const up=Math.sqrt(2*(apex-y)/hoopGravity);
  const time=up+Math.sqrt(2*(apex-targetY)/hoopGravity);
  const landing=up+Math.sqrt(2*(apex-ballRadius)/hoopGravity);
  return {x,y,z,vx:ax/time,vy:hoopGravity*up,vz:az/time,age:0,
    lifetime:landing+.08,gravity:hoopGravity,ball:true,spinRate:clamp(distance/time*.94,7.4,14.5),
    slam:shotMotion.jumping||player.jump>.01,island:regionId(player.x,player.z)};
}
function updateJumper(dt){
  if(held!=='ball'||player.reviveAt){shotMotion=null;return;}
  const m=shotMotion;
  if(!m)return;
  m.age+=dt;
  if(!m.released&&m.age+1e-8>=m.windup){
    // Sample the exact end of the arm extension, before the follow-through begins.
    const over=Math.max(0,m.age-m.windup);
    m.age=m.windup;
    const ball=basketballFlight();
    m.age+=over;m.released=true;
    if(!over||advanceProjectile(ball,over,true))grenades.push(ball);
    sound(340,130,.125,'triangle',.065);
  }
  if(m.released&&m.age>=m.windup+.49&&!grenades.some(g=>g.ball)){
    m.refill=Math.min(1,m.refill+dt/.19);
    if(m.refill>=1)shotMotion=null;
  }
}
