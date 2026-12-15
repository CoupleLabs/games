'use strict';
const deck={x:-6,z:57};
const bosses=[],squads=[],goldWaves=[];
let victories=0,sixHits=0,deckOn=false,beat=-1,seaVisit=false;
function resetExpedition(){
  victories=sixHits=0;beat=-1;deckOn=seaVisit=false;
  bosses.length=squads.length=goldWaves.length=0;
  regions.forEach((zone,i)=>{
    const island=i+1,giant=i%2===1,hp=400;
    bosses.push({boss:true,giant,island,zone,x:zone.x+(giant?-2.8:2),z:zone.z+(i===0?18:8),
      y:zone.height/2,form:0,stride:0,windup:0,attackIn:3.2,phase:0,flash:0,returnAt:0,
      name:zone.title,maxHp:hp,hp,limit:100,hits:0,crush:0,generation:0,stompAt:16,roamAt:0});
    const rows=i===0?[[ -3.3,3.5],[5.4,5],[-1.9,7.7],[6.1,10.5],[-3.1,14.8],[.25,13.5]]:
      [[-5.8,-16],[3.6,-14],[-5.7,-10],[5.1,-8],[-5.8,-5],[3,-3]];
    rows.forEach(([dx,dz],n)=>squads.push({x:zone.x+dx,z:zone.z+dz,island,n,returnAt:0}));
  });
  for(const h of homes){
    squads.push({x:h.x-.67,z:h.z-1.92,island:h.island,n:2,windowHouse:h,returnAt:0});
  }
  refillSquads();
}
function refillSquads(){
  for(const slot of squads){
    if(slot.island===submergedIsland||slot.returnAt>elapsed||targets.some(t=>t.slot===slot))continue;
    if(slot.windowHouse?.collapse||(slot.windowHouse&&slot.windowHouse===room))continue;
    const p=slot.windowHouse?{x:slot.windowHouse.x-.72+Math.sin(elapsed*.71+slot.island)*.68,z:slot.windowHouse.z-1.98}:placeOutside(slot.x,slot.z,.46);
    if(!p||islandNumber(p.x,p.z)!==slot.island)continue;
    targets.push({...p,slot,sleeping:isNight()&&slot.n%3!==1,windowHouse:slot.windowHouse,island:slot.island,y:slot.windowHouse?4.1:.9,hp:1,maxHp:1,phase:slot.n,spin:0,vx:(slot.n%2?1:-1)*.48,vz:.15});
  }
}
function strikeBoss(b,shot,power=1){
  if(!b.hp||!shot||shot.hitBoss||b.island===submergedIsland)return;
  b.sleeping=false;
  shot.hitBoss=true;
  const hit=SkyfallCore.bossHit(b,power);
  b.hits=hit.hits;b.hp=hit.hp;
  b.flash=.18;hitMarker=.17;score+=hit.points;
  sound(270,100,.12,'triangle',.08);
  if(!b.hp)defeatBoss(b);
}
function defeatBoss(b){
  b.returnAt=elapsed+1;victories++;
  const reward=SkyfallCore.bossReward(b.giant);
  score+=reward;
  for(let i=0;i<5;i++)bursts.push({x:b.x+Math.sin(i*2)*2,z:b.z+Math.cos(i*2)*2,y:.95+i*2.5,life:.74,duration:.74,radius:3.8});
  showNotice(b.name+'倒下了！  +'+reward);
}
function jumpSlam(item){
  const land=item.island;
  const group=targets.filter(t=>t.island===land).sort((a,b)=>Math.hypot(a.x-item.x,a.z-item.z)-Math.hypot(b.x-item.x,b.z-item.z)).slice(0,6);
  for(const t of group)damageTarget(t,t.hp);
  goldWaves.push({x:item.x,z:item.z,life:.72});
  bursts.push({x:item.x,y:Math.max(.4,item.y),z:item.z,life:.46,duration:.46,radius:3.4});
  if(group.length===6)sixHits++;
  if(group.length)showNotice('黄金跳投 · 一球击倒 '+group.length+' 人  +'+group.length*gruntPoints);
  else showNotice('黄金跳投 · 岛上小队正在集结');
  sound(480,1200,.4,'triangle',.11);
}
function updateExpedition(dt){
  const depth=landDistance(player.x,player.z);
  player.water=player.airborne?0:smoothStep(clamp((.15-depth)/2.25,0,1));
  if(player.water>.45)seaVisit=true;
  if(seaVisit&&depth>1.4){
    const here=regionId(player.x,player.z);seaVisit=false;
    if(route===here)route=here%regions.length+1;
    showNotice('抵达'+regions[here-1].name+' · M 切换导航');
  }
  for(const b of bosses){
    if(b.island===submergedIsland)continue;
    if(b.island!==lastShore&&b.hp){b.windup=0;continue;}
    moveTitan(b,dt);titanTerrain(b);
  }
  for(let i=goldWaves.length-1;i>=0;i--)if((goldWaves[i].life-=dt)<=0)goldWaves.splice(i,1);
  if((spawnIn-=dt)<=0){refillSquads();spawnIn=.35;}
  for(let i=targets.length-1;i>=0;i--){
    const t=targets[i];
    if(t.island===lastShore||distanceFromPlayer(t)<36)updateGrunt(t,dt);
  }
  updateIncoming(dt);
  if(deckOn&&beat!==Math.floor(elapsed*4)){
    beat=Math.floor(elapsed*4);
    if(beat%2===0)sound(140,42,.15,'sine',.14);
    sound([220,330,440,293,220,392,330,494][beat%8],beat%2?495:165,.11,'triangle',.04);
  }
}
function switchDeck(){
  if(deck.broken)return showNotice('打碟台已损坏 · 去另一座岛后修复');
  if(!deckOn&&distanceFromPlayer(deck)>3.6)return showNotice('靠近潮音岛海滩上的打碟台');
  deckOn=!deckOn;beat=-1;
  showNotice(deckOn?'打碟中 · 再按 T 停止':'打碟已停止');
}
function drawDeck(){
  if(deck.broken||distanceFromPlayer(deck)>56)return;
  const base=transformAt(deck.x,deck.z,0),lift=cycloneLift(deck.x,deck.z);
  const t=([x,y,z])=>base([x,y+lift,z]);
  const glow=deckOn&&beat%2?0xffad39:0x33daca;
  shadowAt(deck.x,deck.z,2.1,.7);
  box(t,0,.54,0,2.45,1.08,.94,0x203644);
  box(t,0,1.1,0,2.58,.1,1,0x48525c);
  for(const s of [-1,1]){
    rings(t,s*.67,0,[[1.14,.39,.39],[1.18,.39,.39],[1.2,.32,.32]],0x131e2a,20);
    rings(t,s*.67,0,[[1.2,.13,.13],[1.213,.13,.13]],glow,14);
    box(t,s*1.53,.73,0,.55,1.46,.68,0x172432);
    for(const y of [.42,1.05]){
      const front=([x,a,z])=>t([s*1.53+x,y+z,-.36-a]);
      rings(front,0,0,[[0,.23,.23],[.04,.21,.21],[.06,.08,.08]],0x475566,14);
    }
  }
  for(let i=-8;i<=8;i++){
    const h=deckOn?.15+.6*noise(i,beat):.18+.07*Math.cos(i);
    box(t,i*.125,.16+h/2,-.49,.074,h,.028,glow);
  }
}
function drawGoldBall(transform,x,y,z,radius,spin=0){
  const v=cameraPoint(transform([x,y,z]));if(v[2]<near)return;
  const [cx,cy]=screen(v),r=focal*radius/v[2];
  faces.push({depth:v[2]-.04,render:()=>{
    ctx.save();ctx.translate(cx,cy);ctx.scale(r,r);
    const g=ctx.createRadialGradient(-.34,-.43,.02,0,0,1);
    g.addColorStop(0,'#fff4ad');g.addColorStop(.24,'#ffda54');g.addColorStop(.55,'#efa51b');
    g.addColorStop(.84,'#b56109');g.addColorStop(1,'#783908');
    ctx.beginPath();ctx.arc(0,0,1,0,2*Math.PI);ctx.fillStyle=r<3?'#ffcf42':g;ctx.fill();ctx.clip();
    const c=Math.cos(spin),s=Math.sin(spin);
    if(r>14)for(let i=0;i<200;i++){
      const u=noise(i,2)*2-1,a=noise(i,3)*2*Math.PI+spin,h=Math.sqrt(1-u*u);
      if(Math.cos(a)>0)oval(ctx,u,h*Math.sin(a),.015,.013,i%2?'#fff9a542':'#66340b45');
    }
    if(r>=3){
      const steps=r<12?24:r<40?48:80;
      ctx.beginPath();
      for(const seam of [0,1,-1,2]){
        let px,py,pz;
        for(let i=0;i<=steps;i++){
          const a=i*2*Math.PI/steps,b=Math.sin(a),d=Math.cos(a);
          const u=seam===2?b:seam*(.43+.32*b*b),h=seam===2?1:Math.sqrt(1-u*u);
          const w=seam===2?0:h*b,q=h*d;
          // Tilt the panel layout, then roll around screen X. Positive depth faces us.
          const X=.96*u+.28*w,Y=(.96*w-.28*u)*c+q*s,Z=q*c-(.96*w-.28*u)*s;
          if(i===0){if(Z>=0)ctx.moveTo(X,Y);}
          else if((Z>=0)!==(pz>=0)){
            const t=pz/(pz-Z),ex=px+(X-px)*t,ey=py+(Y-py)*t;
            if(Z>=0){ctx.moveTo(ex,ey);ctx.lineTo(X,Y);}else ctx.lineTo(ex,ey);
          }else if(Z>=0)ctx.lineTo(X,Y);
          px=X;py=Y;pz=Z;
        }
      }
      ctx.lineJoin='round';
      const width=Math.max(.062,.85/r);
      if(r>9){ctx.strokeStyle='#ffe48c99';ctx.lineWidth=width+.04;ctx.stroke();}
      ctx.strokeStyle='#17130e';ctx.lineWidth=width;ctx.stroke();
    }
    ctx.beginPath();ctx.arc(0,0,1,0,2*Math.PI);
    ctx.lineWidth=Math.min(.24,Math.max(.055,1.4/r));ctx.strokeStyle='#ffe58cda';ctx.stroke();
    ctx.restore();
  }});
}
function drawIslandHud(){
  if(deckOn){
    panel(width-185,height-58,166,40);
    textAt('♫  打碟中 · T 停止',width-169,height-32,beat%2?'#adffe4':'#ffdc8a',16);
  }
  const b=bosses[regionId(player.x,player.z)-1];
  if(submergedIsland){
    panel(329,20,462,44);textAt('岛屿沉没 · G 穿梭到另一座岛',560,50,'#ffc76a',20,'center');
    drawRoute();return;
  }
  if(!room||player.elevation===stairs.height){
    const w=446,x=(width-w)/2,y=19;
    panel(x,y,w,65);
    textAt(b.name+(b.sleeping?' · 睡觉中 Zzz':' · '+(2*b.y).toFixed(1)+' m'),x+14,y+25,b.giant?'#92ddff':'#ffc774',16);
    const count=b.hp?b.hp+' / '+b.maxHp+' HP':'倒下 · '+Math.max(0,b.returnAt-elapsed).toFixed(1)+' 秒后回归';
    textAt(count,x+w-14,y+25,'white',16,'right');
    ctx.fillStyle='#415265';ctx.fillRect(x+15,y+38,w-30,11);
    ctx.fillStyle=b.giant?'#68cfff':'#ff9d47';ctx.fillRect(x+15,y+38,(w-30)*b.hp/b.maxHp,11);
    ctx.fillStyle='#142d44';for(let i=1;i<10;i++)ctx.fillRect(x+15+(w-30)*i/10,y+38,2,11);
    if(!deck.broken&&distanceFromPlayer(deck)<24)tag([deck.x,2,deck.z],deckOn?'♫ 打碟中':'海滩打碟台 · T',true);
    if(b.quakeAt&&b.quakeAt-elapsed<12&&!room&&!b.sleeping&&b.hp){
      panel(382,88,356,34);textAt('怪兽准备震碎岛屿 · '+Math.ceil(b.quakeAt-elapsed)+' 秒',560,112,'#ffb07b',17,'center');
    }
    drawRoute();
  }
}
