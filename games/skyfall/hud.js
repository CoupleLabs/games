'use strict';
function textAt(text,x,y,color='#f9fbff',size=16,align='left'){
  ctx.font='bold '+size+'px system-ui';ctx.fillStyle=color;ctx.textAlign=align;ctx.fillText(text,x,y);
}
function panel(x,y,w,h){
  ctx.fillStyle='#071927db';ctx.fillRect(x,y,w,h);
  ctx.fillStyle='#ffbe4b';ctx.fillRect(x,y,4,h);
}
function survivalHud(){
  panel(19,19,265,112);
  const danger=!player.immortal&&player.hp<=player.maxHp*.3;
  const color=danger?'#ff7462':'#80e8b7';
  textAt('生命 '+(player.immortal?'∞':player.hp+' / '+player.maxHp),33,47,color,18);
  textAt(floorName(),268,47,'#ffdb91',16,'right');
  ctx.fillStyle='#394b59';ctx.fillRect(33,56,234,9);
  ctx.fillStyle=color;ctx.fillRect(33,56,234*(player.immortal?1:player.hp/player.maxHp),9);
  textAt('护甲 '+(player.immortal&&equipped?'∞':player.armor)+'    开火 '+player.shots+' 次',33,89,'#d2e7ef',16);
  textAt('击倒 '+kills+' 人    首领 '+victories+'    倒下 '+player.downs,33,116,'#f3d38f',15);
  if(equipped){
    const cx=width-89,cy=92;
    oval(ctx,cx,cy,69,69,'#122a36cc');
    ctx.strokeStyle='#b5cecb75';ctx.lineWidth=1;
    for(const r of [34,68]){ctx.beginPath();ctx.arc(cx,cy,r,0,Math.PI*2);ctx.stroke();}
    const marker=(t,color,r)=>{
      const x=t.x-player.x,z=t.z-player.z;
      const scale=Math.min(2.05,63/Math.max(.01,Math.hypot(x,z)));
      const dx=(x*camera.cosine-z*camera.sine)*scale,dy=-(x*camera.sine+z*camera.cosine)*scale;
      oval(ctx,cx+dx,cy+dy,r,r,color);
    };
    for(const h of nearbyHouses(player.x,player.z))if((!searched.has(h.id)||!searched.has(h.id+':2'))&&distanceFromPlayer(h)<32)marker(h,'#7cd5ff',3.8);
    for(const drop of drops)if(distanceFromPlayer(drop)<70)marker(drop,'#ffd259',4.6);
    for(const t of targets)if(distanceFromPlayer(t)<35)marker(t,'#ff654e',3.3);
    for(const b of bosses)if(b.hp&&distanceFromPlayer(b)<50)marker(b,'#ffac40',6);
    polygon([[cx,cy-9],[cx+6,cy+6],[cx,cy+3],[cx-6,cy+6]],'#fff');
    if(dashWait)textAt(dashLeft?'冲刺中':'冲刺 '+dashWait.toFixed(1)+' s',34,184,'#ffdc85',17);
    if(inventoryOpen||inventoryUntil>elapsed){
      panel(792,169,309,395);
      textAt('背包 · 武器 '+available.size+' / '+weapons.length,820,205,'#ffca69',19);
      textAt('I 收起',1084,205,'#afc6cd',14,'right');
      textAt('头盔 · 防弹衣 · 背包 · 手套 · 护膝',820,235,'#a0e6cd',16);
      weapons.forEach((w,i)=>textAt(w.name,810+i%3*96,265+Math.floor(i/3)*25,!available.has(i)?'#82929d':held==='gun'&&i===weaponIndex?'#ffd168':'#e9eff2',14));
      textAt('黄金弹  ∞   强化手雷  ∞   黄金篮球  ∞',810,432,'#ffd478',15);
      textAt('急救包 ∞     修甲包 ∞',810,461);
      textAt('雷达  ·  冲刺器  ·  空投信标 ∞',810,489);
      textAt('已搜 '+searched.size+' 个楼层     共领取 '+boxes+' 箱',810,529,'#9fc8d6');
    }
  }
  if(pausedAt!==null){
    ctx.fillStyle='#0d1829a8';ctx.fillRect(0,0,width,height);
    textAt('行动暂停',width/2,296,'#ffcf66',34,'center');
    textAt('按 P 或点「继续」返回游戏',width/2,343,'white',20,'center');
  }
}
function projectileEffects(){
  for(const shot of bullets){
    const view=cameraPoint([shot.x,shot.y,shot.z]);if(view[2]<near)continue;
    const [x,y]=screen(view),r=clamp(16/view[2],1.25,3.3)*shot.gun.size;
    const next=project([shot.x+shot.vx*.005,shot.y+shot.vy*.005,shot.z+shot.vz*.005]);
    const a=next?Math.atan2(next[1]-y,next[0]-x):0;
    oval(ctx,x,y,r*1.46,r*.85,'#623e21',a);
    oval(ctx,x,y,r*1.24,r*.67,shot.gun.tint,a);
    oval(ctx,x+r*.48*Math.cos(a),y+r*.48*Math.sin(a),r*.55,r*.46,'#fff4c7',a);
  }
  for(const spark of impacts){
    const p=project([spark.x,spark.y,spark.z]);if(!p)continue;
    const f=1-spark.life/.28;
    ctx.globalAlpha=1-f;
    for(let i=0;i<9;i++){
      const a=i*2.4,d=f*(11+noise(i,6)*21);
      oval(ctx,p[0]+Math.cos(a)*d,p[1]+Math.sin(a)*d+f*f*12,spark.hit?2:4,1.1,spark.hit?spark.tint:'#bbab8f',a);
    }
  }
  ctx.globalAlpha=1;
}
