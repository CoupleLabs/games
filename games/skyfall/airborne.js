'use strict';

// Classic script. Resolve host bindings only when the host starts or draws a flight.
(() => {
  const cabinSeconds = 600, attackSeconds = 3.2;
  const impact = .83, jump = 1.64, hold = 4.68, glide = 2.94;
  const {sin, cos, PI} = Math;
  let flight = null;
  const unit = n => clamp(n, 0, 1);
  function ease(a, b, t) {
    const u = unit((t-a)/(b-a));
    return u*u*(3-2*u);
  }
  const paused = () => typeof pausedAt !== 'undefined' && pausedAt !== null;
  function updateFlightButton() {
    const button = document.getElementById('deploy');
    if (!button) return;
    const phase = flightPhase();
    const [code,label,disabled] = phase === 'cabin' ? ['KeyK','快进到遇袭 K（可选）',false]
      : phase === 'attack' ? ['KeyL','遇袭 · 正在站起 / 开门',true]
      : phase === 'door' ? ['KeyL','跳出机舱 L',false]
      : phase === 'fall' ? ['KeyO','打开降落伞 O',false]
      : ['KeyO',phase === 'glide' ? '滑翔中 · 方向键调整落点' : '已着陆',true];
    button.dataset.action = code;
    setText(button,label+(paused() && flight ? '（已暂停）' : ''));
    button.disabled = disabled || paused() || !flight;
    button.hidden = !flight;
  }
  function startFlight() {
    flight = {phase:'cabin',t:0,age:0,motion:0,opened:null,x:0,z:0,vx:0,vz:0};
    updateFlightButton();
  }
  function flightActive() { return flight !== null; }
  function flightPhase() { return flight ? flight.phase : 'ground'; }
  function enterPhase(phase) {
    flight.phase = phase; flight.age = 0;
  }
  function flightAction(code) {
    if (!flight || paused()) { updateFlightButton(); return false; }
    if (code === 'KeyK' && flight.phase === 'cabin') {
      flight.t = cabinSeconds;
      enterPhase('attack');
    } else if (code === 'KeyL' && flight.phase === 'door') enterPhase('fall');
    else if (code === 'KeyO' && flight.phase === 'fall') {
      flight.opened = jump+flight.age;
      enterPhase('glide');
    } else return false;
    updateFlightButton();
    return true;
  }
  function openChute() { return flightAction('KeyO'); }
  function fallHeight(t) {
    const u = unit((t-jump)/(hold-jump));
    return 480-420*ease(0,1,u);
  }
  function updateFlight(dt) {
    updateFlightButton();
    const f = flight;
    if (!f || paused() || !Number.isFinite(dt) || dt <= 0) return;
    f.motion = (f.motion+dt)%120;
    // Consume only automatic transitions. Door and fall always require fresh L / O input.
    if (f.phase === 'cabin') {
      const previous = f.t;
      f.t = Math.min(cabinSeconds,f.t+dt);
      dt -= f.t-previous;
      if (f.t < cabinSeconds) return;
      enterPhase('attack');
    }
    if (f.phase === 'attack') {
      f.age = Math.min(attackSeconds,f.age+dt);
      if (f.age >= attackSeconds) enterPhase('door');
    } else if (f.phase === 'door') f.age = (f.age+dt)%120;
    else if (f.phase === 'fall') f.age = Math.min(hold-jump,f.age+dt);
    else if (f.phase === 'glide') {
      const previous = f.age;
      f.age = Math.min(glide,f.age+dt);
      const step = f.age-previous;
      const key = (a,b) => Number(down(a) || down(b));
      const dx = key('KeyD','ArrowRight')-key('KeyA','ArrowLeft');
      const dz = key('KeyW','ArrowUp')-key('KeyS','ArrowDown');
      const speed = 1.7/Math.max(1, Math.hypot(dx,dz));
      // Exact exponential steering integration, independent of frame size.
      const response = 1-Math.exp(-8*step);
      const dvx = (dx*speed-f.vx)*response, dvz = (dz*speed-f.vz)*response;
      f.x = clamp(f.x+dx*speed*step-dvx/8, -.7, 2);
      f.z = clamp(f.z+dz*speed*step-dvz/8, -3, 1);
      f.vx += dvx; f.vz += dvz;
      if (f.age >= glide) {
        flight = null;
        updateFlightButton();
        // Clear state before the callback: even a reentrant update cannot land twice.
        landFlight(f.x,f.z);
        return;
      }
    }
    updateFlightButton();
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

  let terrainImage = null;
  // Bake all ten islands once. World X points right, positive Z points up.
  function terrain(t,zoom,ground,center=0,pivot=560) {
    if (!terrainImage) {
      terrainImage = document.createElement('canvas');
      terrainImage.width = 1164; terrainImage.height = 474;
      const g = terrainImage.getContext('2d');
      g.translate(126,354); g.scale(3,3);
      const tones = ['#91b45e','#50b986','#a388ce','#dc9e6c','#73afa4'];
      for (let col=0;col<5;col++) for (let row=0;row<2;row++) {
        const x=col*76,z=row?78:5,index=col*2+row;
        const coast=islandCoasts.find(c=>c.x===x && c.z===z);
        const points=coast ? coast.points : Array.from({length:48},(_,i)=>{
          const a=i*PI/24;
          return {s:sin(a),c:cos(a),r:27+2*sin(a*3+index)+sin(a*7-index)};
        });
        for (const [pad,color] of [[5,'#44d5ca55'],[2.6,'#8ee9d2aa'],[.8,'#f8f4c8'],[0,'#edcf98'],[-2.5,tones[(col+row)%5]]]) {
          g.beginPath();
          points.forEach(({s,c,r},i)=>{
            const px=x+s*(r+pad),py=-z-c*(r+pad);
            if (i) g.lineTo(px,py); else g.moveTo(px,py);
          });
          g.closePath();g.fillStyle=color;g.fill();
        }
        for(let i=0;i<36;i++) {
          const a=i*2.4,r=21*Math.sqrt(noise(i,index+4));
          oval(g,x+cos(a)*r,-z+sin(a)*r,1+noise(i,3)*2,1.4,i%3?'#285e465c':'#f6e3ab77');
        }
        g.strokeStyle='#e7cf94';g.lineWidth=1.3;g.beginPath();
        g.moveTo(x-2,20-z);g.bezierCurveTo(x+9,-z,x-8,-z,x+2,-z-20);g.stroke();
        for (const side of [-1,1]) {
          const hx=x+side*10,hy=-z+side*7;
          g.fillStyle='#344c4455';g.fillRect(hx-3,hy+1,8,6);
          g.fillStyle='#f5e2bc';g.fillRect(hx-3,hy-2,6,5);
          g.fillStyle='#b65f43';g.fillRect(hx-4,hy-3,8,3);
        }
      }
    }
    ctx.drawImage(terrainImage,pivot-(42+center)*zoom,ground-118*zoom*.69,388*zoom,158*zoom*.69);
  }
  function scenery(t,alt,p) {
    const tilt=ease(jump,3.32,t), horizon=350-460*tilt;
    rect(0,0,width,height,shade(0,Math.max(1,horizon),'#285d91','#88c9e3','#ffefca'));
    glow(862,horizon-244,210,'#fff5bc');
    oval(ctx,862,horizon-244,31,31,'#fffbe5');
    rect(0,horizon,width,height-horizon,shade(horizon,height,'#a1e2df','#288fb2','#075278'));
    for(let i=0;i<80;i++) {
      const y=noise(i,2), x=noise(i,8)*width;
      rect(x+8*sin(i+t),horizon+y*(height-horizon),3+y*27,1+y,Math.abs(x-862)<y*130?'#fff2bb9a':'#beffff42');
    }
    const zoom=(2.15+tilt*4.35)*(1+2.8*(1-alt/480)**3+4*p**5);
    const ground=565-121*tilt-30*p;
    terrain(t,zoom,ground,152*(1-tilt));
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

  function rounded(x,y,w,h,r) {
    ctx.beginPath();ctx.moveTo(x+r,y);ctx.lineTo(x+w-r,y);
    ctx.quadraticCurveTo(x+w,y,x+w,y+r);ctx.lineTo(x+w,y+h-r);
    ctx.quadraticCurveTo(x+w,y+h,x+w-r,y+h);ctx.lineTo(x+r,y+h);
    ctx.quadraticCurveTo(x,y+h,x,y+h-r);ctx.lineTo(x,y+r);
    ctx.quadraticCurveTo(x,y,x+r,y);ctx.closePath();
  }
  function seat(x,y,s,index) {
    ctx.save();ctx.translate(x,y);ctx.scale(s,s);
    line([[-53,28],[-65,122]],'#182b37',13);line([[53,28],[63,122]],'#182b37',13);
    rounded(-68,-100,136,151,24);ctx.fillStyle=shade(-100,51,'#577475','#29484e','#142f3c');ctx.fill();
    rounded(-53,-84,106,116,16);ctx.strokeStyle='#b7c2a255';ctx.lineWidth=1.5;ctx.stroke();
    rounded(-46,-116,92,43,13);ctx.fillStyle=shade(-116,-73,'#7f9790','#3f5f62');ctx.fill();
    line([[-34,-110],[34,-110]],'#e9c98c',2);
    for(let i=0;i<4;i++) line([[-46,-55+i*20],[46,-55+i*20]],'#b4d0c11c',1);
    polygon([[-65,44],[65,44],[79,87],[-78,87]],'#426064');
    line([[-69,74],[69,74]],'#91a79a',2);
    for(const side of [-1,1]) {
      rounded(side*78-10,-6,20,76,8);ctx.fillStyle='#1c3542';ctx.fill();
      line([[side*78,-1],[side*78,39]],'#d4b781',3);
    }
    line([[-40,66],[7,80],[43,66]],'#1a2f39',8);rect(0,74,14,10,'#ddb567');
    textAt('SKY / '+String(index).padStart(2,'0'),0,-18,'#d9dbc4',11,'center');
    ctx.restore();
  }
  function cabin(f) {
    const calm=f.phase==='cabin', t=calm?f.t:cabinSeconds+f.age;
    const hit=calm?0:f.phase==='attack'?f.age:attackSeconds;
    const stand=ease(.75,1.95,hit), opened=ease(2,attackSeconds,hit);
    const shake=calm?0:7*(1-ease(.8,2.5,hit));
    rect(0,0,width,height,shade(0,height,'#132f40','#6d8583','#233b48'));
    ctx.save();ctx.translate(shake*sin(hit*71),32*stand+1.5*sin(t*.9)+shake*cos(hit*63));
    // A single wide, divided observation window keeps the full five-by-two archipelago visible.
    rounded(45,156,750,252,37);ctx.fillStyle='#112a3a';ctx.fill();
    ctx.save();rounded(56,168,728,228,28);ctx.clip();
    rect(56,168,728,228,shade(168,396,'#71bddd','#ffe3af','#398fac','#126a86'));
    oval(ctx,699,190,23,23,'#fff3c5');
    for(let i=0;i<32;i++) {
      const y=229+noise(i,5)*168,x=60+noise(i,8)*720;
      rect(x+5*sin(t*.35+i),y,6+noise(i,3)*20,.9,'#d4fff157');
    }
    terrain(t,1.85,348+2*sin(t*.14),152+2*sin(t*.08),420);
    for(let i=0;i<3;i++) {
      const x=65+((i*283+t*4)%870)-120;
      ctx.globalAlpha=.45;ctx.drawImage(clouds(i),x,189+i*47,180,49);
    }
    ctx.globalAlpha=1;
    if(!calm) {ctx.save();ctx.translate(225,-24);ctx.scale(1.13,.85);leviathan(hit*.72);ctx.restore();}
    polygon([[70,177],[110,177],[735,384],[683,384]],'#f5fff522');
    ctx.restore();
    for(const x of [294,540]) {
      polygon([[x-8,162],[x+5,162],[x+15,401],[x-8,401]],'#324c57');
      line([[x-6,177],[x-4,386]],'#b3c7be',2);
    }
    line([[82,404],[759,404]],'#d8bd85',3);
    // Curved ceiling, luggage lockers and inlaid strips use only a few vector surfaces.
    polygon([[0,0],[1120,0],[1055,113],[770,147],[0,144]],shade(0,148,'#142e40','#50717b','#92a49b'));
    for(let i=0;i<6;i++) {
      const x=-80+i*194;
      line([[x,0],[x+56,75],[x+149,142]],'#19374477',3);
      line([[x+19,0],[x+72,73],[x+159,133]],'#b7cdc23d',1);
    }
    polygon([[0,101],[780,112],[790,151],[0,142]],'#294652');
    line([[0,135],[784,145]],'#ffcc80',4);
    for(let i=0;i<5;i++) {
      const x=50+i*149;
      line([[x,107],[x+8,136]],'#102a39',2);rect(x+38,120,38,3,'#a8bbb1');
    }
    rect(0,414,817,58,shade(414,472,'#71847d','#3e565d'));
    for(let i=0;i<19;i++) oval(ctx,28+i*41,437,2,2,'#bdc9b5');
    polygon([[0,479],[808,435],[1120,468],[1120,630],[0,630]],shade(435,630,'#243e49','#101f2e'));
    for(const x of [745,830]) line([[822+(x-745)*.3,440],[x,630]],'#ddbd75',2);
    for(let i=0;i<5;i++) line([[810-i*12,461+i*i*8],[860+i*17,461+i*i*8]],'#809e9466',1);
    // The exit retracts automatically after the passenger stands up.
    rounded(839,145,228,338,30);ctx.fillStyle='#172e3b';ctx.fill();
    ctx.save();rounded(851,158,203,312,23);ctx.clip();
    rect(851,158,203,312,shade(158,470,'#91d5e9','#ffe6b6','#237c9c'));
    ctx.drawImage(clouds(1),872,258,236,65);
    terrain(t,1.5,451,25,949);
    const doorX=851+203*opened;
    rect(doorX,158,203*(1-opened),312,shade(158,470,'#8fa39c','#5b7575','#304e5c'));
    if(opened<1) {
      rounded(doorX+48,192,102,89,20);ctx.fillStyle='#1b4259';ctx.fill();
      line([[doorX+62,333],[doorX+140,333]],'#243d49',9);
      rect(doorX+98,315,13,34,'#e4b76c');
      textAt('EXIT',doorX+101,302,'#f8e6b8',15,'center');
    }
    ctx.restore();
    rect(886,118,133,24,calm?'#91d9b2':'#ff9059');
    textAt(calm?'安全带已系好':'紧急出口',952,135,'#173a3c',13,'center');
    seat(128,514,1.15,1);seat(390,491,.92,2);seat(654,465,.67,3);
    if(stand<1) {
      ctx.save();ctx.translate(505,610+stand*150);
      for(const s of [-1,1]) {
        oval(ctx,s*63,24,44,91,'#172b39',s*.16);
        oval(ctx,s*67,-4,37,46,'#40534d',s*.16);
        line([[s*54,-12],[s*82,18]],'#829180',2);
      }
      line([[-102,49],[93,55]],'#162531',14);rect(-7,44,28,19,'#d7ba80');
      ctx.restore();
    }
    if(!calm) {
      rect(0,146,width,5,`rgba(255,105,62,${.4+.3*sin(hit*8)})`);
      if(hit>.65&&hit<1.4) for(let i=0;i<12;i++) {
        const age=hit-.65;
        line([[770+age*140*cos(i*2.4),143+age*age*250],[774+age*170*cos(i*2.4),148+age*age*280]],'#ffdc83',2);
      }
    }
    ctx.restore();
    panel(26,25,337,60);textAt('SKYFALL  /  十岛观景航班',43,50,'#ffe3a4',18);
    textAt(calm?'已就座 · 海上巡航':'怪物袭击 · 紧急撤离',43,73,calm?'#b9dfd7':'#ffbd8a',14);
    panel(847,25,247,76);
    const remaining=Math.ceil(cabinSeconds-f.t);
    const clock=String(Math.floor(remaining/60)).padStart(2,'0')+':'+String(remaining%60).padStart(2,'0');
    textAt(calm?'距离穿越十岛':'航班遭到袭击',864,49,'#c9e1d8',14);
    textAt(clock,1076,84,calm?'#fff2cd':'#ffac77',32,'right');
    panel(305,548,510,59);
    textAt(calm?'欣赏窗外十岛 · 可选按 K 快进到遇袭':f.phase==='door'?'舱门已打开 · 按 L 跳出机舱':stand<1?'机身受损 · 正在解开安全带并站起':'已站起 · 舱门正在自动打开',560,585,'#fff1ce',19,'center');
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
    const waiting=f.phase==='fall' && f.age>=hold-jump;
    panel(26,26,265,48);
    textAt(waiting?'安全高度 · 等待开伞':f.phase==='fall'?'十岛上空 · 自由落体':'日光岛 · 滑翔进近',43,57,'#fff6dc',18);
    const y=415-alt/480*220;
    panel(991,157,100,294);
    for(let i=0;i<=24;i++) rect(1010,195+i*220/24,i%4?10:22,2,'#c7e1dc');
    textAt('高度 / M',1041,182,'#c7e1dc',13,'center');
    rect(1005,y-15,80,30,'#ffbf4d'); textAt(String(Math.ceil(alt)),1045,y+7,'#10283a',20,'center');
    panel(350,536,420,62);
    if (f.phase==='fall') {
      rect(369,548,42,38,waiting?'#ff9950':'#ffcd59');
      textAt('O',390,576,'#152839',24,'center');
      textAt(waiting?'按 O 开伞后继续下降':'按 O 打开降落伞',430,575,'#fffbed',21);
      rect(350,596,420,3,`rgba(255,189,78,${.6+.4*sin(f.motion*6)})`);
    } else textAt('WASD  /  方向键微调落点',560,574,'#fff5d7',20,'center');
  }
  function drawFlight() {
    updateFlightButton();
    const f=flight;
    if (!f) return;
    ctx.save(); ctx.setTransform(1,0,0,1,0,0); ctx.globalAlpha=1;
    ctx.lineCap='round'; ctx.lineJoin='round'; ctx.textBaseline='alphabetic';
    if (f.phase==='cabin' || f.phase==='attack' || f.phase==='door') {
      cabin(f);ctx.restore();return;
    }
    const age=f.phase==='glide'?f.age:0, p=unit(age/glide);
    const t=f.phase==='glide'?f.opened+age:jump+f.age;
    const k=ease(0,.55,age), out=ease(jump,2.65,t);
    const alt=f.phase==='fall'?fallHeight(t):fallHeight(f.opened)*(1-p)**1.45;
    const {ground,zoom}=scenery(t,alt,p);
    ctx.save();aircraft(t);
    const land=ease(.62,1,p), sway=sin(f.motion*3)*(1-land);
    const x=560+f.x*zoom, y=ground-f.z*zoom*.69;
    const scale=.51+.57*out+.12*p;
    const bodyY=239+out*(98+11*sway+36*k)-33*sin(out*PI)-38*sin(k*PI);
    if(p>.45) oval(ctx,x,y,20+land*16,9+land*4,`rgba(17,40,41,${.45*ease(.45,1,p)})`);
    ctx.translate(x+(1-out)*(11-69*sin(out*PI))+sway*16*out,bodyY*(1-land)+(y-50*scale)*land);
    ctx.rotate(.48*sin(out*PI)+.1*sway*out+.1*f.vx*(1-land)); ctx.scale(scale,scale);
    if(k>0) canopy(k,t);
    jumper(t,k,p);
    ctx.restore(); instruments(f,alt); ctx.restore();
  }
  Object.assign(globalThis,{startFlight,flightActive,openChute,updateFlight,drawFlight,flightAction,flightPhase,updateFlightButton});
})();
