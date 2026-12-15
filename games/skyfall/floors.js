'use strict';
const stairs={left:1.68, start:-1.43, end:1.43, height:3.2, count:14};
const towerLevels=600;
let highRoom=null,highFloor=0;
function resetTower(){highRoom=null;highFloor=0;}
function towerFloor(){
  if(!room)return 0;
  if(room===highRoom)return highFloor;
  return player.elevation>=stairs.height?2:1;
}
function towerTravel(n){
  if(!room||player.airborne||room.collapse||room.island===sunkenId()||!Number.isInteger(n)||n<1||n>towerLevels)return false;
  highRoom=n>2?room:null;highFloor=n>2?n:0;
  // Clear landing between the front door and the supply crates.
  Object.assign(player,{x:room.x,z:room.z-1.65,elevation:n===1?0:stairs.height,jump:0,vy:0,stepDir:0});
  camera.lastTime=undefined;
  return true;
}
function updateTower(){
  if(highRoom&&room!==highRoom)resetTower();
  if(room&&(room.collapse||room.island===sunkenId())){
    resetTower();room=null;player.elevation=0;
  }
}
function towerLootId(h,upper){return upper?h.id+':'+(h===highRoom?highFloor:2):h.id;}
function towerWeapon(h,upper){
  if(!upper)return h.downstairs;
  return h===highRoom?(h.upstairs+highFloor-2)%weapons.length:h.upstairs;
}
function onSteps(){return player.elevation>0 && player.elevation<stairs.height;}
function floorName(){return !room?(player.water>.1?'游泳':regions[regionId(player.x,player.z)-1].name):onSteps()?'楼梯':towerFloor()>2?highFloor+' 楼':player.elevation?'二楼':'一楼';}
function floorHint(){
  if(onSteps())return player.stepDir<0?'下楼 · 沿扶手走到一楼':'上楼 · 到平台后向左转';
  if(!player.elevation)return '一楼 · 从前门进屋，右转走到楼梯口';
  return towerFloor()>2?floorName()+' · 乘电梯回一楼':'二楼 · 可乘电梯或沿楼梯下楼';
}
const tread=(stairs.end-stairs.start)/stairs.count, rise=stairs.height/stairs.count;
const smoothStep=t=>t*t*(3-2*t);
function stairHeight(z){
  const q=clamp((z-stairs.start)/tread,0,stairs.count),step=Math.floor(q),t=q-step;
  // Transfer weight between the two planted ankle heights without jolting the camera.
  return rise*(step+.45*t+.55*smoothStep(t));
}
function stairPose(){
  if(highRoom||!room||player.jump>0||player.x-room.x<stairs.left)return null;
  const q=(player.z-room.z-stairs.start)/tread;
  if(q< -1||q>stairs.count+1)return null;
  const n=Math.floor(q),t=q-n,planted=n%2===0?-1:1;
  const ramp=clamp(Math.min(q+1,stairs.count+1-q),0,1);
  const feet={},sin=Math.sin(player.yaw),cos=Math.cos(player.yaw);
  const contact=i=>rise*clamp(i+1,0,stairs.count);
  const moving=1-player.settle;
  for(const s of [-1,1]){
    const fixed=s===planted;
    const travel=fixed?0:smoothStep(clamp((t-.27)/.62,0,1));
    const lift=fixed?0:Math.sin(Math.PI*t)*moving;
    const index=fixed?n:n-1+2*travel;
    // Place the ball of the foot over the tread. The heel can overhang the nosing.
    const heelOffset=cos>0?.102*cos:.012*cos;
    const dz=(index+.5-q)*tread-heelOffset;
    // The swing foot clears the riser before its toe travels over the edge.
    const climb=smoothStep(clamp(t/.51,0,1));
    let h=fixed?contact(n):contact(n-1)+(contact(n+1)-contact(n-1))*climb+.106*Math.sin(Math.PI*t);
    const restZ=(n+.5-q)*tread-heelOffset;
    const along=dz*moving+restZ*player.settle;
    h=h*moving+contact(n)*player.settle;
    if(!fixed){
      const toe=along+Math.max(.2*cos,-.082*cos);
      const ahead=Math.ceil(q+toe/tread-1e-7)-1;
      h=Math.max(h,contact(ahead));
    }
    // Convert the world-space foothold into the player's rotating local frame.
    const across=s*.116*(cos<0?-1:1);
    feet[s]={x:across*cos-along*sin,y:.093+h-player.elevation,z:across*sin+along*cos,lift};
  }
  const phase=q*Math.PI+Math.PI/2;
  const swing=Math.sin(phase)*.42*moving*ramp;
  const bob=(-.042-.018*Math.cos(t*Math.PI*2)*moving+.042*player.settle)*ramp;
  return {feet,bob,swing,phase,lean:.055+(.155*cos*(player.stepDir<0?.36:1))*ramp};
}
function updateFloor(){
  if(player.airborne)return;
  if(highRoom&&room===highRoom){player.elevation=stairs.height;return;}
  const h=houseAt(player.x,player.z);
  if(!h){player.elevation=0;return;}
  const x=player.x-h.x,z=player.z-h.z;
  if(x>=stairs.left)player.elevation=stairHeight(z);
}
function drawCeiling(h,t){
  const ceiling=(x,z,w,d,y,tone)=>{
    const points=[[x,y,z],[x+w,y,z],[x+w,y,z+d],[x,y,z+d]].map(t);
    surface(points,tone);surface(points.slice().reverse(),tone);
  };
  if(player.elevation<stairs.height&&camera.y<3.08){
    for(let i=0;i<7;i++)ceiling(-3.5,-2.6+5.2*i/7,5.18,5.2/7+.005,3.10,i%2?'#c6c6b7':'#c8c7b9');
    ceiling(1.68,1.43,1.82,1.17,3.1,'#c8c7b9');
  }
  if(player.elevation>0&&camera.y<6.08){
    for(let i=0;i<7;i++)ceiling(-3.5,-2.6+5.2*i/7,7,5.2/7+.005,6.18,i%2?'#d7d3c2':'#d9d5c6');
  }
}
function drawSteps(h,board,t){
  const {height:H,start,end,count,left}=stairs, dz=(end-start)/count,dy=H/count;
  if(h===highRoom){
    surface([[-3.5,H,-2.6],[3.5,H,-2.6],[3.5,H,2.6],[-3.5,H,2.6]].map(t),'#456272',true);
    return;
  }
  for(let i=0;i<count;i++){
    const z=start+dz*(i+.5), y=dy*(i+1);
    board(2.55,y-.036,z-.012,1.78,.072,dz+.032,i%2?0xa06a42:0xa97147);
    board(2.55,y-.15,z-dz*.5,1.76,.18,.038,0x68422e);
    board(2.55,y-.03,z-dz*.5-.019,1.78,.05,.035,0xcd9663);
    board(2.55,y-.08,z-dz*.5-.014,1.77,.022,.021,0x433024);
    board(2.55,y+.001,z-dz*.24,1.69,.004,.025,0x584539);
    if(i%2===0){
      board(left,y+.39,z,.042,.82,.042,0x26333b);
      board(left,y+.03,z,.105,.055,.11,0x414644);
    }
  }
  limb(t,[left,.88,start],[left,H+.86,end],.085,0x875537);
  limb(t,[left,.51,start],[left,H+.49,end],.027,0x354147);
  limb(t,[3.26,.91,start],[3.26,H+.89,end],.066,0x7e5339);
  for(let n=1;n<count;n+=4)board(3.36,n*dy+.86,start+n*dz,.21,.038,.045,0x354249);
  board(left,H+.41,end,.071,.85,.071,0x374e51);
  if(player.elevation>0||room?.id!==h.id){
    const strip=(x,z,w,d,color)=>surface([[x,H,z],[x+w,H,z],[x+w,H,z+d],[x,H,z+d]].map(t),color,true);
    strip(-3.5,-2.6,5.18,5.2,'#ba976e');
    strip(left,end,3.5-left,2.6-end,'#bf9e74');
    for(let n=1;n<=16;n++)strip(-3.5,-2.6+n*.3,5.18,.012,'#846b4c');
    strip(-2.6,-1.45,3.25,2.95,'#274953');strip(-2.45,-1.3,2.95,2.65,'#4c777a');
  }
}
// Shared by close and distant models. Clear opening x [-3,1.32], y [3.90,5.98].
function upperWalls(board,inside){
  const H=stairs.height;
  for(const s of [-1,1]){
    // Cut away a wall when the follow camera backs through it.
    if(!inside||s*(camera.z-inside.z)<2.48){
      const z=s*2.6;
      board(0,H+.32,z,7,.64,.15,0xe1c9a3);
      board(-.84,3.86,z,4.42,.08,.27,0xffeaca);
      board(0,6.09,z,7,.22,.15,0xf2e1bd);
      board(-3.25,4.91,z,.5,2.14,.16,0xe1c9a3);
      board(2.41,4.91,z,2.18,2.14,.16,0xe1c9a3);
      board(0,H,z,7.25,.18,.35,0x594c3a);
    }
    if(!inside||s*(camera.x-inside.x)<3.38){
      board(s*3.5,H+1.5,0,.16,3,5.27,0xdac5a7);
      board(s*3.5,H,0,.29,.19,5.37,0x705140);
    }
  }
}
// Project the real coastlines from the selected altitude through each window.
function drawTowerView(h){
  const lift=(highFloor-2)*stairs.height;
  for(const s of [-1,1]){
    const z=h.z+s*2.6;
    const corners=[[-3,3.9],[1.32,3.9],[1.32,5.98],[-3,5.98]].map(([x,y])=>cameraPoint([h.x+x,y,z]));
    const pixels=[];
    for(let i=0;i<4;i++){
      const a=corners[i],b=corners[(i+1)%4];
      if(a[2]>=near)pixels.push(screen(a));
      if((a[2]>=near)!==(b[2]>=near)){
        const t=(near-a[2])/(b[2]-a[2]);
        pixels.push(screen([a[0]+t*(b[0]-a[0]),a[1]+t*(b[1]-a[1]),near]));
      }
    }
    if(pixels.length<3)continue;
    faces.push({depth:cameraPoint([h.x-.84,4.94,z])[2]+.02,render(){
      ctx.save();ctx.beginPath();ctx.moveTo(...pixels[0]);
      for(const p of pixels.slice(1))ctx.lineTo(...p);
      ctx.closePath();ctx.clip();
      sky();
      const y=camera.y;
      try{
        camera.y=y+lift;
        drawCoasts();
      }finally{camera.y=y;ctx.restore();}
    }});
  }
}
function drawUpperFloor(h,t,board,inside){
  const H=stairs.height;
  upperWalls(board,inside?h:null);
  if(!inside)board(0,6.23,0,7.22,.14,5.42,0x405974);
  if(h===highRoom)drawTowerView(h);
  if(inside&&player.elevation>0){
    if(!searched.has(towerLootId(h,true))){
      drawDrop({x:h.x-2.22,z:h.z+.52,altitude:H,indoor:true});
      displayLoot(h,true,t,board);
      drawCanister(t,-2.84,H+1.2,.36,.13);
    }
    if(camera.cosine>-.15&&camera.z<h.z+2.48)queuePhoto(t,2.4,H+1.64,2.5,1.72,1.21);
  }
  if(!inside&&camera.z<h.z)queuePhoto(t,2.4,H+1.6,-2.7,1.72,1.21);
}
let housePhoto=null;
const photoInput=document.getElementById('photo-input');
photoInput.addEventListener('change',async()=>{
  const file=photoInput.files[0];if(!file)return;
  const url=URL.createObjectURL(file),image=new Image();
  try{
    image.src=url;await image.decode();
    const layer=document.createElement('canvas');layer.width=840;layer.height=592;
    const c=layer.getContext('2d');c.fillStyle='#433021';c.fillRect(0,0,840,592);
    c.fillStyle='#f2e4c2';c.fillRect(14,14,812,564);
    const ratio=Math.min(782/image.width,534/image.height),w=image.width*ratio,h=image.height*ratio;
    c.drawImage(image,(840-w)/2,(592-h)/2,w,h);
    housePhoto=layer;document.getElementById('photo-label').textContent='更换图片';
    document.getElementById('photo-note').textContent='图片已挂到二楼';draw();
  } catch {document.getElementById('photo-note').textContent='图片无法打开，请选择 JPG 或 PNG';}
  finally{URL.revokeObjectURL(url);photoInput.value='';}
});
function queuePhoto(t,x,y,z,w,h){
  if(!housePhoto)return;
  const corners=[[-1,1],[1,1],[1,-1],[-1,-1]].map(([a,b])=>cameraPoint(t([x+a*w/2,y+b*h/2,z])));
  if(corners.some(p=>p[2]<near))return;
  faces.push({depth:corners.reduce((n,p)=>n+p[2],0)/4-.09,photo:corners.map(screen)});
}
function paintPhoto({photo:[a,b,c,d]}){
  const {width:w,height:h}=housePhoto;
  for(const [p,q,r,x,y,sign] of [[a,b,d,0,0,1],[c,d,b,-w,-h,-1]]){
    ctx.save();ctx.beginPath();ctx.moveTo(...p);ctx.lineTo(...q);ctx.lineTo(...r);ctx.closePath();ctx.clip();
    ctx.transform(sign*(q[0]-p[0])/w,sign*(q[1]-p[1])/w,sign*(r[0]-p[0])/h,sign*(r[1]-p[1])/h,p[0],p[1]);
    ctx.drawImage(housePhoto,x,y);ctx.restore();
  }
}
