'use strict';
// Coastal scenery. Distant details are painted once and projected in world space.
const sceneryCache = new Map();
function illustration(key, w, h, render) {
  if (!sceneryCache.has(key)) {
    const image = document.createElement('canvas');
    image.width=w; image.height=h;
    render(image.getContext('2d'));
    sceneryCache.set(key,image);
  }
  return sceneryCache.get(key);
}
function oval(c,x,y,rx,ry,color,angle=0) {
  c.fillStyle=color;
  c.beginPath(); c.ellipse(x,y,rx,ry,angle,0,Math.PI*2); c.fill();
}
function clouds(i) {
  return illustration('cloud'+i,640,176,c=>{
    for(let j=0;j<86;j++) {
      const x=70+noise(j,i+3)*500, t=Math.sin((x-70)/500*Math.PI);
      const r=12+noise(i+6,j)*30+t*20;
      const y=136-r*.6-noise(j+18,i)*t*52;
      oval(c,x,y,1.36*r,r*.8,'#fffdfa96');
    }
    c.globalCompositeOperation='source-atop';
    const g=c.createLinearGradient(0,20,0,176);
    g.addColorStop(0,'#fffdf5'); g.addColorStop(.5,'#f8f9efc0'); g.addColorStop(1,'#98bfdc');
    c.fillStyle=g; c.fillRect(0,0,640,176);
  });
}
function sky() {
  const horizon=height/2-focal*Math.tan(camera.pitch);
  const gradient=ctx.createLinearGradient(0,horizon-350,0,horizon+6);
  gradient.addColorStop(0,'#356d9b'); gradient.addColorStop(.55,'#81b6d6'); gradient.addColorStop(1,'#f5f1d9');
  ctx.fillStyle=gradient;ctx.fillRect(0,0,width,height);
  const sunX=width/2+Math.tan(.53-player.yaw)*focal;
  const haze=ctx.createLinearGradient(0,horizon-132,0,horizon);
  haze.addColorStop(0,'#f9ecd400');haze.addColorStop(1,'#ffeaca85');
  ctx.fillStyle=haze;ctx.fillRect(0,horizon-132,width,132);
  if(Math.cos(.53-player.yaw)>.1) {
    const g=ctx.createRadialGradient(sunX,horizon-184,2,sunX,horizon-184,222);
    g.addColorStop(0,'#fffef3');g.addColorStop(.07,'#fff8db');g.addColorStop(.16,'#fff4c48f');g.addColorStop(1,'#fff5d000');
    ctx.fillStyle=g;ctx.fillRect(0,0,width,height);
  }
  for(let j=0;j<22;j++) {
    const a=j*Math.PI/11-player.yaw+.06;
    if(Math.cos(a)<.45)continue;
    const x=width/2+focal*Math.tan(a), w=210+noise(j,3)*360;
    if(x+w/2<0||x-w/2>width)continue;
    ctx.globalAlpha=.38+noise(j,2)*.29;
    ctx.drawImage(clouds(j%4),x-w/2,horizon-62-noise(j,9)*203,w,w*.24);
  }
  ctx.globalAlpha=1;
  for(let b=0;b<4;b++) {
    const pts=[[-4,horizon+4]];
    for(let x=-4;x<=width+4;x+=4) {
      const a=player.yaw+Math.atan((x-width/2)/focal);
      const peak=32+25*Math.sin(7*a+4*b)+16*Math.cos(15*a+b)+8*Math.sin(42*a)+3*Math.cos(132*a+3*b)+1.5*Math.sin(273*a);
      pts.push([x,horizon-Math.max(0,peak+23-18*b)]);
    }
    pts.push([width+4,horizon+4]);polygon(pts,['#bed1d3','#93b1b9','#638e98','#436f72'][b]);
  }
  const sea=ctx.createLinearGradient(0,horizon,0,horizon+height*.48);
  sea.addColorStop(0,'#85c8cf');sea.addColorStop(.09,'#377fa0');
  sea.addColorStop(.42,'#13688b');sea.addColorStop(1,'#115672');
  ctx.fillStyle=sea;ctx.fillRect(0,horizon,width,height);
  for(let i=0;i<116;i++) {
    ctx.fillStyle=i%4?'#b7ebe37d':'#fff8dc';
    ctx.fillRect(noise(i,16)*width,horizon+noise(i,6)*22,2+noise(i,18)*23,.5+noise(i,15));
  }
}
// Sample the shoreline once. Queries intersect the very same edges drawn at y=0.
const coastSteps=128,coastAngle=2*Math.PI/coastSteps;
function makeCoast(z,rx,rz,phase,x=0,theme=0) {
  const points=[];
  for(let i=0;i<coastSteps;i++) {
    const a=i*coastAngle,s=Math.sin(a),c=Math.cos(a);
    const ripple=Math.sin(3*a+phase)+.65*Math.sin(7*a-phase)+.32*Math.sin(15*a+phase)+.15*Math.sin(29*a);
    const r=1/Math.sqrt((s/rx)**2+(c/rz)**2)+s*ripple;
    points.push({s,c,r});
  }
  return {x,z,points,theme,bound:Math.max(rx,rz)+2.2};
}
const islandCoasts=[makeCoast(5,32,31,.7),makeCoast(78,33,29,2.1),
  makeCoast(5,27,25,3.4,76,1),makeCoast(78,27,25,5.1,76,2),
  makeCoast(5,27,25,1.3,152,3),makeCoast(78,27,25,4.2,152,4),
  makeCoast(5,27,25,2.7,228,5),makeCoast(78,27,25,.2,228,6),
  makeCoast(5,27,25,5.8,304,7),makeCoast(78,27,25,3.9,304,8)];
// realms.js loads later. Geometry and region ownership never depend on water level.
function sunkenId(){return typeof submergedIsland==='number'?submergedIsland:0;}
function coastIndex(x,z){
  const column=Math.max(0,Math.min(4,Math.ceil((x-38)/76)));
  return column*2+(z>41.5?1:0);
}
const lightTerrain=typeof navigator!=='undefined'&&
  (navigator.hardwareConcurrency<=4||navigator.deviceMemory<=4);
function coastDistance(x,z,coast) {
  x-=coast.x;
  const dz=z-coast.z,r=Math.sqrt(x*x+dz*dz);
  if(!r)return coast.points[0].r;
  const a=Math.atan2(x,dz)/coastAngle;
  const i=(Math.floor(a)+coastSteps)%coastSteps;
  const p=coast.points[i],q=coast.points[(i+1)%coastSteps];
  const dx=q.r*q.s-p.r*p.s,dy=q.r*q.c-p.r*p.c;
  const distance=r*(p.r*(p.s*dy-p.c*dx)/(x*dy-dz*dx)-1);
  return Math.abs(distance)<1e-10?0:distance;
}
function landDistance(x,z) {
  let best=-Infinity;
  const hidden=sunkenId();
  for(let i=0;i<islandCoasts.length;i++) {
    if(i+1===hidden)continue;
    const coast=islandCoasts[i];
    const limit=coast.bound-best;
    if(limit>0&&(x-coast.x)**2+(z-coast.z)**2<limit*limit)
      best=Math.max(best,coastDistance(x,z,coast));
  }
  return best;
}
function islandNumber(x,z) {
  const i=coastIndex(x,z);
  return i+1!==sunkenId()&&coastDistance(x,z,islandCoasts[i])>=0?i+1:0;
}
const coastalHomes=[[-6,13],[11,14],[-14,-7],[13,-8],[-12,63],[12,63],[-13,88],[13,88],
  ...islandCoasts.slice(2).flatMap(({x,z})=>[[x-11,z+6],[x+11,z+6]])].map(([x,z])=>({x,z}));
function coastalClearing(x,z,pad) {
  return houseClearing(x,z,coastalHomes,pad)||
    (x-1)**2+(z-25)**2<(4+pad)**2||x*x+(z-80)**2<(8+pad)**2||
    (x+6)**2+(z-57)**2<(4+pad)**2;
}
let visibleTrees,hiddenGrove;
const coastalTrees=[{island:1,x:17,z:24,radius:1.65,tall:12.4,beacon:true,lighthouse:true}];
function nearbyTrees(x,z) {
  // noise() loads after this script. Build the finite grove on first use.
  if(coastalTrees.length===1) {
    for(let i=-5;i<48;i++)for(let j=-4;j<16;j++) {
      const px=(i+.2+.6*noise(i,j))*7,pz=(j+.2+.6*noise(j+.4,i))*7;
      const island=coastIndex(px,pz)+1,coast=islandCoasts[island-1];
      if(!coast||Math.abs(px-coast.x)<7.6||coastDistance(px,pz,coast)<4)continue;
      const tall=5.3+5.1*noise(i+2.4,j),type=coast.theme?3+coast.theme:Math.floor(noise(j+9,i+.7)*4);
      if(coastalClearing(px,pz,Math.max(3.6,tall*.38))||
         coastalTrees.some(t=>(px-t.x)**2+(pz-t.z)**2<25))continue;
      coastalTrees.push({island,x:px,z:pz,tall,type,radius:.18+(tall-5.3)*.027+.04*noise(j,i+13)});
    }
  }
  const hidden=sunkenId();
  if(hidden!==hiddenGrove){
    hiddenGrove=hidden;
    visibleTrees=hidden?coastalTrees.filter(t=>t.island!==hidden):coastalTrees;
  }
  return visibleTrees;
}
const leafTones=[
  ['#153b32','#23513b','#376a43','#598747','#8aa950','#c5cd71'],
  ['#243d2c','#355333','#52733b','#799141','#a6b950','#dbd577'],
  ['#263e36','#385945','#507957','#77975a','#9eb868','#e0de94'],
  ['#122f2b','#1b4439','#265941','#3d724e','#689652','#a9ba65'],
  ['#07382b','#07583c','#098852','#25b862','#75de72','#c3f990'],
  ['#311b54','#502678','#7842a9','#a663cd','#d592f3','#ffcef8'],
  ['#662832','#963c32','#bc5033','#e7733b','#ffa452','#ffdd8d'],
  ['#144053','#1f6177','#298c9b','#42b8b8','#79dfdb','#cafffc'],
  ['#60384c','#91405a','#bd5371','#ed7b99','#ffadc2','#ffe6ee'],
  ['#554424','#806426','#ac8326','#dba735','#ffce53','#fff5af'],
  ['#20385d','#345985','#527eb1','#78a7d6','#a7d7fa','#effaff'],
  ['#243c35','#355b49','#527c53','#80a650','#b7d960','#ecffa1']
];
function leafCluster(type,variant) {
  return illustration('leaves'+type+variant,256,192,c=>{
    const tones=leafTones[type],pine=type===3;
    let seed=1729+variant*371+type*97;
    const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
    // Overlapping sprays with deep undersides and broken sunlit edges.
    for(let k=0;k<34;k++) {
      const a=k*2.4,r=Math.sqrt(rand()),dx=r*Math.cos(a),dy=r*Math.sin(a);
      const x=128+dx*85,y=96+dy*54+(pine?Math.abs(dx)*36-17:0);
      const size=19+rand()*19,light=1.5-dy+dx*.53+rand()*.8;
      oval(c,x,y,size*.86,size*.55,tones[Math.max(0,Math.floor(light)-1)],dx*.38);
      for(let n=0;n<68;n++) {
        const angle=rand()*6.283,d=Math.sqrt(rand()),sx=d*Math.cos(angle),sy=d*Math.sin(angle);
        const tone=clamp(Math.floor(light-sy*1.65+sx*.46+rand()*1.3-.6),0,5);
        oval(c,x+sx*size,y+sy*size*.73,2+rand()*5,pine?1.1:1.5+rand()*2,tones[tone],pine?dx*.65:rand()*3.14);
      }
    }
  });
}
function woodSegment(a,b,r,s,sides,bark=false,rotate=null,cap=0) {
  const lower=[],upper=[],colors=[];
  for(let i=0;i<sides;i++) {
    const angle=i*2*Math.PI/sides,dx=Math.cos(angle),dz=Math.sin(angle);
    const base=[a[0]+dx*r,a[1],a[2]+dz*r],tip=[b[0]+dx*s,b[1],b[2]+dz*s];
    lower.push(rotate?rotate(base):base);
    upper.push(rotate?rotate(tip):tip);
    colors.push(.78+.34*Math.cos(angle+Math.PI/sides-1.04)+.13*noise(i,7));
  }
  for(let i=0;i<sides;i++) {
    const j=(i+1)%sides,base=lower[i],tip=upper[i];
    const count=faces.length;
    surface([base,lower[j],upper[j],tip],paint(0x886449,colors[i]));
    if(!bark||faces.length===count)continue;
    // Draw tapered fissures on the visible facets at the same sort depth.
    const face=faces[count],p=face.pixels;
    if(p.length!==4)continue;
    const point=(u,v)=>[0,1].map(k=>(p[0][k]*(1-u)+p[1][k]*u)*(1-v)+(p[3][k]*(1-u)+p[2][k]*u)*v);
    for(let f=0;f<7;f++) {
      const u=.08+.74*noise(i,f),v=noise(f+5,i)*.74,len=.12+noise(i+4,f)*.34;
      faces.push({depth:face.depth,color:f%3?'#291e1966':'#ffdb9e52',pixels:[point(u,v),point(u+.09,v+.08),point(u+.04,Math.min(1,v+len)),point(u-.04,v+.1)]});
    }
  }
  if(cap)surface(cap>0?upper:lower.reverse(),'#edbd80');
}
function drawTree(t,d,fall=null) {
  const {x,z,tall:h,radius:r,type}=t,pine=type===3,close=d<(lightTerrain?10:16);
  const seed=noise(x,z),lean=(seed-.5)*h*.09;
  const fork=pine?.24:.32,cut=.06*h;
  let rotate=null,sin=0;
  if(fall) {
    const angle=clamp(fall.progress,0,1)*Math.PI/2,cos=Math.cos(angle);
    sin=Math.sin(angle);
    const {dx,dz,length=9}=fall;
    // Rotate every ring and branch about the cut. Match the final tip to the supplied log length.
    rotate=([px,py,pz])=>{
      const along=(px-x)*dx+(pz-z)*dz;
      const rise=(py-cut)*(1+sin*sin*(length/(.87*h-cut)-1));
      const shift=rise*sin+along*(cos-1);
      return [px+shift*dx,Math.max(.025,cut+rise*cos-along*sin+(r-cut)*sin*sin),pz+shift*dz];
    };
  }
  const bend=lean*(1-sin),sides=close?7:5;
  const trunk=y=>[x+bend*y*y,y*h,z+bend*y*.38];
  if(close||fall) {
    woodSegment(trunk(0),trunk(.06),r,r*.95,sides,close,null,fall?1:0);
    woodSegment(trunk(.06),trunk(fork),r*.95,r*.81,sides,close,rotate,fall?-1:0);
  } else woodSegment(trunk(0),trunk(fork),r,r*.81,5);
  woodSegment(trunk(fork),trunk(.87),r*.81,.025,close?8:5,close,rotate);
  const shade=h*(pine?.18:.26),crown=rotate?rotate(trunk(.72)):trunk(.72);
  shadowAt(crown[0]-.23*h*(1-sin),crown[2]-.39*h*(1-sin),shade,shade*1.27,.12*h,'#172f343d');
  if(fall) {
    const end=rotate(trunk(.87)),u=fall.dz*r,v=-fall.dx*r;
    surface([[x+u,.01,z+v],[x-u,.01,z-v],[end[0]-u,.01,end[2]-v],[end[0]+u,.01,end[2]+v]],'#12242160',true);
    if(d>34) {
      billboard(crown[0],crown[2],h*.71*(1-.7*sin),.89+sin,leafCluster(type,0),crown[1]-h*.47*(1-sin));
      return;
    }
  }
  shadowAt(x-.45,z-.7,r*1.6,.92,.49,'#122a3059');
  if(close)shadowAt(x,z,2*r,1.6*r,0,'#12242166');
  const count=close?(pine?9:7):(pine?5:4);
  for(let i=0;i<count;i++) {
    const v=i/(count-1),a=seed*6.28+i*2.4,dx=Math.cos(a),dz=Math.sin(a);
    const span=h*(pine?.158:.19)*(1-v*v)*(.72+.28*noise(i,seed));
    const y=fork+v*(.72-fork),start=trunk(y),rise=h*(pine?.115:.152);
    const mid=[start[0]+dx*span*.56,start[1]+rise*.43,start[2]+dz*span*.56];
    const tip=[start[0]+dx*span,start[1]+rise,start[2]+dz*span];
    if(close&&i<4) {
      woodSegment(start,mid,r*.46,r*.24,5,false,rotate);
      woodSegment(mid,tip,r*.25,.024,4,false,rotate);
      woodSegment(mid,[tip[0]-.33*span*dz,tip[1]+rise*.32,tip[2]+.33*span*dx],r*.17,.015,4,false,rotate);
    } else if(i<3)woodSegment(start,tip,r*.38,.025,3,false,rotate);
    const size=h*(pine?.31-.13*v:.34+.055*noise(seed,i));
    const [tx,ty,tz]=rotate?rotate(tip):tip;
    billboard(tx,tz,size*(pine?.59:.75),pine?1.7:1.33,leafCluster(type,i%3),Math.max(0,ty-size*(pine?.25:.36)));
    if(close&&i<6)shadowAt(tx-h*.24*(1-sin),tz-h*.41*(1-sin),size*.38,size*.43,.36,'#172e3022');
  }
}
function shadowAt(x,z,rx,rz,drift=0,color='#1a353338') {
  const pts=[];
  for(let i=0;i<16;i++) {
    const a=i*Math.PI/8;
    pts.push([x+rx*Math.cos(a)+drift*Math.sin(a),.014,z+rz*Math.sin(a)]);
  }
  surface(pts,color,true);
}
function billboard(x,z,tall,ratio,image,y=0) {
  const center=cameraPoint([x,y+tall*.5,z]);
  if(center[2]<near)return;
  const [sx,sy]=screen(center),h=focal*tall/center[2],w=ratio*h;
  if(sx+w/2<0||sx-w/2>width||sy+h/2<0||sy-h/2>height)return;
  faces.push({depth:center[2],image,bounds:[sx-w/2,sy-h/2,w,h]});
}
function grassTuft(type,theme=0) {
  return illustration('grass'+theme+type,128,80,c=>{
    const colors=theme?leafTones[3+theme]:['#354b2e','#526b36','#748a40','#a4ad55','#d4c67a'];
    for(let i=0;i<76;i++) {
      const x=23+noise(i,type+4)*82,lean=(x-64)*.39+noise(i,7)*16-7;
      const y=76-noise(i,3)*9,h=(16+noise(type+1,i)*47)*(1-Math.abs(x-64)*.009);
      c.fillStyle=colors[Math.floor(noise(i,type+9)*4+type*.4)];
      c.beginPath();c.moveTo(x-2,y);c.quadraticCurveTo(x+lean*.2,y-h*.65,x+lean,y-h);
      c.quadraticCurveTo(x+lean*.36,y-h*.52,x+2,y);c.fill();
      if(type===2&&i%9===0)oval(c,x+lean,y-h,1.5,6,'#e5cf88',lean*.03);
    }
  });
}
function houseClearing(x,z,houses,padding=0) {
  return houses.some(h=>Math.abs(h.x-x)<3.65+padding && Math.abs(h.z-z)<3.25+padding);
}
function groundDetail(){
  const grain=illustration('grit',512,256,c=>{
    for(let i=0;i<29000;i++){
      c.fillStyle=i%2?'#ffefd62c':'#0e192b2e';
      c.fillRect(noise(i,1)*512,noise(i,5)*256,.7+noise(i,8)*2,1);
    }
  });
  const y=height/2-focal*Math.tan(camera.pitch)+24;
  ctx.save();ctx.beginPath();ctx.rect(0,y,width,height);ctx.clip();
  ctx.globalAlpha=.55;ctx.fillStyle=ctx.createPattern(grain,'repeat');ctx.fillRect(0,0,width,height);ctx.restore();
}
function beacon(x,z) {
  const t=transformAt(x,z,.22);
  for(let i=0;i<5;i++) {
    const r=1.65-i*.14;
    rings(t,0,0,[[i*2,r,r],[i*2+2,r-.14,r-.14]],i%2?0xde4b37:0xf8ead1,12);
  }
  rings(t,0,0,[[10,1.45,1.45],[10.35,1.45,1.45],[10.37,.86,.86],[11.6,.86,.86]],0x354951,12);
  rings(t,0,0,[[10.55,.88,.88],[11.45,.88,.88]],0xffcd69,12);
  rings(t,0,0,[[11.6,1.25,1.25],[12.4,.1,.1]],0xc54c33,12);
}

function coastRing(coast,offset) {
  return coast.points.map(({s,c,r},i)=>{
    const radius=r+(typeof offset==='function'?offset(i):offset);
    return [coast.x+s*radius,0,coast.z+c*radius];
  });
}
const coastPalettes=[
  ['#caa875','#e3c58f','#f1d99f','#cbbf77','#a5ae62','#879952'],
  ['#49ad89','#87d8a1','#cdf3b7','#82d589','#52bf70','#299957'],
  ['#9462bd','#ca92df','#f3caf5','#c99ce1','#ae7acc','#905cb5'],
  ['#bc7053','#de9265','#ffcd90','#d68c58','#c87647','#ae583b'],
  ['#509ea7','#80cbd2','#bdf5ed','#71cbc9','#43acae','#338e99'],
  ['#c5768c','#eea8ad','#ffded0','#e295a4','#ce7891','#b95f80'],
  ['#ce9137','#ecb957','#fff1a8','#eac75a','#d3af45','#ba9235'],
  ['#709fc8','#a2cbee','#e7faff','#9ec3dc','#7fa6ce','#6187b7'],
  ['#88ab52','#b8d875','#efffa6','#a1c456','#86af46','#658e38']
];
const coastLayers=islandCoasts.map(coast=>({
  coast,
  water:[[8,'#158fac48'],[6,'#21b2b86b'],[4.2,'#37c6bd91'],[2.7,'#71d9cba6'],[1.45,'#a5e4ceba'],[.6,'#d1ebcd']]
    .map(([r,color])=>[coastRing(coast,r),color]),
  land:[0,-.48,-1,-2.6,-3.1,-3.6]
    .map((r,k)=>[coastRing(coast,i=>r*(1+.13*Math.sin(i*.31)+.08*Math.cos(i*.81))),coastPalettes[coast.theme][k]])
}));
function drawCoasts() {
  const time=performance.now()*.001;
  const hidden=sunkenId();
  const visible=coastLayers.filter(({coast},i)=>{
    if(i+1===hidden)return false;
    if(lightTerrain&&(coast.x-camera.x)**2+(coast.z-camera.z)**2>145**2)return false;
    const [side,up,depth]=cameraPoint([coast.x,0,coast.z]),r=coast.bound+8;
    return depth+r>near&&Math.abs(side)<(depth+r)*width/(2*focal)+r&&Math.abs(up)<(depth+r)*height/(2*focal)+r;
  });
  for(const {water} of visible)for(const [points,color] of water)surface(points,color,true);
  // Ripples are anchored to the water plane. Land painted last masks every crest.
  const u=Math.floor(camera.x/2),v=Math.floor(camera.z/2);
  if(landDistance(camera.x,camera.z)<25)for(let i=u-16;i<=u+16;i++)for(let j=v-16;j<=v+16;j++) {
    const dx=i*2-camera.x,dz=j*2-camera.z,depth=dx*camera.sine+dz*camera.cosine;
    if(depth< -3||Math.abs(dx*camera.cosine-dz*camera.sine)>depth*width/(2*focal)+5)continue;
    const n=noise(i,j),x=i*2+2*n,z=j*2+2*noise(j,i+3)+.16*Math.sin(time*1.7+7*n);
    if(landDistance(x,z)>1)continue;
    const p=project([x,0,z]);if(!p||p[1]>height+8)continue;
    const glint=.5+.5*Math.cos(time*2.3+i*3+j*7),w=focal*(.06+.32*n)/Math.max(1,depth);
    oval(ctx,p[0],p[1],w,.45+w*.044,glint>.83?'#fff9daba':n>.42?'#d5ffff63':'#06496a42');
    if(depth<16)oval(ctx,p[0]+w*.54,p[1]+w*.16,w*.5,.4+w*.023,'#e5ffff85');
  }
  for(const {coast,land} of visible) {
    if((coast.x-camera.x)**2+(coast.z-camera.z)**2>65**2){
      for(const i of [0,2,5])surface(...land[i],true);
      continue;
    }
    const wave=i=>.84+.42*Math.sin(time*1.8+i*coastAngle*9)+.19*Math.cos(i*coastAngle*25-time);
    surface(coastRing(coast,wave),'#ebfff7ab',true);
    surface(coastRing(coast,i=>wave(i)*.78),coast.theme===2?'#daa9fc':coast.theme?'#66efb5':'#9fdcce',true);
    surface(coastRing(coast,.17),'#fffde6',true);
    for(let i=0;i<coastSteps;i++) {
      const {s,c,r}=coast.points[i],l=r+wave(i),x=coast.x+s*l,z=coast.z+c*l;
      if((x-camera.x)**2+(z-camera.z)**2>22*22)continue;
      for(let k=0;k<5;k++) {
        const a=noise(i,k)-.5,b=noise(k+3,i)*.42;
        const p=project([x+c*a+s*b,0,z-s*a+c*b]);if(!p)continue;
        const size=clamp(focal*(.012+.041*b)/Math.max(.4,Math.hypot(x-camera.x,z-camera.z)),.45,9);
        oval(ctx,p[0],p[1],size*1.8,size*.63,'#ffffffbe');
      }
    }
    for(const [points,color] of land)surface(points,color,true);
  }
}
function meadowTone(x,z) {
  const i=Math.floor(x/18),j=Math.floor(z/18);
  const smooth=t=>t*t*(3-2*t),u=smooth(x/18-i),v=smooth(z/18-j);
  const a=noise(i+11,j+8)*(1-u)+noise(i+12,j+8)*u;
  const b=noise(i+11,j+9)*(1-u)+noise(i+12,j+9)*u;
  return a*(1-v)+b*v;
}
function world() {
  const gx=Math.floor(player.x/4),gz=Math.floor(player.z/4);
  drawCoasts();
  for(let j=gz-15;j<=gz+15;j++) {
    const z=j*4;
    for(let i=gx-15;i<=gx+15;i++) {
      const x=i*4,v=cameraPoint([x+2,0,z+2]);
      if(v[2]<-4||Math.abs(v[0])>Math.max(0,v[2])*1.4+7)continue;
      if(v[2]>38||room)continue;
      const inland=landDistance(x+2,z+2);
      if(inland< -3)continue;
      const n=noise(i,j),tone=meadowTone(x+2,z+2);
      if(inland<6&&v[2]<16) {
        for(let k=0;k<28;k++) {
          const px=x+4*noise(i+k*.21,j),pz=z+4*noise(j-k*.17,i+5);
          const d=landDistance(px,pz);
          if(d<.15||d>2.6)continue;
          const r=.012+.047*noise(i-k,j);
          shadowAt(px,pz,r,r*.62,0,k%3?'#9b704159':'#fffbe6a8');
        }
      }
      if(inland<1)continue;
      const {x:road,theme}=islandCoasts[coastIndex(x+2,z+2)];
      if(inland>7&&Math.abs(x+2-road)>4.7) {
        shadowAt(x+4*n,z+2,1.6+n,1.2+tone,n-.5,theme===2?'#501a762c':theme?'#a3ff8124':tone>.53?'#455e3224':'#f1c56c24');
      }
      if(v[2]>28)continue;
      for(let k=0;k<7;k++) {
        const px=x+4*noise(j+.1*k,i+2),pz=z+4*noise(i+.1*k,j+3);
        if(noise(i+k,j+21)>tone*.7+.18||
          Math.abs(px-road)<(theme?5:4.25)+noise(i+k,j)*.55||landDistance(px,pz)<3.8||coastalClearing(px,pz,.5))continue;
        const p=cameraPoint([px,.18,pz]);
        if(p[2]<.5||Math.abs(p[0])>p[2]*width/(2*focal)+1)continue;
        const seed=noise(i+k+.13,j),size=.16+seed*.31;
        if(seed>.86&&Math.abs(px-road)>5.5&&
           !coastalClearing(px,pz,2)) {
          const h=.5+tone*.6;
          shadowAt(px-.25,pz-.2,h*.87,h*.53,.26,'#24372850');
          billboard(px,pz,h,1.52,leafCluster(theme?3+theme:0,k%3));
          billboard(px+.46*h,pz-.22,h*.69,1.6,leafCluster(theme?3+theme:1,(k+1)%3));
        } else if(p[2]<18) {
          billboard(px,pz,size,1.6,grassTuft(k%3,theme),-.025);
        }
      }
    }
  }
  const hidden=sunkenId();
  for(const [index,coast] of islandCoasts.entries()) {
    if(index+1===hidden||(coast.x-camera.x)**2+(coast.z-camera.z)**2>(lightTerrain?75:110)**2)continue;
    const {x:a,theme}=coast;
    const start=theme?coast.z-20:coast.z===5?-20:56;
    const end=theme?coast.z+20:coast.z===5?32:100;
    for(let z=start;z<end;z+=4) {
      const j=z/4,n=noise(j,41),roadView=cameraPoint([a,0,z+2]);
      if(roadView[2]<-5||Math.abs(roadView[0])>roadView[2]*1.25+7)continue;
      const strip=(offset,w,color,len=1)=>{
        const x=a;
        const points=[[a+offset-w,0,z],[a+offset+w,0,z],
          [x+offset+w,0,z+4.012*len],[x+offset-w,0,z+4.012*len]];
        surface(points,color,true);
      };
      if(theme) {
        strip(0,4.32,coastPalettes[theme][3]);
        strip(0,3.66,leafTones[3+theme][2]);
      } else {
        strip(0,4.32,'#a5a169');strip(0,4.04,'#bead85');strip(0,3.66,'#a39e83');
        strip(0,3.48,'#858778');
      }
      strip(0,3.3,paint(theme===1?0x256858:theme===2?0x594079:0x697170,.98+n*.025));
      for(const d of [-1,1]) {
        strip(3.23*d,.07,'#525b5659');strip(3*d,.045,'#dbd9bd');
        for(const track of [.86,2.24]) {
          strip(track*d,.29,'#26333317');strip(track*d,.14,'#25323210');
        }
      }
      strip(0,.06,'#dfce99',.49);
      if(Math.abs(z-player.z)<18)for(let k=0;k<20;k++) {
        const pz=z+noise(j,k)*4,px=a+(k<14?noise(k+.71,j)*5.9-2.95:
          (k%2?1:-1)*(3.32+noise(k+.71,j)*.95));

        const p=project([px,.02,pz]);if(!p)continue;
        const size=clamp(15/(.1+Math.hypot(px-camera.x,pz-camera.z)),.3,4);
        oval(ctx,p[0],p[1],size,size*.32,k>=14?(k%3?'#574e3c55':'#fff1be88'):k%2?'#293b3924':'#d6d6bc24');
      }
    }
  }
  groundDetail();
  for(const t of nearbyTrees(player.x,player.z)) {
    const {x,z,tall}=t,dx=x-camera.x,dz=z-camera.z,d2=dx*dx+dz*dz;
    if(d2>(lightTerrain?58:90)**2)continue;
    const [side,up,depth]=cameraPoint([x,tall*.5,z]);
    const fall=!t.beacon&&typeof treeFall==='function'?treeFall(t):null;
    const margin=fall?Math.max(tall,fall.length||9)+4:tall*.85;
    if(depth < -margin||Math.abs(side)>(depth+margin)*width/(2*focal)+margin||
       Math.abs(up)>(depth+margin)*height/(2*focal)+margin)continue;
    const eye=camera.y;
    try{
    if(!fall)camera.y-=cycloneLift(x,z);
    if(t.beacon) {
      shadowAt(x-1.6,z-2.6,1.6,3.9,1.8,'#172f344d');
      beacon(x,z);
    } else if(!fall&&d2>(lightTerrain?20:29)**2) {
      woodSegment([x,0,z],[x,tall*.6,z],t.radius,.08,4);
      billboard(x,z,tall*.71,.89,leafCluster(t.type,0),tall*.25);
    } else drawTree(t,Math.sqrt(d2),fall);
    }finally{camera.y=eye;}
  }
}
