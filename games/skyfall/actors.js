'use strict';
// Launch and draw use the same moving joints, even during a sprint.
function soldierPose() {
  const geared=typeof equipped!=='undefined' && equipped===true;
  const item=geared && ['gun','grenade','ball'].includes(held)?held:'empty';
  const jump=Math.max(0,player.jump||0),airborne=!!player.airborne;
  // Height is in metres; only the leg pose uses the short jump range.
  const tuck=airborne?.28:Math.sin(Math.min(1.4,jump)/1.4*Math.PI*.5);
  const ground=transformAt(player.x,player.z,player.yaw);
  const water=airborne?0:clamp(player.water??0,0,1),swim=water*water*(3-2*water);
  const motion=clamp(player.motion??0,0,1),stroke=elapsed*2.25+(player.distance??0)*.65;
  const roll=Math.sin(stroke)*(.025+.047*motion),float=.078+.022*Math.sin(2*stroke);
  const base=([x,y,z])=>{
    const rise=Math.min(0,y-1.39),pitch=.43+.51*motion;
    const depth=float+y-1.39+rise*(Math.cos(pitch)-1)-x*roll*3;
    return ground([x,(y+jump+player.elevation)*(1-swim)+depth*swim,z+rise*Math.sin(pitch)*swim]);
  };
  const stair=water||airborne?null:stairPose();
  const shooting=item==='ball'?shootingPose():null;
  const gait=humanGait(base,player.stride,(player.motion??(player.stride?1:0))*(1-swim),
    player.side??0,player.forward??1,tuck*(1-swim),stair,item==='empty'?0:.085,shooting?.crouch||0);
  const {body}=gait;
  const pitch=camera.pitch+Math.atan2(aim.y-height*.5,focal)-flash*.7;
  const tilt=item==='empty'?0:shooting?clamp(pitch*.18,-.11,.09):clamp(pitch,-.7,.85);
  const swivel=item==='empty'?0:clamp(Math.atan2(aim.x-width*.5,focal),-.68,.68);
  let ballRaise=0;
  const arms=([x,y,z])=>{
    const reach=z*Math.cos(tilt)+y*Math.sin(tilt);
    const point=body([x*Math.cos(swivel)+reach*Math.sin(swivel),1.367+y*Math.cos(tilt)-z*Math.sin(tilt),
      .045+reach*Math.cos(swivel)-x*Math.sin(swivel)]);
    point[1]+=ballRaise;
    return point;
  };
  const model=([x,y,z])=>arms([x+.186+z*.17,y+.021,z]);
  const {lift=0,extend=0,dip=0,refill=1}=shooting||{};
  const load=shooting?.relax ? shooting.relax*(1-smoothStep(refill)) : 0;
  const ball=[.315-.127*lift+.035*load,.018-.078*dip+.365*lift+.235*extend-.215*load,
    .335-.099*lift+.078*extend-.142*load];
  if(water&&shooting)ballRaise=Math.max(0,.23-arms(ball)[1]);
  const mix=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t);
  function joints(s){
    const free=gait.freeArm(s),empty=item==='empty',gun=item==='gun';
    let elbow=empty?free.elbow:s<0?[-.193,-.215,.194]:[.343,-.201,.071];
    let hand=empty?free.hand:s<0?(gun?[.17,-.002,.397]:[-.266,-.283,.316]):(gun?[.187,-.074,.181]:[.361,.103,.15]);
    if(shooting)return basketballHands(shooting,s,arms,body,ball);
    const p=stroke+(s<0?Math.PI:0),reach=Math.cos(p),pull=Math.sin(p);
    const paddle=swim*(empty||(!gun&&s<0)?1:0);
    const high=Math.max(0,-pull),sweep=.09+.19*motion;
    const recovery=ground([s*(.39+.095*high),float-.088+.16*motion*high-.083*pull,.02+reach*sweep]);
    const catchPoint=ground([s*(.505-.11*reach+.07*pull),float-.18-.145*pull+.149*motion*high,.142+reach*(sweep+.126)]);
    return {elbow:mix(arms(elbow),recovery,paddle),hand:mix(arms(hand),catchPoint,paddle),paddle};
  }
  return {...gait,stair,arms,model,geared,item,water,swim,stroke,motion,ground,ball,shooting,joints};
}
function humanGait(base,cycle,motion,side,forward,tuck,stair=null,offset=0,crouch=0){
  const m=Math.min(1,Math.max(0,motion)),run=stair?0:m*m;
  const phase=stair?stair.phase:cycle;
  const swing=stair?stair.swing:m*Math.sin(phase);
  const breath=Math.sin(elapsed*2.4),idle=stair?0:(1-m)*(1-tuck);
  const bob=stair?stair.bob:.004*breath*idle-m*(.036-.023*Math.cos(2*phase))-.025*tuck-.135*crouch;
  const lean=stair?stair.lean:.055+.17*run*forward+.09*tuck+.13*crouch;
  const drive=swing*(stair?1:forward+.34*side)*(1-tuck);
  const shift=idle*(.019+.006*Math.sin(elapsed*1.25))-(stair?.02:.034*m)*Math.cos(phase)*(1-tuck);
  const hip=s=>[s*.094+shift,.925+bob+s*(idle*.006-.009*swing),s*(.048*drive+.016*idle)];
  const twist=offset+.115*drive+.035*idle;
  const body=([x,y,z])=>{
    const rise=y-.925,turn=twist*Math.min(1,Math.max(0,rise/.42));
    return base([x*Math.cos(turn)+z*Math.sin(turn)+shift+rise*(side*run*.095-shift*.9),
      y+bob-x*(.038*idle+.042*swing),z*Math.cos(turn)-x*Math.sin(turn)+rise*lean]);
  };
  function freeArm(s){
    const a=-.16-.34*run-.57*s*drive+s*(.46*tuck+.04*idle)+.022*breath;
    const b=a+.34+.83*run+.35*tuck+.08*s*drive;
    const elbow=[s*(.241+.054*tuck+.027*Math.abs(side)*m),-.294*Math.cos(a),.294*Math.sin(a)-.039];
    const hand=[s*(.236+.088*tuck+.022*m),elbow[1]-.258*Math.cos(b),elbow[2]+.258*Math.sin(b)];
    return {elbow,hand,b};
  }
  return {base,body,hip,bob,phase,swing,lean,freeArm,tuck,stair,m,side,forward,running:m>0||!!stair};
}
function releasePoint() {
  const {arms,model,item,joints,ball,water}=soldierPose();
  const point=item==='empty'?joints(1).hand:item==='ball'?arms(ball):
    item==='grenade'?arms([.36,.169,.161]):model([0,.026,.49+weapon().length*.5]);
  if(water)point[1]=Math.max(.065,point[1]);
  return point;
}
function drawSwimWake({ground,stroke,water,swim,motion,joints}){
  const centre=ground([0,0,0]),depth=cameraPoint(centre)[2];
  if(depth<=near)return;
  const hands=[joints(-1),joints(1)];
  faces.push({depth:depth-.32,render:()=>{
    ctx.save();ctx.lineCap='round';
    const alpha=ctx.globalAlpha*water;
    function ripple(origin,rx,rz,start,arc,opacity){
      ctx.beginPath();
      for(let i=0;i<=24;i++){
        const a=start+arc*i/24,offset=ground([rx*Math.cos(a),0,rz*Math.sin(a)]);
        const p=project([origin[0]+offset[0]-centre[0],0,origin[2]+offset[2]-centre[2]]);
        if(p)ctx.lineTo(...p);
      }
      ctx.globalAlpha=alpha*opacity;ctx.strokeStyle='#d4fff7';ctx.lineWidth=Math.max(1,.009*focal/depth);ctx.stroke();
    }
    for(let i=0;i<3;i++){
      const t=(stroke/Math.PI+i/3)%1,r=.21+.59*t;
      const origin=ground([0,0,-motion*t*.74]);
      ripple(origin,r,r*.69,3.27,2.92,.84*(1-t));
      ripple(origin,r,r*.69,.18,2.72,.27*(1-t));
    }
    for(const {hand,paddle} of hands){
      const contact=paddle*Math.max(0,1-Math.abs(hand[1])/.17);
      if(!contact)continue;
      ripple(hand,.14,.11,stroke,5.3,contact);
      for(let i=0;i<9;i++){
        const t=(stroke*1.7+i*.37)%1,a=i*2.4;
        const p=project([hand[0]+Math.cos(a)*t*.19,t*(1-t)*(.23+.46*motion),hand[2]+Math.sin(a)*t*.18]);
        if(p){ctx.globalAlpha=alpha*contact*(1-t);const r=focal/depth*(.005+.006*swim);oval(ctx,...p,r,r*1.5,'#efffff');}
      }
    }
    ctx.restore();
  }});
}
function drawSoldier() {
  const pose=soldierPose();
  const {arms,model,item}=pose, empty=item==='empty';
  if(pose.water)drawSwimWake(pose);
  else if(pose.stair){
    for(const foot of Object.values(pose.stair.feet)){
      if(foot.lift>.05)continue;
      const p=pose.base([foot.x,foot.y-.09,foot.z]);
      surface(Array.from({length:12},(_,i)=>[p[0]+.105*Math.cos(i*Math.PI/6),p[1],p[2]+.095*Math.sin(i*Math.PI/6)]),'#20161359',true);
    }
  }else if(!player.elevation)shadowAt(player.x-.25,player.z-.22,.42,.62,.34,'#16252566');
  else surface(Array.from({length:16},(_,i)=>[player.x+.4*Math.cos(i*Math.PI/8),player.elevation+.03,player.z+.3*Math.sin(i*Math.PI/8)]),'#15243555',true);
  if(player.airborne)drawFlightPack(pose);
  drawHuman(pose,false);
  if(empty)return;
  if(item==='ball'){
    if(pose.shooting.visible)drawBall(arms,...pose.ball,ballRadius);
    return;
  }
  if(item==='grenade')return drawCanister(arms,.36,.169,.161,.071);
  const w=weapon();
  const accent=hasGoldRounds?0xffc451:0x50f9ef;
  const view=cameraPoint(model([0,0,.25]));
  if(view[2]<=near)return;
  const detail=focal/view[2]>85;
  box(model,0,.012,.275,.112,.115,.414,w.color);
  box(model,0,.066,.281,.119,.038,.362,0x98adbd);
  box(model,0,.026,.509,.085,.082,.098,0x172336);
  box(model,0,.026,.531,.092,.089,.018,accent);
  box(model,0,-.088,.171,.068,.146,.079,0x19273b);
  box(model,0,-.128,.315,.075,.217,.089,0x202d41);
  box(model,0,-.221,.315,.084,.028,.098,accent);
  box(model,0,.105,.207,.066,.051,.086,0x152538);
  box(model,0,.105,.162,.042,.023,.006,accent);
  box(model,0,.02,.015,.068,.044,.14,0x26354a);
  box(model,0,-.01,-.049,.085,.124,.041,0x182234);
  if(detail)for(const s of [-1,1]) {
    // Floating fins, energy tubes and a travelling light inside the game prop.
    box(model,s*.074,.043,.29,.026,.057,.261,hasGoldRounds?0x69375b:0x48477d);
    box(model,s*.088,.051,.29,.009,.016,.234,0xd9f5ff);
    box(model,s*.064,-.014,.21,.018,.031,.195,0x182639);
    box(model,s*.075,-.014,.21,.008,.014,.18,accent);
    const flow=(elapsed*.7+s*.25+1)%1;
    box(model,s*.081,-.014,.13+.16*flow,.009,.022,.032,0xecffff);
    for(let i=0;i<3;i++)box(model,s*.059,.014,.36+.038*i,.009,.046,.019,0x142032);
  }
  if(flash>0) {
    const p=project(model([0,.026,.558]));
    if(p)faces.push({depth:2,spark:p});
  }
}
function drawFlightPack({body}) {
  const centre=cameraPoint(body([0,1.5,0]));
  if(centre[2]<=near)return;
  const scale=focal/centre[2],[cx,cy]=screen(centre);
  if(cx<-scale*2||cx>width+scale*2||cy<-scale*2||cy>height+scale*3)return;
  const detail=scale>85,n=detail?8:4;
  const accent=hasGoldRounds?0xffce73:0x62f9ed;
  box(body,0,1.25,-.19,.25,.39,.17,0x26344f);
  const patch=(points,color)=>{
    const world=points.map(p=>body(p));
    // The canopy and translucent exhaust must also be visible from underneath.
    surface(world,color);surface(world.slice().reverse(),color);
  };
  for(const s of [-1,1]){
    box(body,s*.2,1.23,-.21,.13,.32,.16,0x849bb9);
    box(body,s*.2,1.1,-.21,.14,.055,.17,accent);
    const plume=.31+.06*Math.sin(elapsed*13+s);
    patch([[s*.2-.065,1.07,-.21],[s*.2+.065,1.07,-.21],[s*.2,.99-plume,-.27]],'#5cddff88');
    if(detail)patch([[s*.2-.028,1.07,-.215],[s*.2+.028,1.07,-.215],[s*.2,1.02-plume*.7,-.27]],'#e2ffff');
  }
  // A swept, segmented wing canopy; all anchors share the flying body transform.
  const wing=x=>[x,2.22+.3*(1-(x/1.25)**2),-.17-.22*Math.abs(x/1.25)];
  for(let i=0;i<n;i++){
    const a=wing(-1.25+2.5*i/n),b=wing(-1.25+2.5*(i+1)/n);
    patch([a,b,[b[0],b[1]-.09,b[2]+.48],[a[0],a[1]-.09,a[2]+.48]],i%2?'#536cbb':'#72e4db');
    if(detail)patch([a,b,[b[0],b[1]-.027,b[2]+.045],[a[0],a[1]-.027,a[2]+.045]],'#e2fcff');
  }
  for(const s of [-1,1]){
    for(const x of (detail?[.55,1.16]:[1.16])){
      const end=wing(s*x),start=[s*.17,1.4,-.04];
      patch([start,[start[0]+.008,start[1],start[2]],[end[0]+.008,end[1]-.09,end[2]+.25],[end[0],end[1]-.09,end[2]+.25]],'#d9fcffb3');
    }
    if(detail){
      const end=body([s*1.2,2.12,.02]),p=project(end);
      if(p)faces.push({depth:cameraPoint(end)[2],render:()=>oval(ctx,...p,Math.max(1,scale*.018),Math.max(1,scale*.018),'#efffff')});
    }
  }
}
function drawCanister(t,x,y,z,r) {
  const shell=([u,v,w])=>t([x+r*u,y+r*v,z+r*w]);
  const glow=hasEnhancedGrenade?0xffce62:0x79eaff;
  const depth=cameraPoint(t([x,y,z]))[2],detail=depth>near&&focal*r/depth>6,sides=detail?12:6;
  rings(shell,0,0,[[-1,.31,.31],[-.72,.76,.76],[-.3,.98,.98],[.3,.98,.98],[.72,.76,.76],[.94,.36,.36]],hasEnhancedGrenade?0x725771:0x526d8d,sides);
  rings(shell,0,0,[[-.18,1,1],[.18,1,1]],0x152c46,sides);
  for(const s of [-1,1]) {
    const band=([u,v,w])=>shell([u,v+s*.48+.09*Math.cos(5*Math.atan2(w,u)),w]);
    rings(band,0,0,[[-.105,.93+s*.055,.93+s*.055],[.105,.93-s*.055,.93-s*.055]],s>0?glow:0xc4d9ec,sides);
  }
  rings(shell,0,0,[[.82,.57,.57],[1,.44,.44],[1.09,.27,.27]],0x25344f,detail?10:6);
  rings(shell,0,0,[[1.08,.26,.26],[1.16,.18,.18]],glow,detail?8:6);
  if(detail)for(const s of [-1,1])box(shell,s*.96,0,0,.065,.47,.14,glow);
}
const targetSteps=new WeakMap();
const rivalShirts=[
  ['#552331','#a53c30','#ef8050','#c94c33','#672732'],
  ['#40213c','#823453','#ef91a8','#b64669','#552341'],
  ['#583123','#ac5928','#ffd589','#db882f','#693c25']
];
function drawTarget(u) {
  const yaw=Math.atan2(player.x-u.x,player.z-u.z),ground=transformAt(u.x,u.z,yaw);
  const floor=(u.y??.9)-.9,sleeping=!!u.sleeping,dazed=!sleeping&&u.misfire>0;
  const resting=sleeping||dazed,breath=sleeping?.009*Math.sin(elapsed*1.65+(u.phase||0)):0;
  // u.y already includes flight. Keep the feet at that height, including at windows.
  const base=([x,y,z])=>ground([x+(dazed?.018*Math.sin(elapsed*7)*clamp(y/1.7,0,1):0),
    y+floor+breath*clamp((y-.9)/.8,0,1),z+(sleeping?.065*clamp((y-.9)/.8,0,1):0)]);
  const firing=resting?0:clamp((u.firing||0)/.16,0,1),ready=!resting&&(u.engaged||firing>0)?1:0;
  const kick=Math.sin(Math.PI*Math.sqrt(1-firing))*firing*1.4;
  const outfit=Math.abs(u.slot?.n||0)%rivalShirts.length;
  let step=targetSteps.get(u);
  if(!step||elapsed<step.time||elapsed-step.time>.5){
    step={x:u.x,z:u.z,time:elapsed,phase:u.phase||0,speed:0,side:0,forward:1,raise:ready};
    targetSteps.set(u,step);
  }
  const dt=elapsed-step.time;
  if(dt>0){
    step.raise+=(ready-step.raise)*(1-Math.exp(-dt*15));
    const dx=u.vx==null?u.x-step.x:u.vx*dt,dz=u.vz==null?u.z-step.z:u.vz*dt,d=Math.hypot(dx,dz);
    const speed=d<dt*12?d/dt:0;
    step.speed+=(speed-step.speed)*(1-Math.exp(-dt*12));
    if(speed>0){
      step.phase+=2*Math.PI*d/(.66+Math.min(1.35,step.speed*.42));
      const blend=1-Math.exp(-dt*14);
      step.side+=((dx*Math.cos(yaw)-dz*Math.sin(yaw))/d-step.side)*blend;
      step.forward+=((dx*Math.sin(yaw)+dz*Math.cos(yaw))/d-step.forward)*blend;
    }
    step.x=u.x;step.z=u.z;step.time=elapsed;
  }
  const gait=humanGait(base,step.phase,resting?0:Math.min(1,Math.sqrt(step.speed/3.8)),step.side,step.forward,0);
  const arms=([x,y,z])=>gait.body([x,1.367+y,.045+z]);
  if(firing>0)step.raise=1;
  const raise=resting?0:step.raise,sway=gait.swing*(1-raise);
  function joints(s){
    if(s<0){
      const free=gait.freeArm(s);
      return {elbow:arms(free.elbow),hand:arms(free.hand)};
    }
    const elbow=arms([.285-.035*raise,-.265+.17*raise+.025*kick,.055+.17*raise-.045*sway]);
    const hand=arms([.27-.115*raise,-.39+.355*raise+.055*kick,.285+.17*raise-.06*kick-.075*sway]);
    return {elbow,hand};
  }
  if(floor===0)shadowAt(u.x,u.z,.48,.4,.1);
  drawHuman({...gait,arms,joints,item:'pistol',indoor:!!u.windowHouse,geared:false,outfit,raise,kick,firing,sleeping,dazed},true);
  if(resting)drawTargetStatus(base,sleeping);
}
function drawTargetStatus(base,sleeping){
  const view=cameraPoint(base([0,1.92,0]));
  if(view[2]<=near)return;
  const scale=focal/view[2],[x,y]=screen(view);
  if(x<-scale||x>width+scale||y<-scale||y>height+scale)return;
  const detail=scale>85,count=detail?3:1;
  faces.push({depth:view[2]-.04,render:()=>{
    ctx.save();ctx.lineCap=ctx.lineJoin='round';
    ctx.strokeStyle=sleeping?'#bfe9ff':'#ffe29a';ctx.lineWidth=Math.max(1,scale*.014);
    for(let i=0;i<count;i++){
      const t=(elapsed*.55+i/3)%1;
      if(sleeping){
        const size=Math.max(4,scale*(.075+i*.012)),px=x+scale*(.12+i*.08),py=y-scale*(.08+t*.29);
        ctx.globalAlpha*=.9;
        ctx.beginPath();ctx.moveTo(px,py);ctx.lineTo(px+size,py);ctx.lineTo(px,py+size);ctx.lineTo(px+size,py+size);ctx.stroke();
      }else{
        const a=elapsed*3+i*Math.PI*2/count,px=x+Math.cos(a)*scale*.23,py=y+Math.sin(a)*scale*.065;
        const r=Math.max(3,scale*.055);ctx.beginPath();
        for(let j=0;j<10;j++){
          const b=-Math.PI/2+j*Math.PI/5,d=r*(j%2?.43:1);
          const q=[px+Math.cos(b)*d,py+Math.sin(b)*d];
          if(j)ctx.lineTo(...q);else ctx.moveTo(...q);
        }
        ctx.closePath();ctx.fillStyle=i%2?'#b9f6ff':'#ffdf7c';ctx.fill();
      }
    }
    ctx.restore();
  }});
}

// Local canvas units are millimetres. Each axis follows two projected joints.
const humanPaths=new Map();
function drawHuman(pose,rival) {
  const {base,body,arms,phase,swing,bob,running,tuck,item,geared,freeArm}=pose;
  const centre=cameraPoint(body([0,1.2,0]));
  if(centre[2]<=near)return;
  const scale=focal/centre[2],detail=scale>85;
  const [cx,cy]=screen(centre);
  if(cx<-scale||cx>width+scale||cy<-scale*1.6||cy>height+scale)return;
  const skin=rival?['#76463b','#b57355','#cd8964','#be7958','#90523f']:['#935942','#c88864','#dfa47e','#d99871','#ad6f52'];
  const cloth=rival?rivalShirts[pose.outfit??0]:['#143441','#295967','#67a5a8','#40818b','#193f50'];
  const denim=['#182434','#304159','#586e89','#3c506d','#1c293d'];
  const web=geared?['#182b46','#395572','#e1f5ff','#7297af','#20354d']:['#232d30','#414e48','#85866a','#65684e','#303833'];
  const energy=hasGoldRounds?'#ffd37b':'#79fff0',secondary=hasGoldRounds?'#ce8cae':'#a9acff';
  const dark=['#111923','#243039','#495962','#303f47','#131e28'];
  const leather=['#321f21','#673b30','#af7250','#784232','#402627'];
  const hair=rival?['#16151d','#2c2024','#523838','#352526','#19151b']:['#1a1417','#37241e','#54372c','#472d25','#211719'];
  const shade='#09152332',light='#fff5d526';
  function gradient(r,colors,y=0){
    if(!detail)return colors[3];
    const fabric=colors===cloth||colors===denim||colors===dark||colors===web;
    const g=ctx.createLinearGradient(-r,y,r,0);
    const tones=fabric?[colors[0],colors[1],colors[3],colors[3],colors[1]]:colors;
    tones.forEach((color,i)=>g.addColorStop([0,.25,.48,.7,1][i],color));
    return g;
  }
  function path(d,color,w=0){
    let p=humanPaths.get(d);
    if(!p){p=new Path2D(d);humanPaths.set(d,p);}
    if(w){ctx.strokeStyle=color;ctx.lineWidth=w;ctx.stroke(p);}
    else {ctx.fillStyle=color;ctx.fill(p);}
    return p;
  }
  function ovalAt(x,y,rx,ry,c){
    ctx.beginPath();ctx.ellipse(x,y,rx,ry,0,0,Math.PI*2);ctx.fillStyle=c;ctx.fill();
  }
  function part(a,b,length,paint,bias=0,mirror=1){
    const v=cameraPoint(a),w=cameraPoint(b);
    if(Math.min(v[2],w[2])<=near)return;
    const [x,y]=screen(v),[u,t]=screen(w),dx=u-x,dy=t-y;
    const depth=(v[2]+w[2])/2,k=focal/depth/1000;
    const angle=Math.atan2(-dx,dy),stretch=Math.max(.18,Math.hypot(dx,dy)/(length*k));
    // Intersect each joint axis with the world water plane before projecting.
    let waterline=null;
    if(pose.water){
      if(Math.max(a[1],b[1])<-.105)return;
      const fraction=Math.abs(a[1]-b[1])<.001?.5:clamp(a[1]/(a[1]-b[1]),0,1);
      const edge=project([a[0]+(b[0]-a[0])*fraction,0,a[2]+(b[2]-a[2])*fraction]);
      if(edge)waterline=edge[1];
    }
    faces.push({depth:depth+bias,render:()=>{
      ctx.save();
      if(waterline!==null){
        ctx.beginPath();ctx.rect(0,0,width,Math.max(0,waterline));ctx.clip();
      }
      ctx.translate(x,y);ctx.rotate(angle);ctx.scale(k*mirror,k);
      ctx.lineCap=ctx.lineJoin='round';
      paint(stretch,angle);ctx.restore();
    }});
  }
  // Both segments meet in the same midtone, even when their axes differ.
  function jointTone(d,color,start,end){
    const g=ctx.createLinearGradient(0,start,0,end);
    g.addColorStop(0,color);g.addColorStop(.48,color);g.addColorStop(1,color+'00');
    path(d,g);
  }
  function limbShape(a,b,length,r,colors,d,trim,bias=0,side=1){
    part(a,b,length,h=>{
      ctx.scale(1,h);path(d,gradient(r,colors));
      if(detail){
        jointTone(d,colors[3],-80,115);
        if(r>90)jointTone(d,colors[3],500,315);
        if(trim)trim();
      }
    },bias,side);
  }
  for(const s of [-1,1]){
    const {m,side,forward,stair}=pose,foot=stair&&stair.feet[s];
    const lift=foot?foot.lift:Math.max(0,s*Math.cos(phase))*m;
    const travel=(swing*s*.35-.07*lift)*(1-tuck);
    const fx=foot?foot.x:s*(.129-.042*m+.092*m*Math.abs(side))+side*travel*.68;
    const fy=foot?foot.y:.093+(.095+.155*m)*lift*lift*(1-tuck)+tuck*(.25+s*.055);
    const dz=foot?foot.z:forward*travel+s*.058*(1-m)*(1-tuck)+tuck*(s*.17-.16);
    const [hx,hy,hz]=pose.hip(s),dx=fx-hx,dy=hy-fy,dzHip=dz-hz;
    // Project the forward knee direction onto the plane normal to hip–ankle.
    const d2=Math.max(1e-8,dx*dx+dy*dy+dzHip*dzHip),out=s*.14;
    const dot=(out*dx+dzHip)/d2,kx=out-dx*dot,ky=dy*dot,kz=1-dzHip*dot;
    const bend=Math.sqrt(Math.max(0,.426**2-d2/4))/Math.max(.001,Math.hypot(kx,ky,kz));
    const hip=base([hx,hy,hz]),ankle=base([fx,fy,dz]);
    const knee=base([(hx+fx)/2+kx*bend,(hy+fy)/2+ky*bend,(hz+dz)/2+kz*bend]);
    limbShape(hip,knee,425,99,denim,'M-96 3 C-97 -88 90 -89 99 0 C108 91 91 205 79 265 Q60 351 68 399 C73 498 -64 500 -68 423 Q-66 383 -79 324 C-90 229 -113 114 -93 3Z',()=>{
      path('M82 42 Q104 122 66 278 L55 372',light,3);
      path('M-58 342 Q-17 367 48 361 L-9 375Z M-48 105 Q-5 99 58 60 Q20 104 -48 105',shade);
      if(geared){
        path('M-92 130 Q0 158 97 127 L92 161 Q0 190 -90 162Z','#25323b');
        path('M15 122 Q53 108 99 112 Q116 166 96 257 Q41 269 10 255Z',gradient(100,web));
        path('M12 124 L102 113 L101 159 Q59 180 13 159Z','#878568');ovalAt(60,151,7,7,'#363837');
      }
    },0,s);
    limbShape(knee,ankle,425,78,denim,'M-66 -10 C-62 -84 64 -83 68 -8 Q63 35 74 87 C92 177 48 251 54 314 L63 340 L53 356 Q66 379 51 404 Q0 424 -53 403 L-59 366 L-49 349 C-43 252 -91 157 -72 78Z',()=>{
      path('M-64 12 Q-9 82 61 24 Q38 83 -21 70 L-47 127Z',shade);
      path('M-61 23 Q1 57 57 15 L0 58Z M-48 339 L40 314 L-21 344Z M-48 370 L47 361 L5 380Z',shade);
      path('M60 80 Q75 150 44 295 M-42 353 L26 340',light,3);
      if(geared){
        path('M-67 -22 Q0 -5 67 -22 L67 27 Q0 48 -67 27Z',gradient(69,web));
        path('M-47 7 Q0 25 47 7',energy,6);
        path('M-42 70 L-34 207 L-13 231 L34 211 L45 71Z',gradient(45,web));
        path('M-26 93 L-20 182 L-3 197 L26 182',secondary,5);
      }
    },0,s);
    const angle=foot?-.08*lift:.58*lift*lift*(1-tuck)+.62*tuck;
    const shoe=(x,y,z)=>base([fx+s*x+s*z*.095,fy+y*Math.cos(angle)-z*Math.sin(angle),dz+z*Math.cos(angle)+y*Math.sin(angle)]);
    const heel=shoe(0,-.056,-.072),toe=shoe(0,-.056,.193);
    const sole=[[-.056,-.058],[0,-.082],[.056,-.058],[.067,.136],[.047,.187],[0,.2],[-.052,.182],[-.068,.13]];
    if(pose.water&&fy<.12&&ankle[1]<-.1)continue;
    for(let i=0;i<sole.length&&!pose.water;i++){
      const [x,z]=sole[i],[u,v]=sole[(i+1)%sole.length];
      surface([shoe(x,-.093,z),shoe(u,-.093,v),shoe(u,-.069,v),shoe(x,-.069,z)],rival?'#343437':'#ad9072',true);
    }
    part(heel,toe,265,h=>{
      ctx.scale(1,Math.max(.26,h));
      path('M-55 20 Q-49 -16 0 -12 Q54 -12 55 20 C49 98 80 172 63 235 Q55 273 0 271 Q-65 271 -66 222 C-73 161 -47 113 -55 20Z',gradient(68,rival?dark:leather));
      path('M-61 193 Q0 166 61 193 L57 207 Q0 188 -57 207Z',shade);
      if(detail)path('M-58 211 Q0 189 58 211 M-33 116 L32 123 M-34 137 L34 144 M-36 158 L36 165','#ecd5ac88',5);
    },-.015,s);
    part(shoe(0,.071,0),shoe(0,-.07,-.034),141,h=>{
      ctx.scale(1,h);
      path('M-56 0 Q0 -16 56 0 L60 119 Q55 150 0 145 Q-55 150 -60 119Z',gradient(61,rival?dark:leather));
      path('M-55 12 Q0 28 55 12',shade,14);
      path('M-58 120 Q0 136 58 120 L55 141 Q0 156 -55 141Z','#342c2a');
      if(detail){
        path('M-52 104 Q0 120 52 104 M-38 36 Q-45 80 -24 95 M38 36 Q45 80 24 95',light,4);
        path('M-12 4 L-9 60 Q0 66 9 60 L12 4',shade,9);
      }
    },-.048,s);
  }
  drawClothes();
  drawHead();
  drawArms();

  function drawClothes(){
    // Anchor the waistband to the hips even as the shoulders lean forward.
    part(body([0,1.46,0]),body([0,.925,0]),535,h=>{
      ctx.scale(1,h);
      path('M-169 459 Q-195 512 -191 579 C-184 615 -51 632 0 618 C51 632 184 615 191 579 Q195 512 169 459Z',denim[3]);
      if(!rival&&detail){
        path('M-177 533 Q-90 542 0 566 Q90 542 177 533 M0 559 L0 610',shade,6);
        path('M-155 550 L-47 570 L-57 603 Q-112 627 -157 591Z M155 550 L47 570 L57 603 Q112 627 157 591Z',light,3);
      }
      const shirt=path('M-58 2 Q-100 23 -166 39 Q-221 53 -223 118 C-215 207 -166 299 -179 369 Q-193 388 -178 405 L-188 440 L-180 454 Q-205 482 -184 510 Q0 541 184 510 Q202 480 180 462 L190 431 L177 401 Q188 386 177 356 C169 289 215 207 223 118 Q221 53 166 39 Q100 23 58 2Z',gradient(230,geared?dark:cloth,55));
      if(detail){
        const drape=ctx.createLinearGradient(0,44,0,515);
        drape.addColorStop(0,'#ffeac317');drape.addColorStop(.37,'#27353500');drape.addColorStop(1,'#10192650');
        ctx.save();ctx.clip(shirt);
        ctx.fillStyle=drape;ctx.fillRect(-225,0,450,535);
        ctx.strokeStyle='#e0f1de0c';ctx.lineWidth=1.7;ctx.beginPath();
        for(let i=60;i<516;i+=9){ctx.moveTo(-221,i);ctx.quadraticCurveTo(0,i+31,221,i-4);}
        ctx.stroke();ctx.restore();
      }
      path('M-214 95 Q-97 125 0 110 Q121 124 215 93 Q112 148 0 131 Q-112 147 -214 95',shade);
      path('M-183 45 Q-124 19 -62 17 L-26 96 Q-149 88 -183 45 M82 157 Q153 131 206 141 L147 249Z','#fff9db0c');
      path('M-206 190 Q-175 231 -77 268 L-167 244 Q-160 311 -15 355 Q-130 335 -172 303Z M177 361 Q126 398 23 416 L148 404 L95 435 L178 393Z M-180 415 Q-109 451 68 461 L-111 458 L-45 482 L-187 445Z',shade);
      if(detail){
        path('M-205 91 Q0 143 208 91 M-176 496 Q-50 520 179 497 M-174 404 Q-96 438 10 444 M54 401 Q136 380 165 348',light,4);
        path('M-169 55 Q-212 123 -152 212 M169 55 Q212 123 152 212 M-165 475 Q-25 495 113 471',shade,5);
        ctx.setLineDash([6,6]);path('M-175 503 Q-34 527 178 504 M-198 101 Q0 153 198 101','#f6efd66e',2);ctx.setLineDash([]);
      }
      if(rival){
        path('M-73 10 L0 135 L73 10Z','#452634');
        path('M0 113 L0 497 M-211 142 L-47 167 M211 142 L47 167','#f4b068',10);
        path('M-177 471 Q0 496 177 471',dark[1],36);
      }
      path('M-94 12 Q0 -22 94 12 L105 42 Q0 99 -105 42Z',geared?'#bd6238':rival?'#7b2b28':'#214451');
      path('M-93 37 Q0 86 93 37',light,5);
      if(!geared)return;
      path('M-182 490 Q0 514 182 490','#17243b',51);
      path('M-106 47 Q-207 23 -186 167 L-140 357 M106 47 Q207 23 186 167 L140 357','#263550',54);
      path('M-106 40 Q-207 16 -186 160 M106 40 Q207 16 186 160','#c3d9e6',10);
      path('M-175 184 Q-199 47 -67 51 L90 51 Q185 50 179 179 L178 443 Q181 517 80 512 L-97 510 Q-186 515 -178 425Z','#111c36');
      path('M-163 139 Q-161 61 -83 58 Q0 45 91 60 Q163 64 166 142 L169 427 Q162 481 94 481 Q0 495 -98 481 Q-168 474 -169 423Z',gradient(169,web));
      path('M-141 136 L-52 113 L0 151 L52 113 L141 136 L128 239 L0 285 L-128 239Z',gradient(142,web));
      path('M-135 140 L-48 123 L0 158 L48 123 L135 140',detail?'#f2fbff':secondary,6);
      path('M-129 290 L0 318 L129 290 L141 415 L0 456 L-141 415Z',gradient(145,web));
      path('M-125 313 L0 342 L125 313',secondary,9);
      path('M-45 199 L0 177 L45 199 L0 249Z','#162947');
      path('M-26 203 L0 189 L26 203 L0 231Z',energy);
      if(detail){
        path('M-112 184 L-110 353 L-82 384 M112 184 L110 353 L82 384','#152a42',19);
        path('M-112 184 L-110 353 L-82 384 M112 184 L110 353 L82 384',energy,7);
        const flow=(elapsed*.65)%1;
        for(const s of [-1,1])ovalAt(s*111,205+flow*133,5,13,'#efffff');
        path('M-127 407 L0 442 L127 407 M-157 163 L-151 231 M157 163 L151 231','#e3f5ff9e',4);
        path('M-58 479 H58',secondary,10);
      }
    },-.172);
  }

  function drawHead(){
    const head=y=>body([(item==='gun'?.029:0)-.009*swing,y,.035-(y-1.46)*pose.lean*.62]);
    part(head(1.76),head(1.46),300,h=>{
      ctx.scale(.864,Math.max(.82,h)*.952);
      ctx.rotate(.021*swing+.012*Math.sin(elapsed*1.65)+(pose.swim||0)*.046*Math.sin(pose.stroke||0));
      path('M-57 182 Q-48 267 -107 325 Q0 369 107 325 Q48 267 57 182Z',gradient(81,skin));
      path('M-47 239 Q-33 298 -7 323 Q-44 312 -58 279 M48 246 Q33 292 11 321 Q46 306 56 284',shade);
      path('M-60 225 Q0 279 60 225 L59 266 Q0 301 -59 266Z',shade);
      for(const s of [-1,1]){
        ovalAt(s*98,167,17,31,skin[3]);ovalAt(s*101,166,8,17,skin[1]);
      }
      path('M-99 127 C-110 -37 110 -37 99 127 L88 187 Q80 219 32 247 Q0 262 -32 247 Q-80 219 -88 187Z',gradient(100,skin));
      if(rival){
        path('M-79 122 Q-60 108 -20 126 M79 122 Q60 108 20 126',hair[1],10);
        if(pose.sleeping){
          path('M-73 137 Q-47 158 -21 137 M21 137 Q47 158 73 137','#51332e',7);
        }else if(pose.dazed){
          path('M-70 143 Q-68 121 -46 124 Q-23 127 -27 146 Q-32 161 -48 153 Q-60 148 -51 138 L-43 142 M24 143 Q26 121 48 124 Q71 127 67 146 Q62 161 46 153 Q34 148 43 138 L51 142','#51332e',5);
        }else{
          const blink=Math.pow(Math.max(0,Math.cos(elapsed*1.95+phase*.08)),180);
          ctx.save();ctx.translate(0,141);ctx.scale(1,1-.92*blink);ctx.translate(0,-141);
          path('M-71 139 Q-48 130 -23 140 Q-47 156 -71 139 M71 139 Q48 130 23 140 Q47 156 71 139','#ffe9d3');
          for(const s of [-1,1]){
            ovalAt(s*46,141,8,8,'#513228');ovalAt(s*46,141,4,5,'#211b1b');
            ovalAt(s*46-2,138,1.9,1.9,'#ffe6cd');
          }
          ctx.restore();
          path('M-74 139 Q-52 126 -22 139 M74 139 Q52 126 22 139','#532f2a',4);
        }
        path('M-77 150 Q-49 167 -21 149 Q-52 159 -77 150 M77 150 Q49 167 21 149 Q52 159 77 150 M-7 141 L-21 181 Q-4 191 16 182 Q-12 185 -7 141',shade);
        path('M-16 181 Q-13 178 -7 182 M6 182 Q12 178 16 181 M-31 205 Q-3 209 31 204','#743f35',4);
        path('M-23 209 Q0 218 22 208 Q1 226 -23 209','#9e5141');
        path('M-77 194 Q0 262 77 194 Q5 300 -77 194','#4a28222e');
        path('M-94 160 Q-81 103 -88 80 Q-26 106 56 54 L87 87 L94 160 Q140 29 85 21 Q38 -36 -54 4 L-97 -2 L-87 19 Q-136 40 -94 160Z',gradient(113,hair));
        if(detail)path('M-91 56 Q-28 61 37 9 M-87 72 Q-19 84 67 29 M75 41 Q104 56 98 101',light,4);
      }else{
        path('M-99 159 Q-127 115 -111 77 L-123 89 Q-117 32 -77 21 L-92 7 Q-41 8 -16 -9 Q24 -28 73 12 L68 -2 Q129 37 112 102 L120 92 Q110 139 96 156 L87 144 Q86 192 67 222 Q58 217 51 216 Q46 225 26 227 L33 221 Q2 235 -28 224 L-25 230 Q-65 223 -78 204 L-76 218 Q-95 190 -91 144Z',gradient(113,hair,72));
        path('M-112 77 Q-63 28 25 14 Q-60 55 -100 123 Q-84 84 -112 77 M-85 170 Q-39 82 60 49 Q-51 120 -57 206 L-65 167Z M-29 233 Q-9 172 63 113 Q16 169 10 230Z M68 207 Q67 136 107 95 Q79 166 68 207','#20141880');
        if(detail){
          path('M-96 72 Q-44 16 30 12 M-92 119 Q-37 35 67 27 M-70 136 Q-21 63 77 47 M-19 158 Q23 98 79 72 M50 182 Q63 127 95 99','#b47b5029',7);
          path('M-90 88 Q-30 15 44 19 M-77 130 Q-20 42 86 36 M-54 129 Q-11 68 51 53 M-44 189 Q-24 132 58 84 M5 190 Q33 137 91 91 M77 149 Q82 115 105 81','#efbd8336',2);
        }
      }
      if(detail&&!geared){
        ctx.save();ctx.lineWidth=1.6;
        for(let i=0;i<26;i++){
          const f=i/25,j=4*Math.sin(i*7.33);
          ctx.beginPath();
          if(rival){
            ctx.moveTo(60-f*53,11+j);ctx.quadraticCurveTo(24-f*90,58+j,-79,47+f*33);
          }else{
            ctx.moveTo(5+84*f,9+f*56+j);
            ctx.bezierCurveTo(-39+f*139,29+f*41,-104+f*169,68+f*53,-94+f*156,120+95*Math.sin(f*2)+j);
          }
          ctx.strokeStyle=i%3?'#190e1352':'#e4ac763d';ctx.stroke();
        }
        ctx.restore();
      }
      if(geared){
        path('M-116 112 L-123 219 M116 112 L123 219','#26363b',47);
        path('M-137 144 Q-142 -35 0 -35 Q142 -35 137 144 Q0 200 -137 144Z',gradient(138,['#243640','#49626b','#91a5a4','#546d73','#23343d'],110));
        path('M-130 87 Q0 125 130 87 M-131 137 Q0 185 131 137','#1a2a32',19);
        path('M-118 49 Q0 87 118 49',light,5);
        path('M-111 120 Q0 157 111 120 L102 162 Q0 197 -102 162Z','#192d4b');
        path('M-96 137 Q0 170 96 137',energy,8);
        path('M-41 83 L0 61 L41 83 L0 112Z',secondary);
        if(detail){
          path('M-114 42 Q-50 -2 -12 4 M22 8 Q86 15 115 59','#edfaff99',7);
          path('M-129 170 L-129 210 M129 170 L129 210',energy,6);
        }
      }
    },-.19);
  }

  // Keep the silhouette readable even when the forearm points into the camera.
  function drawPistol(){
    ctx.rotate(-.78*(1-pose.raise)+.29*pose.kick);
    if(pose.indoor){
      path('M-156 -96 H47 L58 -27 H24 L31 60 H-30 L-40 -24 H-156Z','#192236');
      path('M-151 -90 H39 L48 -57 H-151Z','#94bcd5');
      path('M-139 -77 H-44','#79f6f3',10);
      ovalAt(-151,-61,14,19,'#48e6e7');
      ovalAt(-2,14,43,38,gradient(42,skin));
      path('M-35 2 H-7 M-34 18 H-9',shade,4);
      if(pose.firing>.48){ovalAt(-164,-60,75,75,'#ffb44177');ovalAt(-166,-60,29,29,'#fffadb');}
      return;
    }
    const shell='M-280 -96 H-235 L-220 -126 H-86 V-157 H-29 L-19 -126 H41 L55 -95 H137 V-108 H169 V24 H134 V-59 H50 L29 -28 L41 62 H-18 L-32 -24 H-93 L-118 113 L-180 104 L-157 -27 H-231 V-43 H-280Z';
    path(shell,'#101725',14);path(shell,'#28354b');
    path('M-232 -96 L-213 -119 H33 L48 -85 H-231Z','#b5c9dc');
    path('M-165 -67 H25 L11 -47 H-176Z M-176 82 L-116 91 L-121 109 L-179 100Z M-78 -147 H-41 V-130 H-78Z','#52f9eb');
    path('M-136 -17 L-151 68 M-120 -17 L-135 70','#526b83',8);
    for(let i=0;i<3;i++)path(`M${-206+i*26} -111 l-7 21`,'#101725',12);
    ovalAt(-273,-69,22,28,'#6affff');ovalAt(-273,-69,14,19,'#123649');
    path('M27 -21 Q-6 -44 -38 -26 Q-54 -5 -35 29 Q-10 49 28 32 Q45 10 27 -21Z',gradient(43,skin));
    path('M-34 -6 L-8 -5 M-32 10 L-8 12 M-25 25 L-5 26',shade,4);
    const pulse=clamp((pose.firing-.55)/.45,0,1);
    if(!pulse)return;
    ctx.translate(-273,-69);ctx.scale(.55+.45*pulse,.55+.45*pulse);
    ctx.globalAlpha*=Math.sqrt(pulse);
    ovalAt(0,0,144,144,'#ffc34a45');
    path('M-185 0 L-48 -25 L-83 -113 L-10 -52 L54 -147 L38 -39 L131 -46 L52 6 L100 83 L17 45 L-26 132 L-39 38 L-137 72 L-66 17Z','#ffb438');
    ovalAt(0,0,49,49,'#fffbd1');
  }

  function drawArms(){
    for(const s of [-1,1]){
      const empty=item==='empty',free=freeArm(s);
      const shoulder=body([s*.19,1.386,.003]);
      const {elbow,hand,paddle=0}=pose.joints?pose.joints(s):{elbow:arms(free.elbow),hand:arms(free.hand)};
      part(shoulder,elbow,300,h=>{
        ovalAt(0,8,65,59,cloth[3]);
        ctx.scale(1,h);
        path('M-59 121 Q-59 248 -46 308 C-39 363 50 363 51 294 Q73 206 60 131Z',gradient(64,skin));
        path('M-60 157 Q0 185 62 152 L61 202 Q-7 226 -56 194Z',shade);
        path('M-69 17 Q-65 -47 -16 -49 C49 -45 73 10 72 87 L82 156 Q26 185 -72 161 L-65 127 Q-84 69 -68 17Z',gradient(80,cloth));
        path('M-68 146 Q0 166 78 140',rival?'#ffbd72':light,8);
        if(detail)path('M-56 112 Q-4 149 65 103 L24 127 L69 121 Q9 153 -56 112Z',shade);
      },rival?-.16:-.047,s);
      part(elbow,hand,267,(h,angle)=>{
        ovalAt(0,0,46,42,skin[3]);
        ctx.save();ctx.scale(1,h);
        path('M-48 2 C-46 -61 43 -66 49 -4 C72 87 37 148 32 263 Q1 282 -32 263 C-34 162 -72 96 -48 2Z',gradient(58,skin));
        if(detail)path('M-28 62 Q-24 126 -9 207 Q-37 125 -28 62',light);
        if(geared){
          path('M-43 153 Q0 167 43 153 L37 269 H-37Z',gradient(45,web));
          path('M-35 184 Q0 197 35 184',energy,6);
          if(detail)path('M-29 211 L-24 245 L21 245',secondary,4);
        }
        ctx.restore();ctx.translate(0,267*h);
        const glove=geared?dark:skin;
        if(item==='pistol'&&s>0){
          ctx.rotate(-angle);
          drawPistol();
          return;
        }
        if(empty||item==='pistol'||item==='ball'||paddle){
          if(pose.shooting){
            const {extend,flick,relax,refill}=pose.shooting;
            const open=extend*(1-relax);
            ctx.rotate(-.58*refill+(s>0?1.85*flick:.64)*open);
          }else ctx.rotate(.09+.1*s*swing);
          const curl=pose.shooting ? (pose.shooting.visible ? .3 : pose.shooting.flick*.55) : (.26+.55*pose.m)*(1-paddle);
          path('M-31 -18 Q-46 19 -37 65 Q-4 91 34 64 Q43 25 30 -18Z',gradient(41,glove));
          for(let i=0;i<4;i++){
            const x=-28+18*i,end=66+[59,67,61,46][i]*(1-.58*curl);
            ctx.save();ctx.translate(x,58);ctx.rotate((1.5-i)*(.047+.053*paddle));
            ctx.scale(1,(end-58)/70);
            path('M-10 0 Q-10 39 -7 62 Q-2 76 7 62 L10 0Z',glove[3]);
            if(detail){
              path('M-9 9 L-7 58 M-7 28 Q0 31 7 27 M-6 46 Q0 48 6 45',shade,2);
              ovalAt(0,56,5,8,light);
            }
            ctx.restore();
          }
          path('M-29 5 Q-62 32 -48 69 Q-39 79 -34 55 L-22 30Z',glove[3]);
          return;
        }
        path('M-32 -15 Q-51 19 -43 53 Q-39 94 -17 99 Q23 111 37 83 Q50 48 31 -15Z',gradient(44,glove));
        path('M-30 11 Q-62 31 -48 66 Q-28 78 -23 43Z',glove[3]);
        if(detail)path('M-24 69 L-19 93 M-5 69 L-2 99 M14 68 L17 95',shade,4);
      },rival?-.17:-.03,s);
    }
  }
}
