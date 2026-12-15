'use strict';
// Only the island the player has just left can still be underwater.
let submergedIsland=0, lastShore=1, nightBefore=false;
const liftPanel=document.getElementById('elevator');
const floorInput=document.getElementById('floor-select');
const worldBar=document.getElementById('world-bar');
const islandSelect=document.getElementById('destination');
for(const [i,r] of regions.entries())islandSelect.add(new Option(`${i+1} · ${r.name}`,i+1));
islandSelect.addEventListener('change',()=>{route=Number(islandSelect.value);islandSelect.blur();});
function resetRealms(){
  submergedIsland=0;lastShore=1;deck.broken=false;
  Object.assign(player,{airborne:false,windFlight:false,landing:false});
  resetTower();resetClimate();nightBefore=false;
  floorInput.value=2;liftPanel.hidden=worldBar.hidden=true;
}
function updateWorldBar(){
  const ground=active&&!flightActive();
  worldBar.hidden=!ground;
  liftPanel.hidden=!ground||!room;
  if(!ground)return;
  setText(document.getElementById('climate'),climateLabel());
  setText(document.getElementById('wings'),player.airborne?'降落 F':'起飞 F');
  if(room)setText(document.getElementById('floor-now'),towerFloor()+' / 600 层');
  if(document.activeElement!==islandSelect&&Number(islandSelect.value)!==route)islandSelect.value=route;
}
function rideElevator(n){
  if(!room||!active||pausedAt!==null||player.reviveAt||flightActive())return;
  if(!Number.isInteger(n)||n<1||n>600)return showNotice('请选择 1 到 600 楼');
  towerTravel(n);floorInput.value=towerFloor();
  for(const t of targets)if(t.windowHouse===room)t.attackIn=.75;
  releaseInputs();updateWorldBar();displayEquipment();draw();
}
liftPanel.addEventListener('submit',e=>{e.preventDefault();floorInput.blur();rideElevator(Number(floorInput.value));});
for(const btn of liftPanel.querySelectorAll('[data-floor]'))btn.onclick=()=>{
  const n=btn.dataset.floor;rideElevator(n==='up'?Math.min(600,towerFloor()+1):n==='down'?Math.max(1,towerFloor()-1):Number(n));
};
function arriveShore(id){
  if(!id||id===lastShore)return;
  const old=lastShore;
  if(submergedIsland===old)submergedIsland=0;
  restoreTerrain(old);
  if(old===2)deck.broken=false;
  for(const key of searched){if(homes.some(h=>h.island===old&&(key===h.id||key.startsWith(h.id+':'))))searched.delete(key);}
  const prior=bosses[old-1];
  Object.assign(prior,{destination:null,stompAt:elapsed+16,quakeAt:0,windup:0,attackIn:3});
  prior.x=prior.zone.x;prior.z=prior.zone.z+9;
  lastShore=id;
  const boss=bosses[id-1];boss.quakeAt=elapsed+105;boss.stompAt=elapsed+16;
  if(route===id)route=id%regions.length+1;
  if(!drops.some(d=>regionId(d.x,d.z)===id)){
    if(drops.length>=7)drops.shift();
    drops.push({x:boss.zone.x-1.5,z:boss.zone.z-1,altitude:0,roll:dropCount++});
  }
  showNotice('抵达'+regions[id-1].name+' · '+regions[old-1].name+'已复原');
}
function warpIsland(){
  if(route===submergedIsland)return showNotice('这个岛在海底，先去另一座岛');
  const dst=regions[route-1],id=route;
  resetTower();room=null;releaseInputs();
  Object.assign(player,{x:dst.x,z:dst.z-5,elevation:0,jump:0,vy:0,airborne:false,windFlight:false,landing:false,water:0,shield:3,yaw:0,pitch:.085});
  hostileShots.length=dangerZones.length=0;camera.lastTime=undefined;
  arriveShore(id);rig();updateWorldBar();
}
function toggleWings(){
  if(room)return showNotice('到室外再展开飞行翼');
  player.landing=player.airborne&&!player.landing;
  player.airborne=true;
  player.vy=0;player.windFlight=false;
  showNotice(player.landing?'开始降落':'展开飞行翼 · 方向键移动 · F 降落');
}
function flyPlayer(dt){
  const lift=room?0:cycloneLift(player.x,player.z);
  if(lift>.25&&!player.airborne){player.airborne=player.windFlight=true;player.landing=false;}
  if(!player.airborne)return false;
  if(player.windFlight&&lift<=.25)player.landing=true;
  const target=player.landing?0:player.windFlight?Math.max(3,lift):12;
  player.jump+=clamp(target-player.jump,-7*dt,9*dt);
  player.vy=0;player.motion=0;
  const f=Number(down('KeyW')||down('ArrowUp'))-Number(down('KeyS')||down('ArrowDown'));
  const r=Number(down('KeyD')||down('ArrowRight'))-Number(down('KeyA')||down('ArrowLeft'));
  const step=dt*21/Math.max(1,Math.hypot(f,r)),s=Math.sin(player.yaw),c=Math.cos(player.yaw);
  const x=clamp(player.x+(s*f+c*r)*step,-48,349),z=clamp(player.z+(c*f-s*r)*step,-41,123);
  // Towers extend above flight altitude. Never land in a wall, tree or crate.
  if(!houseAt(x,z)&&!nearbyHouses(x,z).some(h=>Math.abs(h.x-x)<3.95&&Math.abs(h.z-z)<3.12)&&
     (player.jump>2||canWalk(x,z))){
    player.distance+=Math.hypot(x-player.x,z-player.z);player.x=x;player.z=z;
  }
  if(player.jump===0&&player.landing){
    const safe=islandNumber(player.x,player.z)?placeOutside(player.x,player.z,.5):null;
    if(safe){player.x=safe.x;player.z=safe.z;}
    player.airborne=player.windFlight=player.landing=false;
  }
  rig();return true;
}
function sinkShore(b){
  submergedIsland=b.island;
  if(b.island===2){deck.broken=true;deckOn=false;}
  for(const h of homes)if(h.island===b.island&&!h.collapse)collapseHouse(h,b,true);
  drops=drops.filter(d=>regionId(d.x,d.z)!==b.island);
  for(let i=targets.length-1;i>=0;i--)if(targets[i].island===b.island)targets.splice(i,1);
  dangerZones.length=hostileShots.length=0;
  for(let i=0;i<12;i++)bursts.push({x:player.x+Math.sin(i*2)*8,z:player.z+Math.cos(i*2)*8,y:.3,life:1.2,duration:1.2,radius:4.4});
  player.water=1;route=b.island%regions.length+1;
  showNotice('岛屿沉入海底！按 G 穿梭到下一座岛');
}
function smashCrate(d){
  d.broken=true;d.brokenAt=elapsed;d.weaponId=initialCount+d.roll%(weapons.length-initialCount);
  bursts.push({x:d.x,y:.66,z:d.z,life:.43,duration:.43,radius:1.7});
  showNotice('箱子被踩碎！靠近按 E 拾取'+weapons[d.weaponId].name);
}
function drawLooseGear(d){
  const age=Math.min(1,(elapsed-d.brokenAt)*1.7),y=.73+Math.sin(age*Math.PI)*1.36+.08*Math.sin(elapsed*3)+(d.lift||0);
  const t=transformAt(d.x,d.z,elapsed*1.6),w=weapons[d.weaponId];
  box(t,0,y,0,1.04,.18,.15,w.color);box(t,-.22,y-.12,0,.16,.27,.13,0x283948);
  box(t,.12,y+.095,0,.62,.045,.12,0x63fff4);
  for(let i=0;i<6;i++){
    const angle=i*1.047,dist=.3+age*.87;
    box(transformAt(d.x+Math.sin(angle)*dist,d.z+Math.cos(angle)*dist,angle),0,.05+Math.sin(age*Math.PI)*(.5+i*.1),0,.44,.09,.25,0xa27440);
  }
}
function titanTerrain(b){
  if(room||b.sleeping||!b.hp||b.island!==lastShore||submergedIsland||islandNumber(player.x,player.z)!==b.island)return;
  if(!b.quakeAt)b.quakeAt=elapsed+105;
  if(elapsed>=b.quakeAt){sinkShore(b);return;}
  const near=p=>Math.hypot(p.x-b.x,p.z-b.z)<3.8;
  if(b.island===2&&!deck.broken&&near(deck)){
    deck.broken=true;deckOn=false;showNotice('打碟台被踩碎，去另一个岛就能修复');
  }
  for(const d of drops)if(!d.broken&&!d.altitude&&!d.lift&&near(d))smashCrate(d);
  if(b.destination?.broken||b.destination?.roll!==undefined&&!drops.includes(b.destination))b.destination=null;
  if(elapsed>=(b.huntCrateAt||6)){
    b.huntCrateAt=elapsed+14;
    const crate=drops.find(d=>!d.broken&&!d.altitude&&islandNumber(d.x,d.z)===b.island);
    const obj=b.island===2&&!deck.broken?deck:crate;
    if(obj)b.destination=obj;
  }
}
function worldSleep(dt){
  const night=isNight();
  if(night!==nightBefore){
    for(const b of bosses){b.sleeping=night;b.windup=0;b.attackIn=2;}
    for(const t of targets)t.sleeping=night&&t.slot.n%3!==1;
    dangerZones.length=0;nightBefore=night;
  }
  for(const d of drops)d.lift=cycloneLift(d.x,d.z);
  for(const b of bosses){
    b.lift=b.island===lastShore?cycloneLift(b.x,b.z):0;
    if(b.quakeAt&&(b.sleeping||room||player.water>.1||!b.hp))b.quakeAt+=dt;
  }
}
function wakeByNoise(volume=1){
  for(const t of targets)if(t.sleeping&&distanceFromPlayer(t)<18*volume)t.sleeping=false;
  for(const b of bosses)if(b.sleeping&&distanceFromPlayer(b)<36*volume)b.sleeping=false;
}
function relocateSlot(t){
  const slot=t.slot;if(!slot)return;
  slot.returnAt=elapsed+5;
  slot.relocations=(slot.relocations||0)+1;
  const zone=regions[t.island-1];
  const places=homes.filter(h=>h.island===t.island&&!h.collapse&&h!==slot.windowHouse&&h!==room);
  const next=places.find(h=>!squads.some(s=>s.windowHouse===h));
  slot.windowHouse=next||null;
  if(next){slot.x=next.x-.67;slot.z=next.z-1.92;return;}
  const z=slot.relocations%2?13:-13;
  slot.x=zone.x+(slot.n-2)*1.35;slot.z=zone.z+z;
  if(Math.hypot(slot.x-t.x,slot.z-t.z)<3)slot.z=zone.z-z;
}
function starFizzle(t){
  const i=targets.indexOf(t);if(i<0)return;
  targets.splice(i,1);relocateSlot(t);
  bursts.push({x:t.x,y:t.y,z:t.z,life:.4,duration:.4,radius:.75});
  if(distanceFromPlayer(t)<18)showNotice('巡逻兵的星能反弹了！');
}
