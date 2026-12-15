'use strict';
function tag(point,text,hot=false,bar=null) {
  const pos=project(point);
  if(!pos||(pos[0]<355&&pos[1]<166)||(pos[0]>=355&&pos[0]<=821&&pos[1]<115)||pos[0]<0||pos[0]>width||pos[1]<20||pos[1]>height)return;
  ctx.font='bold 16px system-ui';ctx.textAlign='center';
  const w=Math.max(bar===null?0:100,ctx.measureText(text).width+22),x=clamp(pos[0],w/2+4,width-w/2-4),y=pos[1];
  ctx.fillStyle='#091a25dc';ctx.fillRect(x-w/2,y-25,w,28);
  ctx.fillStyle=hot?'#ffd064':'#f5f7f5';ctx.fillText(text,x,y-5);
  if(bar!==null) {
    ctx.fillStyle='#39282a';ctx.fillRect(x-w/2,y+3,w,5);
    ctx.fillStyle='#ff6346';ctx.fillRect(x-w/2,y+3,w*bar,5);
  }
}
function drawEffects() {
  projectileEffects();
  for(const b of bursts) {
    const v=cameraPoint([b.x,b.y,b.z]); if(v[2]<near)continue;
    const [x,y]=screen(v),p=1-b.life/b.duration,r=clamp(focal*b.radius*(.15+.85*p)/v[2],2,420);
    const g=ctx.createRadialGradient(x,y,0,x,y,r);
    g.addColorStop(0,'#fffbe0');g.addColorStop(.24,'#ffdb62e1');g.addColorStop(.68,'#fa783e96');g.addColorStop(1,'#b33c0c00');
    ctx.globalAlpha=(1-p)*.89;ctx.fillStyle=g;ctx.fillRect(x-r,y-r,2*r,2*r);
    for(let i=0;i<16;i++){
      const a=i*2.4,d=r*(.6+noise(i,4)*.72);
      oval(ctx,x+Math.sin(a)*d,y+Math.cos(a)*d+25*p*p,2,2+4*(1-p),'#ffe992',-a);
    }
  }
  ctx.globalAlpha=1;
}
function drawHud() {
  const nearest=nearbySupply();
  for(const drop of drops) {
    const d=distanceFromPlayer(drop);if(d>68)continue;
    if(nearest && nearest.roll===drop.roll)continue;
    const pos=[drop.x,drop.altitude+1.61+(drop.lift||0),drop.z];
    if(drop.broken){tag(pos,'散落 · '+weapons[drop.weaponId].name,true);continue;}
    tag(pos,`${drop.altitude>0?'↓ ':''}空投  ${Math.ceil(d)} m`,true);
  }
  if(!room){
    const local=nearbyHouses(player.x,player.z).filter(h=>(!searched.has(h.id)||!searched.has(h.id+':2'))&&distanceFromPlayer(h)<22).sort((a,b)=>distanceFromPlayer(a)-distanceFromPlayer(b))[0];
    if(local)tag([local.x,7.55,local.z],'600 层高塔 · '+Math.ceil(distanceFromPlayer(local))+' m',true);
  } else if(!player.elevation&&!searched.has(room.id)){
    tag([room.x-1.22,1.12,room.z+.22],weapons[room.downstairs].name,true);
    tag([room.x+1.22,1.12,room.z+.22],'强化手雷',true);
  }
  let hint='';
  if(player.reviveAt)hint='';
  else if(noticeLeft>0&&(/击倒|倒下了|房屋|树干|倒楼|倒树|导航|踩碎/.test(notice)))hint=notice;
  else if(!deck.broken&&distanceFromPlayer(deck)<3.6)hint=deckOn?'T 停止打碟':'T 在海边打碟';
  else if(onSteps())hint=floorHint();
  else if(nearest?.broken)hint='E 拾取 · '+weapons[nearest.weaponId].name;
  else if(nearest?.upper)hint='E  '+floorName()+' · '+weapons[nearest.weaponId].name;
  else if(nearest)hint=nearest.indoor?'E  一楼 · '+weapons[nearest.weaponId].name+'    靠右上楼':'E  一键穿戴 · '+variety+' 种物资';
  else if(noticeLeft>0)hint=notice;
  else if(held==='ball'&&!shotMotion)hint='左键投篮 · C 起跳后点击跳投';
  else if(room)hint=player.elevation?'二楼窗口 · 右键转身，左键攻击':'怪兽停攻 · 右侧楼梯上二楼';
  if(hint){
    ctx.font='bold 20px system-ui';ctx.textAlign='center';
    const size=ctx.measureText(hint).width+40;
    const left=onSteps()?20:(width-size)/2;
    ctx.fillStyle='#102430ec';ctx.fillRect(left,height-79,size,43);
    ctx.fillStyle='#ffdf8a';ctx.fillText(hint,left+size/2,height-50);
  }
  drawIslandHud();
  combatOverlay();
  survivalHud();
  if(pausedAt!==null||player.reviveAt||(!equipped&&!aim.client))return;
  ctx.save();ctx.translate(aim.x,aim.y);
  oval(ctx,0,0,2.8,2.8,'#102336');oval(ctx,0,0,1.65,1.65,hitMarker?'#ffc061':'#ffffff');
  if(hitMarker)ctx.rotate(Math.PI/4);
  for(const weight of [4,2]) {
    ctx.strokeStyle=weight===4?'#14242b99':hitMarker?'#ffba45':'white';ctx.lineWidth=weight;ctx.beginPath();
    for(const [x,y] of [[1,0],[-1,0],[0,1],[0,-1]]){ctx.moveTo(x*5,y*5);ctx.lineTo(x*13,y*13);}
    ctx.stroke();
  }
  ctx.restore();
}
function draw() {
  if(flightActive()){
    ctx.save();drawFlight();ctx.restore();
    if(pausedAt!==null){panel(375,247,370,87);textAt('已暂停 · P 继续',560,299,'#ffe39c',24,'center');}
    return;
  }
  rig();faces=[];sky();if(!highRoom)world();drawSettlement();
  for(const drop of drops){
    if(highRoom||distanceFromPlayer(drop)>76)continue;
    shadowAt(drop.x,drop.z,1.3,1.1);drawDrop(drop);
  }

  if(!highRoom)drawDeck();
  for(const boss of bosses){
    if(highRoom||!boss.hp||boss.island===submergedIsland||distanceFromPlayer(boss)>62)continue;
    if(room&&[boss.y,Math.min(4.8,boss.y*1.8)].every(y=>obstruction(camera.x,camera.y,camera.z,boss.x-camera.x,y-camera.y,boss.z-camera.z)<=1))continue;
    shadowAt(boss.x,boss.z,4.5,2.45,2.1,'#17243b68');
    const eye=cameraPoint([boss.x,boss.y,boss.z]);
    if(eye[2]>0&&Math.abs(eye[0])<eye[2]*1.35+boss.y)drawTitan(boss);
  }
  drawFalls();drawThreats();
  for(const wave of goldWaves){
    const r=.2+(1-wave.life/.72)*15;
    const rim=Array.from({length:48},(_,i)=>[wave.x+r*Math.cos(i*Math.PI/24),.08,wave.z+r*Math.sin(i*Math.PI/24)]);
    surface(rim,'#ffce5845',true);
  }
  for(const target of targets){
    if(highRoom&&target.windowHouse!==highRoom)continue;
    const v=cameraPoint([target.x,target.y,target.z]);
    if(v[2]<.1||Math.abs(v[0])>v[2]*1.14+1||distanceFromPlayer(target)>52)continue;
    if(obstruction(camera.x,camera.y,camera.z,target.x-camera.x,target.y-camera.y,target.z-camera.z)>1)drawTarget(target);
  }
  for(const item of grenades){
    const t=transformAt(item.x,item.z,item.age*10);
    if(item.ball)drawBall(t,0,item.y,0,ballRadius,item.age*item.spinRate);
    else if(item.bonus) {
      const lift=Math.sin(item.age/.52*Math.PI)*2.17;
      drawCanister(t,0,item.y+lift,0,.235);
    } else drawCanister(t,0,item.y,0,.116);
  }
  paintScene();
  if(!player.reviveAt&&camera.boom>.31){
    ctx.save();ctx.globalAlpha=clamp((camera.boom-.31)/.18,0,1);
    drawSoldier();paintScene();ctx.restore();
  }
  drawEffects();
  if(active){drawClimate();drawHud();}
}
function paintScene() {
  faces.sort((a,b)=>b.depth-a.depth);
  for(const face of faces) {
    if(face.render)face.render();
    else if(face.photo)paintPhoto(face);
    else if(face.spark)oval(ctx,...face.spark,flash*64,flash*76,'#ffe999');
    else if(face.image)ctx.drawImage(face.image,...face.bounds);
    else polygon(face.pixels,face.color);
  }
  faces=[];
}
