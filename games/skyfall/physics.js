'use strict';
// The same walls and trunks constrain characters, visibility and the follow camera.
const bodyRadius=.36;
const buildingShapes=new WeakMap();
function buildingSolids(h){
  if(buildingShapes.has(h))return buildingShapes.get(h);
  const blocks=[];
  const add=(x,z,w,d,base,top,kind='wall')=>blocks.push({x:h.x+x,z:h.z+z,rx:w/2,rz:d/2,base,top,kind});
  for(const s of [-1,1]){
    add(3.5*s,0,.22,5.42,0,6.25);
    add(0,s*2.6,7.18,.24,2.35,3.90);
    add(0,s*2.6,7.18,.24,5.98,6.25);
    add(-3.295,s*2.6,.59,.24,3.90,5.98);
    add(2.455,s*2.6,2.27,.24,3.90,5.98);
    add(-.84,s*2.6,4.32,.24,3.90,5.98,'window');
    for(const k of [-1,1])add(k*2.325,s*2.6,2.51,.26,0,2.36);
  }
  add(-.91,0,5.18,5.2,3.10,3.20,'floor');
  add(2.59,2.015,1.82,1.17,3.10,3.20,'floor');
  add(0,0,7,5.2,6.18,6.26,'floor');
  add(0,0,7,5.2,6.26,towerLevels*stairs.height);
  add(-2.85,1.92,1,.82,0,.87,'table');
  add(-2.89,-1.86,.91,1.11,3.2,4.13,'table');
  buildingShapes.set(h,blocks);
  return blocks;
}
// Return the first contact along a segment. Infinity means there is no contact.
function blockTime(x,y,z,dx,dy,dz,b,r,person){
  const ex=b.rx+r,ez=b.rz+r,ox=x-b.x,oz=z-b.z;
  if(Math.abs(ox)>ex+Math.abs(dx)||Math.abs(oz)>ez+Math.abs(dz))return Infinity;
  let lo=0,hi=1;
  if(Math.abs(dx)<1e-9){if(Math.abs(ox)>ex)return Infinity;}
  else{const a=(-ex-ox)/dx,c=(ex-ox)/dx;lo=Math.max(lo,Math.min(a,c));hi=Math.min(hi,Math.max(a,c));}
  if(Math.abs(dz)<1e-9){if(Math.abs(oz)>ez)return Infinity;}
  else{const a=(-ez-oz)/dz,c=(ez-oz)/dz;lo=Math.max(lo,Math.min(a,c));hi=Math.min(hi,Math.max(a,c));}
  if(hi<lo)return Infinity;
  const bottom=b.base-(person?1.8:r),top=b.top+(person?0:r);
  if(Math.abs(dy)<1e-9){if(y>=top||y<=bottom)return Infinity;}
  else{const a=(bottom-y)/dy,c=(top-y)/dy;lo=Math.max(lo,Math.min(a,c));hi=Math.min(hi,Math.max(a,c));}
  return lo<=hi?lo:Infinity;
}
function trunkTime(x,y,z,dx,dy,dz,tree,r){
  const ox=x-tree.x,oz=z-tree.z,extent=tree.radius+r;
  if(Math.abs(ox)>extent+Math.abs(dx)||Math.abs(oz)>extent+Math.abs(dz))return Infinity;
  const a=dx*dx+dz*dz,b=ox*dx+oz*dz,c=ox*ox+oz*oz-extent*extent;
  if(c>0&&(a<1e-12||b>=0||b*b<a*c))return Infinity;
  const t=c<=0?0:(-b-Math.sqrt(Math.max(0,b*b-a*c)))/a;
  return t<=1&&y+dy*t<tree.tall+r?t:Infinity;
}
function obstruction(x,y,z,dx,dy,dz,r=0,person=false,contact=null){
  let first=Infinity;
  const chunks=Math.max(1,Math.ceil(Math.max(Math.abs(dx),Math.abs(dz))/30));
  for(let i=0;i<chunks;i++){
    const cx=x+dx*(i+.5)/chunks,cz=z+dz*(i+.5)/chunks;
    for(const h of nearbyHouses(cx,cz,20+r)){
      if(Math.abs(h.x-x)>5+r+Math.abs(dx)||Math.abs(h.z-z)>4+r+Math.abs(dz))continue;
      for(const b of buildingSolids(h)){
        if((person&&b.kind==='floor')||(!person&&b.kind==='window'))continue;
        const baseY=person&&b.kind==='table'?Math.floor((y+.001)/stairs.height)*stairs.height:y;
        const t=blockTime(x,baseY,z,dx,dy,dz,b,r,person);
        if(t<first){first=t;if(contact)contact.object=h;}
      }
    }
    for(const tree of nearbyTrees(cx,cz)){
      if(Math.abs(tree.x-x)>Math.abs(dx)+tree.radius+r||Math.abs(tree.z-z)>Math.abs(dz)+tree.radius+r||treeFall(tree))continue;
      const t=trunkTime(x,y,z,dx,dy,dz,tree,r);
      if(t<first){first=t;if(contact)contact.object=tree;}
    }
  }
  return first;
}
function clearPath(x,z,nx,nz,feet=0,r=bodyRadius){
  return obstruction(x,feet,z,nx-x,0,nz-z,r,true)>1;
}
function canWalk(x,z,oldX=player.x,oldZ=player.z){
  if(x< -48||x>349||z< -41||z>123)return false;
  if(!clearPath(oldX,oldZ,x,z,player.elevation+player.jump))return false;
  if(!deck.broken&&Math.abs(x-deck.x)<2.12&&Math.abs(z-deck.z)<.89)return false;
  for(const b of bosses){
    if(!b.hp||b.island===sunkenId())continue;
    const dist=Math.hypot(x-b.x,z-b.z);
    if(dist<4.5&&dist<Math.hypot(oldX-b.x,oldZ-b.z))return false;
  }
  for(const box of drops){
    if(box.broken||box.altitude+(box.lift||0)>player.elevation+player.jump+1.8||player.elevation>0)continue;
    const ex=Math.abs(x-box.x),ez=Math.abs(z-box.z);
    if(ex<1.27&&ez<1.18&&Math.hypot(x-box.x,z-box.z)<Math.hypot(oldX-box.x,oldZ-box.z))return false;
  }
  // Keep the two landings connected only via the staircase.
  for(const h of nearbyHouses(x,z,4)){
    const u=x-h.x,v=z-h.z;
    if(Math.abs(u)>3.5||Math.abs(v)>2.6)continue;
    const elevation=player.elevation;
    if(!onSteps()){
      const id=towerLootId(h,elevation>0);
      if(!searched.has(id)){
        const cx=elevation?-2.22:0,cz=elevation?.52:.83;
        if(Math.abs(u-cx)<(elevation?.73:1.22)&&Math.abs(v-cz)<1.13)return false;
        if(!elevation&&Math.abs(Math.abs(u)-1.22)<.78&&Math.abs(v-.22)<.77)return false;
      }
    }
    if(h===highRoom)continue;
    // Keep shoulders on their own side of the rail until the landing.
    if(v>stairs.start-.08&&v<stairs.end+.08&&Math.abs(u-stairs.left)<.25)return false;
    if(u>=stairs.left){
      if(oldX-h.x<stairs.left&&Math.abs(stairHeight(v)-elevation)>.001)return false;
      if(Math.abs(stairHeight(v)-elevation)>.28)return false;
    }else if(oldX-h.x>=stairs.left&&onSteps())return false;
  }
  return true;
}
function limitHeadroom(){
  if(player.airborne||!player.jump)return;
  let limit=1.35;
  for(const h of nearbyHouses(player.x,player.z,4)){
    const x=player.x-h.x,z=player.z-h.z;
    if(Math.abs(x)>3.5||Math.abs(z)>3.12)continue;
    if(Math.abs(x)<1.4&&Math.abs(Math.abs(z)-2.6)<.51&&!player.elevation)limit=.52;
    else if(Math.abs(z)<2.6&&!onSteps())limit=player.elevation?1.14:1.24;
    else if(onSteps())limit=.75;
  }
  if(player.jump>=limit){player.jump=limit;player.vy=Math.min(0,player.vy);}
}
function freeOutdoorSpot(x,z,r){
  if(!deck.broken&&Math.abs(x-deck.x)<r+1.93&&Math.abs(z-deck.z)<r+.8)return false;
  if(landDistance(x,z)<r+1||!clearPath(x,z,x,z,0,r))return false;
  return !nearbyHouses(x,z).some(h=>Math.abs(h.x-x)<3.55+r&&Math.abs(h.z-z)<2.8+r+2.2);
}
function placeOutside(x,z,r){
  for(let i=0;i<60;i++){
    const a=i*2.399963,dist=1.25*Math.sqrt(i);
    const px=x+dist*Math.cos(a),pz=z+dist*Math.sin(a);
    if(freeOutdoorSpot(px,pz,r))return {x:px,z:pz};
  }
  return null;
}
function patrol(t,dt){
  const nx=t.x+t.vx*dt,nz=t.z+t.vz*dt;
  if(landDistance(nx,nz)>.65&&clearPath(t.x,t.z,nx,nz)&&!houseAt(nx,nz)){
    t.x=nx;t.z=nz;
  }else{t.vx=-t.vx;t.vz=-t.vz;}
  t.phase+=dt*2.2;t.spin+=dt*.22;
}
function followCamera(sine,cosine){
  const x=player.x,z=player.z;
  const floor=onSteps()&&room?clamp((z-room.z-stairs.start)/tread,0,stairs.count)*rise:player.elevation;
  const y=floor+player.jump+1.58-player.water*.52;
  const lane=room&&!highRoom?smoothStep(clamp((x-room.x-stairs.left)/.52,0,1))*smoothStep(clamp((stairs.end+.38-Math.abs(z-room.z))/.52,0,1)):0;
  const offset=cameraOffset-(cameraOffset-.32)*lane;
  // Leave the top of the screen clear for the boss bar. Ease out of this framing on turns.
  let framing=0;
  if(!room)for(const b of bosses){
    if(!b.hp||b.island===sunkenId())continue;
    const bx=b.x-x,bz=b.z-z,forward=bx*sine+bz*cosine;
    const side=Math.abs(bx*cosine-bz*sine);
    if(forward<=0||forward>38)continue;
    const facing=smoothStep(clamp((forward*1.35+3-side)/(.75*forward+3),0,1));
    framing=Math.max(framing,facing*clamp((38-forward)/35,0,1));
  }
  const zoom=room?0:framing;
  focal=510-253*zoom;
  const boom=3.42+1.78*zoom*zoom;
  const dx=-sine*boom+cosine*offset,dz=-cosine*boom-sine*offset;
  const dy=.68-(player.airborne?0:player.jump*.19);
  const hit=obstruction(x,y,z,dx,dy,dz,.15);
  // Keep the camera on the indoor side of open windows.
  const windowView=room&&player.elevation===stairs.height&&(highRoom||x-room.x<stairs.left);
  const amount=windowView ? Math.min(.02,clamp(hit-.018,0,1)) : clamp(hit-.018,0,1);
  // Pull in immediately, ease out once the obstruction clears.
  const duration=Math.max(0,elapsed-(camera.lastTime??elapsed));
  const f=elapsed===0||camera.lastTime===undefined?amount:Math.min(amount,camera.boom+duration*3.2);
  const pitch=player.pitch-.32*zoom-.16*zoom**4+(windowView?.14:0)+lane*clamp(.21+.58*(.78-f),.12,.51);
  Object.assign(camera,{x:x+dx*f,y:y+dy*f,z:z+dz*f,boom:f,lastTime:elapsed,sine,cosine,pitch,
    pitchSin:Math.sin(pitch),pitchCos:Math.cos(pitch)});
}
