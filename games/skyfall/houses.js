'use strict';
// Locations double as the clearance map for trees and the collision geometry.
const homes=coastalHomes.map(({x,z},i)=>({x,z,island:coastIndex(x,z)+1,id:'villa-'+i,yaw:0,seed:(i*.37+.18)%1,
  downstairs:[8,1,2,3,0,5,6,7,3,6,1,5][i%12],upstairs:[4,9,10,11,12,13,14,15,10,12,14,9][i%12]}));
function nearbyHouses(x=0,z=0,r=Infinity){
  const hidden=sunkenId();
  return homes.filter(h=>!h.collapse&&h.island!==hidden&&Math.abs(h.x-x)<=r&&Math.abs(h.z-z)<=r);
}
function displayLoot(h,upper,t,board){
  const id=towerWeapon(h,upper),w=weapons[id];
  const cx=upper?-2.22:-1.22,cz=upper?.52:.22;
  const y=(upper?stairs.height+1.28:.84)+Math.sin(elapsed*2.5+id)*.035;
  const length=.28+w.length*.53;
  board(cx,y,cz,length,.128,.113,w.color);
  board(cx-length*.28,y-.124,cz,.097,.156,.102,0x48372d);
  board(cx,y+.071,cz,length,.024,.122,0xd6ba73);
  if(id!==8){board(cx+length*.5,y,cz,.24,.055,.054,0x273946);board(cx-.09,y+.104,cz,.16,.066,.078,0x31424a);}
}
function houseAt(x,z){return nearbyHouses(x,z).find(h=>Math.abs(h.x-x)<3.5&&Math.abs(h.z-z)<2.6)||null;}
function drawHouse(h,tilt){
  const t=tilt||transformAt(h.x,h.z,0),d=distanceFromPlayer(h);
  const inside=!tilt&&room?.id===h.id;
  if(!tilt&&!inside&&d>(lightTerrain?12:24))return drawDistantHouse(h);
  if(inside)drawCeiling(h,t);
  const wall=[0xbad0c7,0xf0d0a8,0xcbbaa7,0xb3cbd6,0xc7c9b1,0xd5b8a3,0x9dbcc2,0xefdcb8][homes.indexOf(h)%8];
  const board=tilt?(...args)=>box(t,...args):(x,y,z,w,height,depth,col)=>buildingBox(h.x+x,y,h.z+z,w,height,depth,col);
  const floor=(x,z,w,depth,col)=>surface([[x,0,z],[x+w,0,z],[x+w,0,z+depth],[x,0,z+depth]].map(t),col,true);
  shadowAt(h.x-1.45,h.z-1.1,4.6,3.65,1.4,'#1b303447');
  if(!tilt&&d<21){
    floor(-3.5,-2.6,7,5.2,'#4d3e30');
    for(let i=0;i<16;i++)floor(-3.5,-2.6+i*.325,7,.318,paint(0xb19370,.77+noise(i,h.seed)*.18));
    floor(-1,-2.4,2,4.8,'#2b5254');floor(-.91,-2.3,1.82,4.6,'#b19b6f');floor(-.86,-2.25,1.72,4.5,'#486762');
    if(inside&&!player.elevation){
      board(-2.85,.82,1.92,1,.1,.82,0x825535);
      for(const x of [-3.2,-2.5])board(x,.42,1.92,.11,.82,.69,0x694732);
      floor(-3.4,.23,2.7,1.06,'#ffe8ad4a');
    }
  }
  if(!inside||player.elevation<stairs.height)for(const s of [-1,1]){
    {
      for(const side of [-1,1]){
        const x=side*2.33;
        board(x,1.6,s*2.6,2.38,3.2,.16,wall);
        board(x,.23,s*2.6,2.38,.46,.2,0x776e5d);
        if(inside||s*(camera.z-h.z)>2.45){
          board(x,1.67,s*2.6,1.38,1.4,.23,0xefe6ce);
          board(x,1.67,s*2.6,1.16,1.18,.27,0x355569);
          board(x,1.67,s*2.6,.065,1.22,.3,0xb3c2b6);
          board(x,1.67,s*2.6,1.24,.064,.3,0xb3c2b6);
          board(x,.96,s*2.6,1.58,.105,.39,0x9c8b77);
          board(side*1.14,1.22,s*2.6,.15,2.44,.27,0x436062);
        }
      }
      board(0,2.83,s*2.6,2.35,.74,.16,wall);
      board(0,2.43,s*2.6,2.45,.14,.37,0x374f51);
    }
    {
      board(s*3.5,1.6,0,.16,3.2,5.32,wall);
      board(s*3.5,.27,0,.22,.54,5.33,0x726a5b);
      for(const z of [-1.1,1.1]){
        board(s*3.5,1.7,z,.24,1.39,1.25,0xf1e7cf);board(s*3.5,1.7,z,.26,1.19,1.06,0x456377);
        board(s*3.5,1.7,z,.3,1.21,.07,0xdddbc9);
      }
    }
  }
  if(d<23&&inside)drawSteps(h,board,t);
  drawUpperFloor(h,t,board,inside);
  if(!tilt&&d<19&&!searched.has(h.id)&&(!inside||player.elevation===0)){
    drawDrop({x:h.x,z:h.z+.83,altitude:0});
    for(const s of [-1,1]){
      board(s*1.22,.27,.22,.92,.54,.84,0x6b5840);
      board(s*1.22,.56,.22,1,.08,.94,0xb38d5e);
    }
    const y=.82+Math.sin(elapsed*3)*.045;
    displayLoot(h,false,t,board);
    drawCanister(t,1.10,y,.22,.146);drawCanister(t,1.39,y-.045,.18,.102);
  }
}
function drawCollapse(h){
  const {progress,dx,dz}=h.collapse,p=clamp(progress,0,1);
  // Rotate in the vertical plane of the fall, then flatten the shell on impact.
  const angle=1.48*Math.min(1,p/.79)**2,c=Math.cos(angle),s=Math.sin(angle);
  const scale=1-smoothStep(clamp((p-.42)/.4,0,1));
  const tilt=([x,y,z])=>{
    const along=x*dx+z*dz,shift=y*s+along*(c-1);
    return [h.x+x+dx*shift,Math.max(0,y*c-along*s)*scale,h.z+z+dz*shift];
  };
  if(scale>0)drawHouse(h,tilt);
  if(p<.24)return;
  const colors=[0xb59d80,0x826b54,0xb65e40,0xd0b794,0x857e72];
  // Stable seeds keep the same fragments in place after the animation ends.
  for(let i=0;i<40;i++){
    const a=noise(i,h.seed),b=noise(i+43,h.seed),r=noise(i+89,h.seed);
    const start=.24+.32*r,q=clamp((p-start)/.44,0,1);
    if(!q)continue;
    const x=(a-.5)*7,z=(b-.5)*5.2,size=.34+.73*r;
    const drift=q*(1.3+3*r),height=size*(.28+.35*b);
    const y=height/2+(1-q)*(1+3*a+q*(3+5*b));
    buildingBox(h.x+x*(1+.33*q)+dx*drift,y,h.z+z*(1+.33*q)+dz*drift,
      size*(.8+a),height,size*(1.4-a*.65),colors[i%colors.length]);
  }
  if(p===1)return;
  for(let i=0;i<15;i++){
    const a=noise(i+23,h.seed),b=noise(i+56,h.seed);
    const start=.29+.32*a,q=(p-start)/(1-start);
    if(q<=0)continue;
    const x=h.x+(a-.5)*(7+5*q)+dx*4*q,z=h.z+(b-.5)*(6+4*q)+dz*4*q;
    const radius=.35+q*(1.6+b),points=[];
    for(let k=0;k<9;k++){
      const u=k*Math.PI*2/9,w=Math.cos(u)*radius;
      points.push([x+w*camera.cosine,radius*(.86+.82*Math.sin(u)),z-w*camera.sine]);
    }
    surface(points,`rgba(211,190,159,${.36*Math.sin(Math.PI*q)})`);
  }
}
// Keep a bounded number of bands around eye level, even when looking straight up.
function drawFacade(h){
  const H=stairs.height,top=towerLevels*H,base=6.30;
  const span=distanceFromPlayer(h)>30?5:14,eye=Math.floor(camera.y/H);
  const first=Math.max(2,eye-span),last=Math.min(towerLevels,Math.max(2,eye)+span);
  const glass=h.seed>.5?0x5085a1:0x476b89;
  const panel=(lo,hi)=>{
    if(hi>lo)buildingBox(h.x,(lo+hi)/2,h.z,7,hi-lo,5.2,glass);
  };
  panel(base,first*H);
  for(let i=first;i<last;i++){
    const y=i*H;
    buildingBox(h.x,y+.22,h.z,7.12,.44,5.32,i%5?0xb6d4dd:0xffcd82);
    panel(y+.44,y+H);
  }
  panel(last*H,top);
}
function drawSettlement(){
  for(const h of homes){
    if(h.island===sunkenId()||highRoom&&h!==highRoom)continue;
    const v=cameraPoint([h.x,Math.max(1.5,camera.y),h.z]),margin=h.collapse?12:7;
    if(distanceFromPlayer(h)>=(lightTerrain?58:90)||v[2]<-margin||Math.abs(v[0])>Math.max(0,v[2])*1.2+margin)continue;
    if(h.collapse){drawCollapse(h);continue;}
    const eye=camera.y;
    try{
      if(h!==room){camera.y-=cycloneLift(h.x,h.z);drawFacade(h);}
      drawHouse(h);
    }finally{camera.y=eye;}
  }
}

// Buildings are axis-aligned. Project only the faces turned toward the camera.
function buildingBox(x,y,z,w,h,d,color){
  const x0=x-w/2,x1=x+w/2,y0=y-h/2,y1=y+h/2,z0=z-d/2,z1=z+d/2;
  const front=camera.z<z0,back=camera.z>z1,west=camera.x<x0,east=camera.x>x1;
  if(front)surface([[x0,y0,z0],[x1,y0,z0],[x1,y1,z0],[x0,y1,z0]],paint(color,.81));
  if(back)surface([[x1,y0,z1],[x0,y0,z1],[x0,y1,z1],[x1,y1,z1]],paint(color,.98));
  if(west)surface([[x0,y0,z1],[x0,y0,z0],[x0,y1,z0],[x0,y1,z1]],paint(color,.72));
  if(east)surface([[x1,y0,z0],[x1,y0,z1],[x1,y1,z1],[x1,y1,z0]],paint(color,1.04));
  if(camera.y>y1)surface([[x0,y1,z0],[x1,y1,z0],[x1,y1,z1],[x0,y1,z1]],paint(color,1.18));
  if(camera.y<y0)surface([[x0,y0,z1],[x1,y0,z1],[x1,y0,z0],[x0,y0,z0]],paint(color,.59));
}
function drawDistantHouse(h){
  const {x,z}=h,front=Math.sign(camera.z-z),side=Math.sign(camera.x-x);
  upperWalls((u,y,v,...args)=>buildingBox(x+u,y,z+v,...args),null);
  buildingBox(x,1.6,z,7,3.2,5.2,h.seed>.5?0xe5cfac:0xc7d1bc);
  buildingBox(x,3.18,z,7.15,.20,5.33,0x796449);
  if(Math.abs(camera.z-z)>2.6){
    for(const k of [-1,0,1]){
      buildingBox(x+2.17*k,1.5,z+front*2.75,1.3,1.33,.08,0x445865);
    }
  }
  if(Math.abs(camera.x-x)>3.5)for(const k of [-1,1])buildingBox(x+3.61*side,1.5,z+k, .08,1.35,1,0x425260);
  buildingBox(x,6.23,z,7.22,.14,5.42,0x405974);
}
