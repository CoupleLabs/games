'use strict';
const immortalChoice=document.getElementById('immortal');
const hostileShots=[],dangerZones=[];
const gruntPoints=600;
function resetCombat(){
  hostileShots.length=dangerZones.length=0;
  Object.assign(player,{immortal:immortalChoice.checked,hp:300,maxHp:300,armor:0,maxArmor:0,shield:3,
    hurt:0,lastHit:0,downs:0,reviveAt:0,shots:0,taken:0,warning:''});
  if(player.immortal)player.hp=player.maxHp=Infinity;
}
function hurtPlayer(damage,source){
  if(player.reviveAt||player.shield>0||player.immortal)return;
  const absorbed=Math.min(player.armor,damage);
  player.armor-=absorbed;
  player.hp=Math.max(0,player.hp-(damage-absorbed));
  player.hurt=.38;player.lastHit=elapsed;player.taken+=damage;
  player.warning=source+'  −'+damage;
  sound(162,66,.12,'triangle',.055);
  if(player.hp>0)return;
  player.downs++;player.reviveAt=elapsed+1;
  releaseInputs();inventoryOpen=false;inventoryUntil=0;
}
function updateLife(dt){
  player.hurt=Math.max(0,player.hurt-dt);
  player.shield=Math.max(0,player.shield-dt);
  if(!player.reviveAt)return;
  if(elapsed+1e-8<player.reviveAt)return;
  if(submergedIsland)warpIsland();
  resetTower();player.airborne=player.windFlight=player.landing=false;
  const id=regionId(player.x,player.z),zone=regions[id-1];
  Object.assign(player,{hp:player.maxHp,armor:player.maxArmor,reviveAt:0,shield:3,water:0,x:zone.x,z:id===2?54:zone.z-5,
    vy:0,jump:0,yaw:0,pitch:.085,stride:0,motion:0,elevation:0,settle:0,stepDir:0});
  dashLeft=0;room=null;camera.lastTime=undefined;
  releaseInputs();rig();showNotice('满血回归 · 3 秒保护');
}
function playerChest(){return player.elevation+player.jump+1.07-player.water*.73;}
function updateGrunt(t,dt){
  t.y=t.windowHouse?4.1:.9+cycloneLift(t.x,t.z);
  if(t.sleeping){t.engaged=false;t.firing=0;return;}
  if(t.misfire>0){t.misfire-=dt;if(t.misfire<=0)starFizzle(t);return;}
  t.firing=Math.max(0,(t.firing||0)-dt);
  t.attackIn=(t.attackIn??(1.4+t.slot.n*.41))-dt;
  const d=distanceFromPlayer(t);
  t.engaged=d<(t.windowHouse?35:24)&&!player.reviveAt;
  if(t.frost>0){t.frost-=dt;return;}
  if(Math.abs(t.x-t.slot.x)>1.7&&(t.x-t.slot.x)*t.vx>0)t.vx*=-1;
  if(Math.abs(t.z-t.slot.z)>1.5&&(t.z-t.slot.z)*t.vz>0)t.vz*=-1;
  if(t.windowHouse){
    if(t.windowHouse.collapse)return;
    t.x=t.windowHouse.x-.72+Math.sin(elapsed*.71+t.island)*.68;
    t.z=t.windowHouse.z-1.98;
    t.vx=Math.cos(elapsed*.71+t.island)*.48;t.vz=0;
    if(t.windowHouse===room){
      // A guard can move to the landing to keep sight of a climbing visitor.
      const upstairs=player.elevation>=stairs.height;
      t.x=room.x+(upstairs?1.01:2.42);t.z=room.z+(upstairs?1.82:1.26);
    }
  }else patrol(t,dt);
  if(!t.engaged||t.attackIn>0)return;
  const y=t.y+.39,dx=player.x-t.x,dz=player.z-t.z,dy=playerChest()-y;

  t.attackIn=.25;
  if(obstruction(t.x,y,t.z,dx,dy,dz,.04)<=1)return;
  // In the game an inverted star emitter fizzles out instead of firing at the player.
  t.attempts=(t.attempts||0)+1;
  t.reversed=(t.attempts+t.slot.n*3)%17===0;
  if(t.reversed){t.misfire=.75;t.engaged=false;return;}
  t.burst=(t.burst||0)+1;
  t.attackIn=t.burst%3?.12:3.2+t.slot.n*.21;t.firing=.12;
  const speed=13/Math.max(.1,Math.hypot(dx,dy,dz));
  hostileShots.push({x:t.x,y,z:t.z,vx:dx*speed,vy:dy*speed,vz:dz*speed,ttl:2});
  if(d<16)sound(330,100,.068,'triangle',.028);
}
function updateIncoming(dt){
  for(let i=hostileShots.length-1;i>=0;i--){
    const p=hostileShots[i],dx=p.vx*dt,dy=p.vy*dt,dz=p.vz*dt;
    const blocked=obstruction(p.x,p.y,p.z,dx,dy,dz,.035)<=1;
    p.x+=dx;p.y+=dy;p.z+=dz;p.ttl-=dt;
    const touched=distanceFromPlayer(p)<.42&&Math.abs(p.y-playerChest())<(player.water>.6?.34:.85);
    if(!blocked&&touched)hurtPlayer(4,'巡逻兵');
    if(blocked||touched||p.ttl<=0)hostileShots.splice(i,1);
  }
  for(let i=dangerZones.length-1;i>=0;i--){
    const a=dangerZones[i];a.left-=dt;
    if(room||player.water>.1||a.owner.sleeping||islandNumber(player.x,player.z)!==a.owner.island){dangerZones.splice(i,1);continue;}
    if(a.left>0&&a.owner.hp)continue;
    dangerZones.splice(i,1);
    if(!a.owner.hp)continue;
    const d=distanceFromPlayer(a);
    if(d<=a.radius&&player.jump<.83&&Math.abs(player.elevation-a.floor)<.9&&
      obstruction(a.x,a.floor+.5,a.z,player.x-a.x,0,player.z-a.z)>1)hurtPlayer(a.owner.giant?55:42,a.owner.name);
    bursts.push({x:a.x,y:a.floor+.25,z:a.z,life:.39,duration:.39,radius:a.radius});
    if(d<18)sound(110,32,.27,'triangle',.13);
  }
}
function moveTitan(b,dt){
  const zone=b.zone;
  b.phase+=dt*(b.giant?.75:1.25);b.flash=Math.max(0,b.flash-dt);
  if(!b.hp){
    if(elapsed+1e-8<b.returnAt)return;
    b.generation++;b.hp=b.maxHp;b.hits=b.crush=b.returnAt=b.windup=0;b.attackIn=2.1;
    // Revive in the clear central lane, away from the player and intact buildings.
    const spots=[-15,-9,0,9,15].map(dz=>({x:zone.x,z:zone.z+dz}));
    const spawn=spots.filter(p=>landDistance(p.x,p.z)>3&&homes.every(h=>h.collapse||Math.abs(p.x-h.x)>5.4||Math.abs(p.z-h.z)>4.5))
      .sort((a,c)=>distanceFromPlayer(c)-distanceFromPlayer(a))[0]||zone;
    b.x=spawn.x;b.z=spawn.z;
    b.stompAt=elapsed+16;b.destination=null;
  }
  if(b.sleeping||player.water>.1||islandNumber(player.x,player.z)!==b.island){
    b.windup=0;b.attackIn=Math.max(b.attackIn,1.4);b.destination=null;return;
  }
  const d=distanceFromPlayer(b),awake=d<47;
  b.form=clamp(b.form+dt*(awake?1.15:-.82),0,1);
  b.windup=0;
  if(!awake||b.form<.95){b.destination=null;b.stompAt=elapsed+16;return;}
  // Never target a building occupied by the player, including the stairs.
  if(b.destination&&(b.destination.collapse||b.destination===room))b.destination=null;
  if(!b.destination&&elapsed>=b.stompAt){
    const candidates=homes.filter(h=>!h.collapse&&h.island===b.island&&h!==room);
    b.destination=candidates.sort((a,c)=>Math.hypot(a.x-b.x,a.z-b.z)-Math.hypot(c.x-b.x,c.z-b.z))[0];
    b.stompAt=elapsed+27;
  }
  if(elapsed>=b.roamAt){
    b.roamAt=elapsed+4.6;
    const a=b.phase*1.32+b.island;
    b.roamX=zone.x+Math.cos(a)*15;b.roamZ=zone.z+Math.sin(a)*16;
  }
  const hunt=!room&&!player.reviveAt&&d<31&&Math.floor(elapsed/6)%3!==2;
  const nearbyWindow=room&&room.island===b.island;
  const tx=b.destination?.x??(nearbyWindow?room.x+Math.sin(b.phase*.58)*6:hunt?player.x+Math.cos(b.phase)*3:b.roamX);
  const tz=b.destination?.z??(nearbyWindow?room.z+(room.z<zone.z+10?10:-10):hunt?player.z+Math.sin(b.phase)*3:b.roamZ);
  const dist=Math.hypot(tx-b.x,tz-b.z),step=Math.min(dist,dt*(b.destination?3.55:2.6));
  if(dist>.01){
    const heading=Math.atan2(tx-b.x,tz-b.z);
    for(const offset of [0,.62,-.62,1.35,-1.35,1.7,-1.7]){
      const nx=b.x+step*Math.sin(heading+offset),nz=b.z+step*Math.cos(heading+offset);
      if(landDistance(nx,nz)<2||Math.hypot(player.x-nx,player.z-nz)<Math.min(b.destination?2.6:4.5,d))continue;
      if(room){
        const clearance=(x,z)=>Math.max(Math.abs(x-room.x)-5.3,Math.abs(z-room.z)-4.3);
        if(clearance(nx,nz)<Math.min(0,clearance(b.x,b.z)))continue;
      }
      if(nearbyTrees(nx,nz).some(t=>Math.abs(t.x-nx)<3.6&&Math.hypot(t.x-nx,t.z-nz)<t.radius+1.2&&!treeFall(t)))continue;
      b.x=nx;b.z=nz;b.stride+=step*1.8;break;
    }
  }
  for(const h of homes){
    if(!h.collapse&&h!==room&&Math.abs(h.x-b.x)<4.5&&Math.abs(h.z-b.z)<3.55){
      collapseHouse(h,b,true);b.destination=null;b.stompAt=elapsed+27;
    }
  }
  if(room||player.reviveAt||d>35){b.attackIn=Math.max(b.attackIn,1.3);return;}
  b.attackIn-=dt;b.windup=clamp(1-b.attackIn/1.1,0,1);
  if(b.attackIn>0)return;
  b.windup=0;b.attackIn=.3;
  if(obstruction(b.x,2.5,b.z,player.x-b.x,playerChest()-2.5,player.z-b.z)<=1)return;
  const duration=b.giant?1.1:1.3;
  dangerZones.push({owner:b,x:player.x,z:player.z,floor:player.elevation,left:duration,duration,radius:b.giant?4.4:3.55});
  b.attackIn=b.giant?3.25:4.1;
  sound(175,390,.24,'sine',.055);
}
function drawThreats(){
  for(const p of hostileShots){
    const view=cameraPoint([p.x,p.y,p.z]);if(view[2]<near)continue;
    const [x,y]=screen(view),r=clamp(33/view[2],2,9);
    faces.push({depth:view[2],render:()=>{oval(ctx,x,y,r*1.7,r*1.7,'#ff44248a');oval(ctx,x,y,r,r,'#ffdd87');}});
  }
  for(const a of dangerZones){
    if(!a.owner.hp)continue;
    const ring=(r,i)=>[a.x+r*Math.sin(i*Math.PI/24),a.floor+.07,a.z+r*Math.cos(i*Math.PI/24)];
    surface(Array.from({length:48},(_,i)=>ring(a.radius,i)),'#fe392a45',true);
    for(let i=0;i<48;i++){
      const r=a.radius;
      surface([ring(r,i),ring(r,i+1),ring(r-.12,i+1),ring(r-.12,i)],i%3?'#ff6842':'#ffcf73',true);
    }
  }
}
function combatOverlay(){
  if(player.hurt>0){
    const g=ctx.createRadialGradient(width/2,height/2,165,width/2,height/2,590);
    g.addColorStop(0,'#ff301600');g.addColorStop(1,`rgba(255,58,32,${player.hurt*1.7})`);
    ctx.fillStyle=g;ctx.fillRect(0,0,width,height);
  }
  if(player.reviveAt){
    ctx.fillStyle='#121729b0';ctx.fillRect(0,0,width,height);
    textAt('倒下了 · '+Math.max(0,player.reviveAt-elapsed).toFixed(1)+' 秒后回归',560,302,'#ffe0a5',30,'center');
    textAt('装备和分数保留',560,342,'white',18,'center');return;
  }
  const danger=dangerZones.find(a=>a.owner.hp&&distanceFromPlayer(a)<a.radius);
  if(danger){panel(394,99,332,38);textAt('冲击将至 · 移出红圈或跳起  '+danger.left.toFixed(1),560,125,'#ffab85',18,'center');}
  if(player.hurt>0||(player.shield>0&&!player.immortal)){
    panel(19,137,186,31);
    if(player.hurt>0)textAt(player.warning,30,159,'#ffb097',16);
    else textAt('保护中 '+player.shield.toFixed(1)+' s',30,159,'#82ffdc',16);
  }
}
