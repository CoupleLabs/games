'use strict';

// Classic script. Call resetClimate() on reset, updateClimate(dt) with seconds,
// and drawClimate() after the world/effects and before the HUD. No listeners,
// timers or actor transforms: callers apply cycloneLift(x,z) to their own actors.
(function () {
  const tau=2*Math.PI;
  const seasons=['春','夏','秋','冬'];
  const weatherNames=['晴','雨','雷雨','乌云','冰雹','雪'];
  const seasonTints=[[183,232,196],[255,223,151],[238,171,111],[178,208,239]];
  const disasters=[
    {name:'地震',radius:13,duration:2.2,long:5,interval:1.1,player:8,boss:40,ground:true},
    {name:'龙卷风',radius:8,duration:3,long:10,interval:.75,player:4,boss:18},
    {name:'沙尘暴',radius:16,duration:2.4,long:8,interval:.9,player:2,boss:6,shelter:true},
    {name:'地裂',radius:11,duration:2.1,long:5,interval:6,player:16,boss:70,ground:true},
    {name:'自然坍塌',radius:8,duration:1.8,long:3,interval:6,player:14,boss:100,ground:true}
  ];
  // Stable seeds animate a bounded set of motes; drawing never changes simulation.
  const seeds=Array.from({length:96},(_,i)=>{
    const rand=n=>{const v=Math.sin(i*127.1+n*311.7)*43758.5453;return v-Math.floor(v);};
    return {x:rand(1),y:rand(2),size:rand(3),phase:rand(4)*tau};
  });
  let state=null;
  const bound=(v,a,b)=>Math.max(a,Math.min(b,v));
  const smooth=v=>{v=bound(v,0,1);return v*v*(3-2*v);};
  const wrap=(v,n)=>(v%n+n)%n;
  const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);

  function resetClimate() {
    // Quick rounds: weather 4s, season 6.5s, half-day 7.5s, first event 3.5s.
    // Long rounds: weather 18s, season 55s, half-day 34s, first event 12s.
    const quick=typeof roundSeconds==='number'?roundSeconds<=60:
      typeof hourMode==='boolean'?!hourMode:true;
    state={quick,time:0,season:0,weather:0,night:false,dark:0,
      tint:seasonTints[0].slice(),mix:[1,0,0,0,0,0],
      seasonAt:quick?6.5:55,weatherAt:quick?4:18,nightAt:quick?7.5:34,
      eventAt:quick?3.5:12,weatherHitAt:Infinity,eventIndex:0,
      event:null,weatherHit:null,debris:[]};
  }
  function current() {if(!state)resetClimate();return state;}
  function inHouse(x,z,h) {return Math.abs(x-h.x)<=3.65&&Math.abs(z-h.z)<=2.8;}
  function sheltered(actor) {
    return typeof homes!=='undefined'&&homes.some(h=>!h.collapse&&inHouse(actor.x,actor.z,h));
  }
  function occupied(h) {
    return (typeof room!=='undefined'&&room&&(room===h||(h.id!==undefined&&room.id===h.id)))||
      inHouse(player.x,player.z,h);
  }
  function emptyHouse() {
    if(typeof homes==='undefined')return null;
    let nearest=null,best=36;
    for(const h of homes){
      if(h.collapse||occupied(h))continue;
      const d=distance(h,player);
      if(d<best){nearest=h;best=d;}
    }
    return nearest;
  }
  function localCentre(offset) {
    const yaw=player.yaw||0;
    const p={x:player.x+Math.sin(yaw)*offset,z:player.z+Math.cos(yaw)*offset};
    // Keep ground events on the actual coastline, including newly added islands.
    if(typeof landDistance==='function'&&landDistance(p.x,p.z)<1){
      p.x=player.x;p.z=player.z;
    }
    return p;
  }
  function makeEvent(index) {
    const s=current(),spec=disasters[index],p=localCentre(index===2?3:6);
    const h=index===4?emptyHouse():null;
    if(h){p.x=h.x;p.z=h.z;}
    const angle=player.yaw||0;
    return {...spec,...p,index,house:h,angle,age:0,warning:s.quick?1.6:2.4,
      duration:s.quick?spec.duration:spec.long,pulseIn:0,active:false,cancelled:false};
  }
  function startEvent() {
    const s=current();
    // Repeated X replaces the pending event with a fresh, fully warned event.
    s.event=makeEvent(s.eventIndex);
    s.eventIndex=(s.eventIndex+1)%disasters.length;
    s.eventAt=Infinity;
  }
  function setWeather(index) {
    const s=current();s.weather=index;
    s.weatherAt=s.time+(s.quick?4:18);
    s.weatherHit=null;
    s.weatherHitAt=index===2||index===4?s.time+.15:Infinity;
  }
  function startWeatherHit() {
    const s=current(),hail=s.weather===4;
    s.weatherHit={...localCentre(5),name:hail?'冰雹':'落雷',index:hail?6:5,
      radius:hail?6:4.3,age:0,warning:1.4,duration:hail?1.8:.45,
      interval:hail?.65:4,player:hail?3:14,boss:hail?8:80,
      shelter:true,active:false,pulseIn:0,cancelled:false};
    s.weatherHitAt=Infinity;
  }
  function addDebris(e,count) {
    const s=current();
    for(let i=0;i<count&&s.debris.length<72;i++){
      const seed=seeds[(i+e.index*13)%seeds.length],a=seed.phase;
      const r=seed.x*e.radius*.72,speed=1.2+seed.y*3.4;
      s.debris.push({x:e.x+Math.cos(a)*r,z:e.z+Math.sin(a)*r,
        y:e.index===4?1+seed.y*4:.12,vx:Math.cos(a)*speed,vz:Math.sin(a)*speed,
        vy:2+seed.size*5,life:0,duration:1.5+seed.x,size:.07+seed.size*.18,
        tint:seed.size>.5?'#c6ac85':'#8b8275'});
    }
  }
  function activate(e) {
    e.active=true;
    if(e.house){
      // Recheck at impact: entering the warned house must never destroy it.
      if(e.house.collapse||occupied(e.house)){e.cancelled=true;return;}
      let b=null,best=Infinity;
      if(typeof bosses!=='undefined')for(const candidate of bosses){
        const d=distance(candidate,e.house);
        if(d<best){best=d;b=candidate;}
      }
      // collapseHouse/startFall needs a direction and generation, even on an
      // island without a boss. Stomp=true prevents its separate 600 HP reward.
      collapseHouse(e.house,b||{x:e.x+1,z:e.z+1,generation:0,hp:0},true);
    }
    if(e.index===0||e.index===1||e.index===3||e.index===4)addDebris(e,e.index===1?24:18);
  }
  function inDanger(actor,e) {
    if(distance(actor,e)>e.radius)return false;
    if(e.index===3){
      const dx=actor.x-e.x,dz=actor.z-e.z;
      // The fissure's jagged spine stays within this 2.4 m wide warning strip.
      if(Math.abs(dx*Math.cos(e.angle)-dz*Math.sin(e.angle))>1.2)return false;
    }
    const groundHeight=actor===player?(player.elevation||0)+(player.jump||0):
      actor.boss?0:Math.max(0,(actor.y||.9)-.9);
    if(e.ground&&groundHeight+cycloneLift(actor.x,actor.z)>1.1)return false;
    if((e.shelter||e.index===1)&&sheltered(actor))return false;
    return true;
  }
  function damage(e) {
    if(e.cancelled)return;
    if(inDanger(player,e))hurtPlayer(e.player,e.name);
    // damageTarget can splice targets, so visit a snapshot.
    if(typeof targets!=='undefined')for(const t of [...targets]){
      // Give the vortex time to lift single-hit characters before the second pulse.
      if(e.index===1&&e.age-e.warning<.65)continue;
      if(t.hp>0&&inDanger(t,e))damageTarget(t,Math.max(1,e.player));
    }
    if(typeof bosses!=='undefined')for(const b of bosses){
      if(!(b.hp>0)||!inDanger(b,e))continue;
      // Keep arbitrary maxHp (including 400) and existing shot/crush accounting.
      b.crush=(b.crush||0)+e.boss;b.hp=Math.max(0,b.hp-e.boss);b.flash=.18;
      if(!b.hp)defeatBoss(b);
    }
  }
  function advanceEvent(e,dt) {
    if(!e)return null;
    const before=e.age;e.age+=dt;
    if(!e.active&&e.age+1e-9>=e.warning)activate(e);
    const live=Math.max(0,Math.min(e.age,e.warning+e.duration)-Math.max(before,e.warning));
    if(e.active&&live>1e-9){
      e.pulseIn-=live;
      if(e.pulseIn<=0){damage(e);e.pulseIn+=e.interval;}
    }
    return e.age+1e-9>=e.warning+e.duration?null:e;
  }
  function step(dt) {
    const s=current(),event=s.event,weatherHit=s.weatherHit;
    s.time+=dt;
    if(s.time+1e-9>=s.seasonAt){s.season=(s.season+1)%4;s.seasonAt+=s.quick?6.5:55;}
    if(s.time+1e-9>=s.nightAt){s.night=!s.night;s.nightAt+=s.quick?7.5:34;}
    if(s.time+1e-9>=s.weatherAt)setWeather((s.weather+1)%6);
    if(!s.event&&s.time+1e-9>=s.eventAt)startEvent();
    if(!s.weatherHit&&s.time+1e-9>=s.weatherHitAt)startWeatherHit();
    if(event){
      s.event=advanceEvent(event,dt);
      if(!s.event)s.eventAt=s.time+(s.quick?.65:24);
    }
    if(weatherHit&&weatherHit===s.weatherHit){
      s.weatherHit=advanceEvent(weatherHit,dt);
      if(!s.weatherHit)s.weatherHitAt=s.weather===2||s.weather===4?s.time+(s.quick?2.2:6):Infinity;
    }
    const blend=1-Math.exp(-dt*1.5);
    s.dark+=(Number(s.night)-s.dark)*blend;
    for(let i=0;i<6;i++)s.mix[i]+=(Number(i===s.weather)-s.mix[i])*blend;
    for(let i=0;i<3;i++)s.tint[i]+=(seasonTints[s.season][i]-s.tint[i])*blend;
    for(let i=s.debris.length-1;i>=0;i--){
      const p=s.debris[i];p.life+=dt;
      if(p.life>=p.duration){s.debris.splice(i,1);continue;}
      p.x+=p.vx*dt;p.z+=p.vz*dt;p.vy-=9.81*dt;p.y=Math.max(.04,p.y+p.vy*dt);
    }
  }
  function updateClimate(dt) {
    if(!Number.isFinite(dt)||dt<=0)return;
    // Large manual/test steps still cross warnings in order, without burst hits.
    let left=dt;
    while(left>1e-9){const chunk=Math.min(left,.05);step(chunk);left-=chunk;}
  }
  function cycloneLift(x,z) {
    const e=current().event;
    if(!Number.isFinite(x)||!Number.isFinite(z)||!e||e.index!==1||!e.active||e.cancelled)return 0;
    const age=e.age-e.warning;
    if(age<=0||age>=e.duration)return 0;
    const r=Math.hypot(x-e.x,z-e.z)/e.radius;
    if(r>=1)return 0;
    const envelope=smooth(age/.55)*smooth((e.duration-age)/.8);
    return bound(6*envelope*(1-r*r)**2,0,6);
  }
  function isNight() {return current().night;}
  function eventLabel(e) {
    if(!e||e.cancelled)return '';
    return e.name+(e.active?'':`预警${Math.ceil(Math.max(0,e.warning-e.age))}s`);
  }
  function climateLabel() {
    const s=current(),events=[eventLabel(s.event),eventLabel(s.weatherHit)].filter(Boolean);
    return [seasons[s.season],s.night?'夜':'昼',weatherNames[s.weather],...events].join(' · ');
  }
  function cycleClimate(code) {
    const s=current(),key=String(code).replace(/^Key/i,'').toUpperCase();
    if(key==='V')setWeather((s.weather+1)%6);
    else if(key==='N'){s.night=!s.night;s.nightAt=s.time+(s.quick?7.5:34);}
    else if(key==='Z'){s.season=(s.season+1)%4;s.seasonAt=s.time+(s.quick?6.5:55);}
    else if(key==='X')startEvent();
    return climateLabel();
  }

  // Draw clipped world polygons directly: the caller has already flushed faces.
  function worldPolygon(points,color) {
    const view=points.map(cameraPoint),clipped=[];
    for(let i=0;i<view.length;i++){
      const a=view[i],b=view[(i+1)%view.length];
      if(a[2]>=near)clipped.push(a);
      if((a[2]>=near)!==(b[2]>=near)){
        const t=(near-a[2])/(b[2]-a[2]);
        clipped.push([a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,near]);
      }
    }
    if(clipped.length<3)return;
    const pixels=clipped.map(screen);
    if(pixels.every(p=>p[0]<0)||pixels.every(p=>p[0]>width)||
      pixels.every(p=>p[1]<0)||pixels.every(p=>p[1]>height))return;
    ctx.beginPath();ctx.moveTo(...pixels[0]);
    for(let i=1;i<pixels.length;i++)ctx.lineTo(...pixels[i]);
    ctx.closePath();ctx.fillStyle=color;ctx.fill();
  }
  function worldLine(points,color,weight) {
    ctx.beginPath();let previous=null;
    for(const point of points){
      const pixel=project(point);
      if(pixel){if(previous)ctx.lineTo(...pixel);else ctx.moveTo(...pixel);}
      previous=pixel;
    }
    ctx.strokeStyle=color;ctx.lineWidth=weight;ctx.stroke();
  }
  function seen(x,y,z) {
    if(Math.hypot(x-camera.x,z-camera.z)>95)return false;
    return typeof obstruction!=='function'||
      obstruction(camera.x,camera.y,camera.z,x-camera.x,y-camera.y,z-camera.z,.02)>1;
  }
  function glow(x,y,r,inner,outer) {
    const g=ctx.createRadialGradient(x,y,0,x,y,r);
    g.addColorStop(0,inner);g.addColorStop(1,outer);
    ctx.fillStyle=g;ctx.fillRect(x-r,y-r,r*2,r*2);
  }
  function drawLighting(s) {
    const cloud=s.mix[1]*.45+s.mix[2]*.95+s.mix[3]*.7+s.mix[4]*.65+s.mix[5]*.35;
    const tint=s.tint.map(Math.round).join(',');
    const wash=ctx.createLinearGradient(0,0,width*.65,height);
    wash.addColorStop(0,`rgba(${tint},${.10*(1-s.dark)})`);
    wash.addColorStop(.55,`rgba(48,69,91,${cloud*.10+s.dark*.25})`);
    wash.addColorStop(1,`rgba(9,20,43,${s.dark*.43+cloud*.05})`);
    ctx.fillStyle=wash;ctx.fillRect(0,0,width,height);
    const horizon=bound(height/2-focal*Math.tan(camera.pitch||0),0,height);
    // Only the sky receives the moon/stars; the night wash keeps silhouettes legible.
    ctx.save();ctx.beginPath();ctx.rect(0,0,width,horizon);ctx.clip();
    if(s.dark>.02){
      ctx.fillStyle=`rgba(11,23,52,${s.dark*.62})`;ctx.fillRect(0,0,width,horizon);
      ctx.fillStyle=`rgba(218,235,255,${s.dark*(1-cloud)*.7})`;
      for(let i=0;i<36;i++){
        const seed=seeds[i],x=wrap(seed.x*width-(player.yaw||0)*width/tau,width);
        ctx.fillRect(x,seed.y*Math.max(1,horizon-36),1+seed.size,1+seed.size);
      }
    }
    const yaw=.53-(player.yaw||0);
    if(Math.cos(yaw)>.15){
      const x=width/2+Math.tan(yaw)*focal,y=horizon-150;
      const alpha=(1-cloud)*(.09*(1-s.dark)+.14*s.dark);
      glow(x,y,180,`rgba(${s.dark>.5?'174,208,255':'255,224,160'},${alpha})`,'rgba(200,221,255,0)');
      if(s.dark>.1){
        ctx.fillStyle=`rgba(220,233,251,${s.dark*(1-cloud)})`;
        ctx.beginPath();ctx.arc(x,y,12,0,tau);ctx.fill();
      }
    }
    // A few broad moving veils suggest cloud shadows without per-pixel work.
    if(cloud>.02)for(let i=0;i<3;i++){
      const x=wrap(i*width*.46+s.time*9,width*1.6)-width*.3;
      glow(x,horizon-55-i*32,width*.42,`rgba(29,42,66,${cloud*.10})`,'rgba(29,42,66,0)');
    }
    ctx.restore();
  }
  function drawPrecipitation(s) {
    const indoors=typeof room!=='undefined'&&room&&!room.collapse;
    const shelter=indoors?.15:1;
    const wind=Math.sin(s.time*.37)*25+18;
    for(const [kind,count,weight] of [[1,90,s.mix[1]+s.mix[2]],[4,48,s.mix[4]],[5,64,s.mix[5]]]){
      if(weight<.015)continue;
      ctx.globalAlpha=bound(weight,0,1)*shelter;
      ctx.strokeStyle=kind===1?'#bddbeb8c':'#e8f2ffbb';
      ctx.fillStyle=kind===4?'#e5f0ffd9':'#edf7f8ba';ctx.lineWidth=kind===1?1:1.3;
      ctx.beginPath();
      for(let i=0;i<count;i++){
        const seed=seeds[i],speed=kind===1?410:kind===4?285:32+seed.size*23;
        const x=wrap(seed.x*(width+80)+s.time*wind+Math.sin(s.time+seed.phase)*(kind===5?24:3),width+80)-40;
        const y=wrap(seed.y*(height+50)+s.time*speed,height+50)-25;
        if(kind===1){ctx.moveTo(x,y);ctx.lineTo(x-wind*.16,y+12+seed.size*9);}
        else if(kind===4){ctx.moveTo(x,y);ctx.lineTo(x-2,y+4);}
        else {ctx.moveTo(x+1+seed.size*2,y);ctx.arc(x,y,1+seed.size*2,0,tau);}
      }
      if(kind===5)ctx.fill();else ctx.stroke();
    }
    ctx.globalAlpha=1;
    // Petals/leaves distinguish spring and autumn even during clear weather.
    if(s.season===0||s.season===2){
      ctx.fillStyle=s.season===0?'#ffe1db7a':'#e9ab5485';
      for(let i=0;i<12;i++){
        const seed=seeds[i+70],x=wrap(seed.x*width+s.time*19,width),y=wrap(seed.y*height+s.time*14,height);
        ctx.save();ctx.translate(x,y);ctx.rotate(s.time*.7+seed.phase);
        ctx.fillRect(-2,-1,4+seed.size*3,2);ctx.restore();
      }
    }
  }
  function ringPoint(e,r,a,y=.06) {return [e.x+Math.cos(a)*r,y,e.z+Math.sin(a)*r];}
  function drawWarning(e) {
    if(e.cancelled||!seen(e.x,.3,e.z))return;
    const warning=!e.active,opacity=warning?.48+.10*Math.sin(e.age*3):.25;
    ctx.globalAlpha=opacity;
    if(e.index===3){
      const dx=Math.sin(e.angle),dz=Math.cos(e.angle),sx=Math.cos(e.angle)*1.2,sz=-Math.sin(e.angle)*1.2;
      const end=e.radius;
      worldPolygon([[e.x-dx*end-sx,.06,e.z-dz*end-sz],[e.x-dx*end+sx,.06,e.z-dz*end+sz],
        [e.x+dx*end+sx,.06,e.z+dz*end+sz],[e.x+dx*end-sx,.06,e.z+dz*end-sz]],warning?'#ffbf65':'#ae653e');
    }else{
      const progress=warning?bound(e.age/e.warning,0,1):1;
      for(let i=0;i<36;i++){
        const a=i*tau/36,b=(i+.82)*tau/36,r=e.radius;
        worldPolygon([ringPoint(e,r,a),ringPoint(e,r,b),ringPoint(e,r-.16,b),ringPoint(e,r-.16,a)],'#ffca79');
        if(warning&&i/36<progress)worldPolygon([ringPoint(e,r-.35,a),ringPoint(e,r-.35,b),
          ringPoint(e,r-.58,b),ringPoint(e,r-.58,a)],'#ffedb1');
      }
    }
    ctx.globalAlpha=1;
  }
  function drawFissure(e) {
    const opening=smooth((e.age-e.warning)/.45)*smooth((e.warning+e.duration-e.age)/.65);
    const dx=Math.sin(e.angle),dz=Math.cos(e.angle),sx=Math.cos(e.angle),sz=-Math.sin(e.angle);
    for(let i=0;i<10;i++){
      const a=(i/10-.5)*e.radius*2,b=((i+1)/10-.5)*e.radius*2;
      const bendA=Math.sin(i*2.3)*.35,bendB=Math.sin((i+1)*2.3)*.35,w=(.16+seeds[i].size*.34)*opening;
      const p=[e.x+dx*a+sx*bendA,.035,e.z+dz*a+sz*bendA];
      const q=[e.x+dx*b+sx*bendB,.035,e.z+dz*b+sz*bendB];
      if(!seen((p[0]+q[0])/2,.18,(p[2]+q[2])/2))continue;
      worldPolygon([[p[0]-sx*w,p[1],p[2]-sz*w],[q[0]-sx*w,q[1],q[2]-sz*w],
        [q[0]+sx*w,q[1],q[2]+sz*w],[p[0]+sx*w,p[1],p[2]+sz*w]],'#171e26');
      worldLine([[p[0]+sx*w,.05,p[2]+sz*w],[q[0]+sx*w,.05,q[2]+sz*w]],'#d19b70',1.4);
      if(i%2===0)worldLine([p,[p[0]+sx*opening*1.5,.04,p[2]+sz*opening*1.5]],'#322b29',1);
    }
  }
  function drawCyclone(e) {
    const age=e.age-e.warning,fade=smooth(age/.55)*smooth((e.duration-age)/.8);
    if(fade<=0)return;
    for(let band=13;band>=0;band--){
      const y=.25+band*.92,r=1+band*.34,points=[];
      for(let j=0;j<22;j++){
        const a=j*tau/21+age*3-band*.42;
        points.push([e.x+Math.cos(a)*r,y+Math.sin(a)*.22,e.z+Math.sin(a)*r]);
      }
      ctx.globalAlpha=fade*(.16+band*.005);
      worldPolygon(points,'#738d97');
      ctx.globalAlpha=fade*.62;
      worldLine(points.slice(0,16),'#d2ddd5',1.2);
    }
    ctx.globalAlpha=1;
    for(let i=0;i<16;i++){
      const seed=seeds[i],a=age*4+seed.phase,y=wrap(seed.y*12+age*2.4,12),r=1+y*.34;
      const p=project([e.x+Math.cos(a)*r,y,e.z+Math.sin(a)*r]);
      if(p){ctx.fillStyle=`rgba(207,181,139,${fade*.8})`;ctx.fillRect(p[0],p[1],3,2);}
    }
  }
  function drawDust(e) {
    const age=e.age-e.warning,fade=smooth(age/.35)*smooth((e.duration-age)/.6);
    const sand=e.index===2;
    if(!sand&&!seen(e.x,1,e.z))return;
    if(sand){
      const proximity=smooth((e.radius-distance(player,e))/5);
      const g=ctx.createLinearGradient(0,height*.25,width,height);
      g.addColorStop(0,`rgba(189,148,89,${fade*proximity*.05})`);
      g.addColorStop(1,`rgba(194,148,80,${fade*proximity*.28})`);
      ctx.fillStyle=g;ctx.fillRect(0,0,width,height);
      ctx.strokeStyle=`rgba(241,205,143,${fade*proximity*.48})`;ctx.lineWidth=1.1;ctx.beginPath();
      for(let i=0;i<64;i++){
        const seed=seeds[i],x=wrap(seed.x*width+age*(150+seed.size*100),width);
        const y=wrap(seed.y*height+Math.sin(age*2+seed.phase)*18,height);
        ctx.moveTo(x,y);ctx.lineTo(x+9+seed.size*18,y-3);
      }
      ctx.stroke();
    }
    for(let i=0;i<(sand?18:10);i++){
      const seed=seeds[i],a=seed.phase+age*.4,r=seed.x*e.radius;
      const x=e.x+Math.cos(a)*r,z=e.z+Math.sin(a)*r;
      if(!seen(x,1,z))continue;
      const v=cameraPoint([x,.5+seed.y*1.5,z]);if(v[2]<=near)continue;
      const p=screen(v),size=bound(focal*(.5+seed.size)/v[2],1,110);
      glow(p[0],p[1],size,`rgba(203,176,132,${fade*.14})`,'rgba(203,176,132,0)');
    }
  }
  function drawWeatherHit(e) {
    if(e.index!==5||!e.active||!seen(e.x,2,e.z))return;
    const fade=bound(1-(e.age-e.warning)/.4,0,1),points=[];
    for(let i=0;i<=8;i++)points.push([e.x+(i===8?0:Math.sin(i*9.7)*.65),16-i*2,e.z]);
    // A single fading local bolt, without a full-screen flash or repeated strobe.
    worldLine(points,`rgba(176,208,255,${fade*.4})`,6);
    worldLine(points,`rgba(234,244,255,${fade*.9})`,1.5);
  }
  function drawDebris(s) {
    // Small bounded fragments are independent of actor lifting/physics.
    const fragments=s.debris.slice().sort((a,b)=>distance(b,camera)-distance(a,camera));
    for(const p of fragments){
      const y=p.y+cycloneLift(p.x,p.z);
      if(!seen(p.x,y,p.z))continue;
      const v=cameraPoint([p.x,y,p.z]);if(v[2]<=near)continue;
      const [x,z]=screen(v),r=bound(focal*p.size/v[2],1,12);
      ctx.globalAlpha=smooth((p.duration-p.life)/.5);
      ctx.fillStyle=p.tint;
      ctx.beginPath();ctx.moveTo(x-r,z);ctx.lineTo(x,z-r*.6);ctx.lineTo(x+r,z+r*.3);ctx.lineTo(x,z+r);ctx.fill();
    }
    ctx.globalAlpha=1;
  }
  function drawClimate() {
    const s=current();ctx.save();
    try {
      ctx.globalAlpha=1;ctx.globalCompositeOperation='source-over';
      drawLighting(s);
      const e=s.event;
      if(e){
        drawWarning(e);
        if(e.active&&!e.cancelled){
          if(e.index===1&&seen(e.x,6,e.z))drawCyclone(e);
          else if(e.index===3)drawFissure(e);
          else drawDust(e);
        }
      }
      if(s.weatherHit){drawWarning(s.weatherHit);drawWeatherHit(s.weatherHit);}
      drawDebris(s);drawPrecipitation(s);
      const warnings=[s.event,s.weatherHit].filter(e=>e&&!e.active&&!e.cancelled);
      if(warnings.length){
        const message=warnings.map(e=>`${e.name} ${Math.max(0,e.warning-e.age).toFixed(1)}s`).join(' / ');
        const y=height-112;
        ctx.font='600 16px system-ui';ctx.textAlign='center';ctx.textBaseline='middle';
        const w=Math.min(width-24,ctx.measureText(message).width+38);
        ctx.fillStyle='#1a2837df';ctx.fillRect((width-w)/2,y-16,w,32);
        ctx.fillStyle='#ffdb9c';ctx.fillText(message,width/2,y,width-40);
      }
    } finally {ctx.restore();}
  }

  Object.assign(globalThis,{resetClimate,updateClimate,drawClimate,climateLabel,isNight,cycloneLift,cycleClimate});
})();
