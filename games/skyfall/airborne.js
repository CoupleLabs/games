'use strict';

// Classic script. Resolve game.js bindings only when the host starts a flight.
(() => {
  const impact = .83, jump = 1.64, deploy = 2.62, hold = 4.68, glide = 2.94;
  const {sin, cos, PI} = Math;
  let flight = null;
  const unit = n => clamp(n, 0, 1);
  function ease(a, b, t) {
    const u = unit((t-a)/(b-a));
    return u*u*(3-2*u);
  }
  function startFlight() {
    flight = {t:0, requested:false, opened:null, x:0, z:0, vx:0, vz:0};
  }
  function flightActive() { return flight !== null; }
  function openChute() {
    if (flight) flight.requested = true;
  }
  function fallHeight(t) {
    const u = unit((t-jump)/(hold-jump));
    return 480-420*ease(0,1,u);
  }
  function updateFlight(dt) {
    const f = flight;
    if (!f || !Number.isFinite(dt) || dt <= 0) return;
    const prev = f.t;
    f.t += dt;
    if (!f.requested || f.t < deploy) return;
    if (f.opened === null) f.opened = Math.max(prev, deploy);
    const step = Math.min(f.t, f.opened+glide)-Math.max(prev, f.opened);
    const key = (a,b) => Number(down(a) || down(b));
    const dx = key('KeyD','ArrowRight')-key('KeyA','ArrowLeft');
    const dz = key('KeyW','ArrowUp')-key('KeyS','ArrowDown');
    const speed = 1.7/Math.max(1, Math.hypot(dx,dz));
    // Integrate the steering response over only the deployed part of this frame.
    const response = 1-Math.exp(-8*step);
    const dvx = (dx*speed-f.vx)*response, dvz = (dz*speed-f.vz)*response;
    f.x = clamp(f.x+dx*speed*step-dvx/8, -.7, 2);
    f.z = clamp(f.z+dz*speed*step-dvz/8, -3, 1);
    f.vx += dvx; f.vz += dvz;
    if (f.t >= f.opened+glide) {
      flight = null;
      landFlight(f.x, f.z);
    }
  }

  function rect(x,y,w,h,color) {
    ctx.fillStyle = color; ctx.fillRect(x,y,w,h);
  }
  function line(points,color,size) {
    ctx.beginPath(); ctx.moveTo(...points[0]);
    for (let i=1;i<points.length;i++) ctx.lineTo(...points[i]);
    ctx.strokeStyle=color; ctx.lineWidth=size; ctx.stroke();
  }
  function shade(y,end,...colors) {
    const g=ctx.createLinearGradient(0,y,0,end);
    colors.forEach((c,i)=>g.addColorStop(i/(colors.length-1),c));
    return g;
  }
  function glow(x,y,r,color) {
    const g=ctx.createRadialGradient(x,y,0,x,y,r);
    g.addColorStop(0,color); g.addColorStop(1,'#ffcc6200');
    rect(x-r,y-r,2*r,2*r,g);
  }

  // World X points right, positive Z points up the aerial view.
  function terrain(t,zoom,ground) {
    ctx.save(); ctx.translate(560,ground); ctx.scale(zoom,zoom*.69);
    for (const island of islandCoasts) {
      if (ground-(island.z-39)*zoom*.69 < 0) continue;
      ctx.save();ctx.translate(island.x,0);
      const green=island.theme===1,purple=island.theme===2;
      for (const [pad,color] of [[5,'#40d3ce55'],[2.8,'#72e6d085'],[1+.35*sin(t*3),'#dbfff2'],[0,'#f6da99'],[-2,purple?'#ae83df':green?'#82d875':'#c2bd6c'],[-3,purple?'#9263c6':green?'#40b962':'#85a653']]) {
        polygon(island.points.map(({s,c,r})=>[s*(r+pad),-island.z-c*(r+pad)]),color);
      }
      for(let i=0;i<150;i++) {
        const r=(island.theme?20:26)*Math.sqrt(noise(i,7)), x=r*cos(i*2.4), y=r*sin(i*2.4)-island.z;
        oval(ctx,x,y,1+noise(i,3)*3,.4+noise(i,8),i%2?'#547b403d':'#eddb742f',i*.1);
      }
      line([[-2,23-island.z],[0,5-island.z],[2,-8-island.z],[0,-23-island.z]],purple?'#d5a7e3':'#dab973',3);
      ctx.restore();
    }
    for (const {x,z} of nearbyHouses()) {
      rect(x-4.2,-z-1,7,5,'#35493673'); rect(x-3.5,-z-2,7,5,'#f6e4bf');
      rect(x-3.5,-z+1,7,2,'#b79571'); rect(x-3.6,-z-3,7.2,4.4,'#934635');
      polygon([[x-3.6,-z-3],[x+3.6,-z-3],[x+2,-z-.8],[x-2,-z-.8]],'#ea8650');
      for(let i=-2;i<=2;i+=2) rect(x+i-.45,-z+1.6,.9,1,'#334556');
    }
    for (const {x,z,tall} of nearbyTrees(0,0)) {
      const r=tall*.23,purple=islandNumber(x,z)===4;
      oval(ctx,x-r,-z+r,r*1.6,r,'#213d3a66',-.45);
      oval(ctx,x,-z,r,r*1.15,purple?'#492665':'#225947'); oval(ctx,x+.2,-z-.5,r*.86,r*.9,purple?'#9059b7':'#418048');
      oval(ctx,x+r*.35,-z-r*.65,r*.55,r*.45,purple?'#ca90fa':'#98ba59');
    }
    ctx.restore();
  }
  function scenery(t,alt,p) {
    const tilt=ease(jump,3.32,t), horizon=350-460*tilt;
    rect(0,0,width,height,shade(0,Math.max(1,horizon),'#285d91','#88c9e3','#ffefca'));
    glow(862,horizon-244,210,'#fff5bc');
    oval(ctx,862,horizon-244,31,31,'#fffbe5');
    rect(0,horizon,width,height-horizon,shade(horizon,height,'#a1e2df','#288fb2','#075278'));
    for(let i=0;i<310;i++) {
      const y=noise(i,2), x=noise(i,8)*width;
      rect(x+8*sin(i+t),horizon+y*(height-horizon),3+y*27,1+y,Math.abs(x-862)<y*130?'#fff2bb9a':'#beffff42');
    }
    const zoom=(2.4+tilt*4.1)*(1+2.8*(1-alt/480)**3+4*p**5);
    const ground=565-121*tilt-30*p;
    terrain(t,zoom,ground);
    const travel=170*tilt+(480-alt)*1.3;
    for(let i=0;i<12;i++) {
      const size=180+noise(i,9)*360, side=i%2?1:-1;
      const x=560+side*(170+noise(i,4)*450+travel*.28)-size/2+sin(t*.6+i)*42;
      const y=420-noise(i,6)*430-travel*(.3+noise(i,5));
      ctx.drawImage(clouds(i%3),x,y,size,size*.275);
    }
    return {ground,zoom};
  }

  function leviathan(t) {
    const strike=ease(0,impact,t), retreat=ease(.98,2,t);
    const gape=1-ease(.66,.87,t)+.55*retreat;
    ctx.save(); ctx.translate(95+260*strike-430*retreat,398-164*strike+305*retreat);
    ctx.rotate(-.27+.23*retreat);
    for(let i=0;i<8;i++) {
      const x=-98-i*34, y=-34+i*i*5;
      polygon([[x-40,y+32],[x-47,y-44],[x+8,y+7]],'#172744');
      polygon([[x-31,y+15],[x-47,y-44],[x-8,y+4]],'#41dbd9');
    }
    line([[-410,444],[-286,121],[-182,36],[-94,16]],'#10253b',162);
    line([[-389,440],[-264,119],[-151,49],[-76,37]],'#286178',92);
    for(const side of [1,-1]) {
      ctx.save(); ctx.translate(-115,0); ctx.rotate(side*gape*.43); ctx.scale(1,side);
      polygon([[-70,3],[171,3],[151,39],[49,74],[-69,52]],side===1?'#366980':'#142c49');
      polygon([[-24,0],[160,0],[96,19],[2,23]],'#9d3649');
      for(let i=0;i<7;i++) {
        const x=12+i*22;
        polygon([[x,11],[x+10,-12-i%2*10],[x+18,9]],'#fff2c7');
      }
      if(side<0) {
        polygon([[-40,37],[60,30],[123,53],[49,90],[-80,111]],'#25516a');
        polygon([[27,54],[83,42],[64,34],[42,38]],'#ffbd4a');
        glow(60,43,39,'#ff7721'); oval(ctx,59,43,3,7,'#421a25');
      }
      ctx.restore();
    }
    ctx.restore();
  }
  function aircraft(t) {
    const exit=ease(jump,2.78,t), hit=Math.max(0,t-impact);
    const x=486+52*t+590*exit, y=239+7*sin(t*4)-328*exit;
    if(t>2.78) return;
    leviathan(t);
    ctx.save(); ctx.translate(x,y); ctx.rotate(-.05-.18*sin(hit*6)*Math.exp(-hit)-.28*exit);
    if(hit>0) for(let i=0;i<32;i++) {
      const age=(hit+i*.03)%.96;
      if(age>hit) continue;
      oval(ctx,-180-age*370,-age*96+sin(i*32)*24,12+age*46,16+age*35,age<.16?'#ff9529':'#3443549a');
    }
    polygon([[-214,0],[-276,-127],[-221,-125],[-128,-18]],'#284860');
    polygon([[-263,-98],[-273,-120],[-219,-120],[-204,-98]],'#ffa733');
    polygon([[70,-32],[-25,-148],[39,-145],[195,-30]],'#829eae');
    ctx.beginPath(); ctx.moveTo(-253,-15); ctx.lineTo(204,-54);
    ctx.bezierCurveTo(293,-62,364,14,304,32); ctx.quadraticCurveTo(180,67,-92,32);
    ctx.closePath(); ctx.fillStyle=shade(-51,49,'#fffceb','#bbd1d6','#617e91','#283e51'); ctx.fill();
    polygon([[-216,-9],[325,0],[326,10],[-134,8]],'#ec672a');
    polygon([[227,-49],[267,-42],[306,-17],[237,-21]],'#14324b');
    line([[263,-44],[271,-19]],'#adc5ca',5);
    for(let i=0;i<7;i++) oval(ctx,56+i*24,-20,7,9,'#254458');
    polygon([[85,9],[209,10],[45,143],[-50,143]],'#415971');
    polygon([[85,9],[209,10],[45,132],[-50,132]],'#92afbc');
    polygon([[-50,132],[-26,110],[73,110],[45,132]],'#f99931');
    oval(ctx,150,72,67,23,'#304659'); oval(ctx,209,72,14,22,'#142d40');
    oval(ctx,222,72,8,77,'#e5ffff56');
    line([[222,72+70*sin(45*t)],[222,72-70*sin(45*t)]],'#efffff88',4);
    rect(-25,-33,50,69,'#142535'); rect(-20,-29,40,60,'#472d28');
    rect(-21,-30,42,63*(1-ease(1.02,1.53,t)),'#829baa');
    rect(-24,-37,48,4,t>impact?'#ff572f':'#b9d8dc');
    if(hit>0 && hit<.8) {
      glow(-185,0,128*(1-hit),'#ffda5b');
      for(let i=0;i<36;i++) {
        const a=i*2.4, r=hit*(145+noise(i,3)*340);
        line([[-185+r*cos(a),r*sin(a)+hit*hit*210],[-185+r*.87*cos(a),r*.87*sin(a)+hit*hit*210]],'#ffdc74',3);
      }
    }
    ctx.restore();
    if(hit>0 && hit<.23) rect(0,0,width,height,`rgba(255,245,204,${.85*(1-hit/.23)**2})`);
  }

  function canopy(k,t) {
    const span=175*k, lift=42+125*k;
    const rim=i=>[span*sin(i*PI/12),-lift+47*k*(i/6)**2];
    const crown=i=>[span*1.04*sin(i*PI/12),-lift-k*(10+83*cos(i*PI/12))];
    for(let i=-6;i<=6;i++) {
      const hand=[Math.sign(i)*24,-34];
      line([rim(i),hand],'#233747a8',2.4); line([rim(i),hand],'#fff6d9',1.1);
    }
    for(let i=-6;i<6;i++) {
      const a=rim(i), b=rim(i+1), c=crown(i+1), d=crown(i);
      const warm=Math.abs(i+.5)%3<2;
      ctx.beginPath(); ctx.moveTo(...a); ctx.lineTo(...d);
      ctx.quadraticCurveTo((d[0]+c[0])/2,(d[1]+c[1])/2-12*k,...c);
      ctx.lineTo(...b); ctx.quadraticCurveTo((a[0]+b[0])/2,(a[1]+b[1])/2-15*k,...a);
      ctx.fillStyle=warm?shade(d[1],a[1],'#ffcd57','#ff6b27','#ac3021'):shade(d[1],a[1],'#fffde9','#fff2cc','#a99280');
      ctx.fill(); ctx.strokeStyle='#712d263f'; ctx.lineWidth=1; ctx.stroke();
      line([d,a],'#fff4c969',1.5);
    }
    for(const s of [-1,1]) line([[s*24,-34],[s*11,5]],'#182c3e',4);
  }
  function jumper(t,k,p) {
    const spread=ease(jump,jump+.48,t)*(1-k), kick=sin(t*9)*(1-p);
    for(const s of [-1,1]) {
      const foot=[s*(11+21*spread+kick*3),44-16*spread+s*4*kick];
      const hand=[s*(16+27*spread+8*k),9-43*k-22*spread+s*4*kick*spread];
      line([[s*6,8],[s*(11+9*spread),26],foot],'#1d3043',12);
      line([foot,[foot[0]+s*5,foot[1]+1]],'#101e2a',11);
      line([[s*9,-9],[s*(22+spread*5),-3-12*k],hand],'#354e47',11);
      oval(ctx,...hand,5,6,'#142b36');
    }
    rect(-14,-15,28,33,'#1d3239'); rect(-11,-13,22,27,'#8c914a');
    rect(-9,-10,18,14,'#515b37'); rect(-9,6,18,5,'#db913c');
    oval(ctx,0,-24,13,14,'#192b36'); oval(ctx,0,-28,14,11,'#526553');
    oval(ctx,3,-32,9,5,'#889674'); rect(-14,-26,28,4,'#202e35');
  }
  function instruments(f,alt) {
    const waiting=f.opened===null && f.t>=hold;
    panel(26,26,211,48);
    textAt(f.t<impact?'四岛航线  /  01':f.t<jump?'机身受损 · 紧急撤离':waiting?'安全高度 · 悬停中':f.opened===null?'自由落体':'主岛 · 进近',43,57,'#fff6dc',18);
    const y=415-alt/480*220;
    panel(991,157,100,294);
    for(let i=0;i<=24;i++) rect(1010,195+i*220/24,i%4?10:22,2,'#c7e1dc');
    textAt('高度 / M',1041,182,'#c7e1dc',13,'center');
    rect(1005,y-15,80,30,'#ffbf4d'); textAt(String(Math.ceil(alt)),1045,y+7,'#10283a',20,'center');
    panel(390,536,340,62);
    if (!f.requested) {
      rect(413,548,42,38,waiting?'#ff9950':'#ffcd59');
      textAt('O',434,576,'#152839',24,'center');
      textAt(waiting?'按 O 开伞后继续下降':'按 O 打开降落伞',477,575,'#fffbed',21);
      rect(390,596,340,3,`rgba(255,189,78,${.6+.4*sin(f.t*6)})`);
    } else textAt(f.opened===null?'已接收 · 跳出后开伞':'WASD  /  方向键微调落点',560,574,'#fff5d7',20,'center');
  }
  function drawFlight() {
    const f=flight;
    if (!f) return;
    const t=f.t, age=f.opened===null?0:t-f.opened, p=unit(age/glide);
    const k=ease(0,.55,age), out=ease(jump,2.65,t);
    const alt=f.opened===null?fallHeight(t):fallHeight(f.opened)*(1-p)**1.45;
    ctx.save(); ctx.setTransform(1,0,0,1,0,0); ctx.globalAlpha=1;
    ctx.lineCap='round'; ctx.lineJoin='round'; ctx.textBaseline='alphabetic';
    const {ground,zoom}=scenery(t,alt,p);
    const shake=9*ease(.38,0,Math.abs(t-impact));
    ctx.save(); ctx.translate(shake*sin(91*t),shake*cos(75*t));
    aircraft(t);
    if(t>1.43) {
      const land=ease(.62,1,p), sway=sin(t*3)*(1-land);
      const x=560+f.x*zoom, y=ground-f.z*zoom*.69;
      const scale=.51+.57*out+.12*p;
      const bodyY=239+out*(98+11*sway+36*k)-33*sin(out*PI)-38*sin(k*PI);
      if(p>.45) oval(ctx,x,y,20+land*16,9+land*4,`rgba(17,40,41,${.45*ease(.45,1,p)})`);
      ctx.translate(x+(1-out)*(11-69*sin(out*PI))+sway*16*out,bodyY*(1-land)+(y-50*scale)*land);
      ctx.rotate(.48*sin(out*PI)+.1*sway*out+.1*f.vx*(1-land)); ctx.scale(scale,scale);
      if(k>0) canopy(k,t);
      jumper(t,k,p);
    }
    ctx.restore(); instruments(f,alt); ctx.restore();
  }
  Object.assign(globalThis,{startFlight,flightActive,openChute,updateFlight,drawFlight});
})();
