'use strict';
const weapons = [
  {name:'步枪',interval:.15,reach:85,damage:4,length:.87,color:0x303733,speed:103,size:1,tint:'#ffbd56'},
  {name:'短卡宾枪',interval:.24,reach:62,damage:4,length:.58,color:0x444b48,speed:89,size:.92,tint:'#f2ca88',count:2},
  {name:'空投战术步枪',interval:.095,reach:105,damage:3,length:1.02,color:0x9f8250,speed:125,size:1.02,tint:'#ffb333'},
  {name:'冲锋枪',interval:.065,reach:55,damage:2,length:.52,color:0x435367,speed:80,size:.82,tint:'#ffc783'},
  {name:'精准步枪',interval:.48,reach:140,damage:16,length:1.16,color:0x675b47,speed:165,size:1.26,tint:'#ffdf90'},
  {name:'风暴散射枪',interval:.55,reach:46,damage:5,length:.78,color:0x734b40,speed:75,size:.84,tint:'#ff985c',count:7},
  {name:'霜影步枪',interval:.21,reach:95,damage:5,length:.93,color:0x3e718a,speed:94,size:1.2,tint:'#8becff',frost:true},
  {name:'赤焰重炮',interval:.68,reach:88,damage:18,length:1.04,color:0xb65335,speed:60,size:1.46,tint:'#ff783e',splash:true},
  {name:'海岸手枪',interval:.18,reach:53,damage:6,length:.21,color:0x3b4c51,speed:93,size:1.04,tint:'#e2be89'}
];
const initialCount=weapons.length;
const available=new Set();
for(const [name,base,color,tint] of [
  ['潮汐双星',1,0x307989,'#70fff3'],['日冕散射枪',5,0xd59430,'#ffda5e'],
  ['珊瑚短枪',8,0xc25346,'#ff8274'],['深蓝冰锋',6,0x23466f,'#76caff'],
  ['流星重炮',7,0x723f76,'#ef90ff'],['极光速射枪',3,0x458858,'#7affa5'],
  ['云顶长弓',4,0x646577,'#c9afff']
]){const w=weapons[base];weapons.push({...w,name,color,tint,interval:w.interval*.87,damage:w.damage+5,speed:w.speed*1.15});}
const supplyKit=['头盔','防弹衣','背包','手套','护膝','黄金弹','强化手雷','黄金篮球','雷达','急救包','修甲包','冲刺器','空投信标'];
const variety=initialCount+supplyKit.length;
let equipped=false, pausedAt=null, inventoryOpen=false;
let inventoryUntil=0, dashLeft=0, dashWait=0, boxes=0;
const impacts=[];
const searched=new Set();
let room=null;
function resetKit() {
  Object.assign(player,{elevation:0,armor:0,maxArmor:0,meds:0,repairs:0,beacons:0,jump:0,vy:0});
  held='empty'; equipped=hasEnhancedGrenade=hasGoldRounds=inventoryOpen=false;
  pausedAt=room=null;
  inventoryUntil=dashLeft=dashWait=boxes=0;
  available.clear();searched.clear(); impacts.length=0;
  setText(document.getElementById('pause'),'暂停 P');
}
function togglePause() {
  if(pausedAt===null)pausedAt=performance.now();
  else {
    const delay=performance.now()-pausedAt;
    started+=delay;previous+=delay;pausedAt=null;
  }
  const cursor=aim.client;
  releaseInputs();
  if(cursor){aim.client=cursor;if(pausedAt===null)pointAim(cursor);}
  setText(document.getElementById('pause'),pausedAt===null?'暂停 P':'继续 P');
  draw();
}
function changeEquipment(code) {
  if(!active)return;
  if(code==='KeyP')return togglePause();
  if(pausedAt!==null||player.reviveAt)return;
  if(flightActive()){
    flightAction(code);
    return;
  }
  if(['KeyO','KeyL','KeyK'].includes(code))return;
  if(code==='KeyF')return toggleWings();
  if(code==='KeyG')return warpIsland();
  if(['KeyZ','KeyV','KeyN','KeyX'].includes(code)){cycleClimate(code);worldSleep(0);updateWorldBar();return;}
  if(code==='KeyM')return nextRoute();
  if(code==='KeyT')return switchDeck();
  const previousItem=held;
  if(code==='KeyC') {
    if(player.jump===0&&!player.vy){player.vy=7.35;sound(180,290,.085,'sine',.055);}
  } else if(code==='KeyE')pickUpSupply();
  else if(!equipped)showNotice('先按 E 拾取空投，自动穿戴全套装备');
  else if(code==='KeyH')held=held==='grenade'?'gun':'grenade';
  else if(code==='KeyJ'){
    if(held==='gun'&&available.size){do{weaponIndex=(weaponIndex+1)%weapons.length;}while(!available.has(weaponIndex));}
    held='gun';
  } else if(code==='KeyB')held=held==='ball'?'gun':'ball';
  else if(code==='KeyI'){
    inventoryOpen=!(inventoryOpen||elapsed<inventoryUntil);
    inventoryUntil=0;
  } else if(code==='KeyQ'){
    if(room||submergedIsland===regionId(player.x,player.z))showNotice('请在岛上空地呼叫空投');
    else {
      rig();spawnDrop(-1.5,4);
      showNotice('增援空投即将落地');
    }
  } else if(code.startsWith('Shift')&&!dashWait){
    dashLeft=.72;dashWait=4;sound(240,80,.17,'triangle',.06);
  }
  if(held==='gun'&&code!=='KeyE'&&(previousItem!=='gun'||code==='KeyJ')){
    sound(420,660,.09,'triangle',.06);
    wakeByNoise(.7);
  }
  firePending=false;
  displayEquipment();
}
function displayEquipment(){
  setText(ui.weapon,!equipped?'空手':held==='gun'?weapon().name:held==='grenade'?'强化手雷':'黄金篮球');
  setText(ui.ammo,!equipped?'无装备':held!=='gun'?'投掷 ∞':'黄金弹 ∞');
  setText(ui['grenade-status'],equipped?'强化手雷 ∞':'');
  setText(ui.loot,equipped?'黄金篮球 ∞':'');
  setText(ui.status,supplyStatus());
  setText(document.getElementById('vitals'),'生命 '+(player.immortal?'∞':player.hp)+'　'+floorName()+(equipped?'　护甲 '+(player.immortal?'∞':player.armor):''));
}
function nearbySupply(){
  if(room){
    if(onSteps())return null;
    const id=towerLootId(room,player.elevation>0);
    const upper=player.elevation>0;
    return searched.has(id)?null:{...room,id,indoor:true,upper,weaponId:towerWeapon(room,upper)};
  }
  let nearest=null,distance=pickupRadius;
  for(const drop of drops){
    const d=distanceFromPlayer(drop);
    if(!player.airborne&&!drop.lift&&drop.altitude<=0&&d<=distance&&obstruction(player.x,1,player.z,drop.x-player.x,0,drop.z-player.z)>1){nearest=drop;distance=d;}
  }
  return nearest;
}
function supplyStatus(){
  if(!deck.broken&&distanceFromPlayer(deck)<3.6)return 'T 打碟 · 再按一次停止';
  const nearby=nearbySupply();
  if(nearby?.indoor)return 'E 收取'+floorName()+'补给 · '+weapons[nearby.weaponId].name;
  if(noticeLeft>0)return notice;
  if(room&&player.elevation===stairs.height)return '二楼窗口 · 鼠标瞄准，右键拖动转身';
  if(room)return floorHint();
  if(nearby)return nearby.broken?'E 拾取散落的'+weapons[nearby.weaponId].name:'按 E 一键拾取并穿戴';
  if(player.water>.15)return '正在游泳 · 沿金色箭头前进';
  if(held==='ball')return 'C 跳起后点击左键 · 最多击倒同岛 6 人';
  const closest=Math.min(...drops.map(distanceFromPlayer));
  return Number.isFinite(closest)?'最近空投 '+Math.ceil(closest)+' 米':'等待下一次空投';
}
function spawnDrop(side,ahead){
  const {sine,cosine}=camera;
  const spot=placeOutside(player.x+cosine*side+sine*ahead,player.z-sine*side+cosine*ahead,1.06);
  const center=regions[regionId(player.x,player.z)-1];
  const landing=spot||{x:center.x-1.5,z:center.z-1};
  // A repeated call replaces the crate instead of stacking identical meshes.
  drops=drops.filter(d=>Math.hypot(d.x-landing.x,d.z-landing.z)>2.4);
  drops.push({...landing,altitude:rules.dropHeight,roll:dropCount++});
  if(drops.length>7)drops.shift();
}
function pickUpSupply(){
  const drop=nearbySupply();
  if(!drop)return showNotice('走近落地的空投箱再按 E');
  if(drop.indoor){searched.add(drop.id);available.add(drop.weaponId);}
  else drops.splice(drops.indexOf(drop),1);
  if(drop.broken)available.add(drop.weaponId);
  else if(!drop.indoor)for(let i=0;i<initialCount;i++)available.add(i);
  boxes++;
  const first=!equipped;
  equipped=hasGoldRounds=hasEnhancedGrenade=true;
  balls++;
  player.maxArmor=player.immortal?Infinity:100;
  player.armor=player.maxArmor;
  player.meds=player.repairs=player.beacons=Infinity;
  score+=first?25:100;
  if(first||drop.indoor||drop.broken){weaponIndex=drop.weaponId??2;held='gun';wakeByNoise(.7);}
  inventoryUntil=elapsed+1.5;
  showNotice(drop.broken?'捡到 '+weapon().name:drop.indoor?floorName()+' · 已装备'+weapon().name:'空投已收取 · J 换枪 / B 黄金篮球');
  sound(540,920,.17,'triangle',.09);
}
function movePlayer(dt){
  dashLeft=Math.max(0,dashLeft-dt);dashWait=Math.max(0,dashWait-dt);
  const oldHeight=player.jump;
  player.jump=Math.max(0,player.jump+player.vy*dt-10*dt*dt);
  player.vy=player.jump?player.vy-20*dt:0;
  limitHeadroom();
  if(oldHeight&&!player.jump)sound(96,45,.1,'triangle',.09);
  const strafe=Number(down('KeyD')||down('ArrowRight'))-Number(down('KeyA')||down('ArrowLeft'));
  const forward=Number(down('KeyW')||down('ArrowUp'))-Number(down('KeyS')||down('ArrowDown'));
  const mag=Math.hypot(strafe,forward);
  rig();
  const x0=player.x,z0=player.z,level=player.elevation;
  const along=camera.cosine*forward-camera.sine*strafe;
  const atFlight=room&&x0-room.x>=stairs.left&&z0-room.z>=stairs.start-.16&&z0-room.z<=stairs.end+.16;
  if(mag){
    const speed=player.water>.05?(dashLeft?10:6.6):atFlight?(along<0?.68:.78):room?3.45:dashLeft?20:rules.speed;
    const step=speed*dt/mag;
    const {x,z}=player;
    const nx=x+(camera.sine*forward+camera.cosine*strafe)*step;
    const nz=z+(camera.cosine*forward-camera.sine*strafe)*step;
    // Subdivide slow frames too, so crossing a doorway or a stair never skips a landing.
    const pieces=Math.max(1,Math.ceil(Math.hypot(nx-x,nz-z)/.095));
    for(let i=0;i<pieces;i++){
      const sx=player.x+(nx-x)/pieces,sz=player.z+(nz-z)/pieces;
      if(canWalk(sx,player.z))player.x=sx;
      if(canWalk(player.x,sz))player.z=sz;
      updateFloor();
    }
  }
  room=houseAt(player.x,player.z);
  const dx=player.x-x0,dz=player.z-z0,moved=Math.hypot(dx,dz);
  const wasMoving=moved>1e-7;
  const mix=1-Math.exp(-dt*(wasMoving?17:12));
  const strength=wasMoving?(atFlight?.48:room?.72:1):0;
  player.motion+=(strength-player.motion)*mix;
  if(player.motion<.001)player.motion=0;
  if(wasMoving){
    player.distance+=moved;
    player.stride=(player.stride+moved*(room?2.85:dashLeft?.93:1.24))%(2*Math.PI);
    player.side+=((dx*camera.cosine-dz*camera.sine)/moved-player.side)*mix;
    player.forward+=((dz*camera.cosine+dx*camera.sine)/moved-player.forward)*mix;
  }
  if(atFlight&&Math.abs(dz)>.00001){
    player.stepDir=Math.sign(dz);player.settle=0;
    if(!player.jump&&Math.round(level/rise)!==Math.round(player.elevation/rise)){
      const step=Math.round(player.elevation/rise);
      sound((dz>0?152:119)+step%2*14,48,.084,'triangle',.045);
    }
  }else player.settle=clamp(player.settle+dt*5,0,1);
  if(wasMoving)rig();
}
