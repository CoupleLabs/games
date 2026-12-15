'use strict';
// World coordinates match the centres used by the coastline renderer.
const regions=[
  {name:'日光岛',x:0,z:5,tone:'#ffbd64',title:'赤岩守卫',height:17},
  {name:'潮音岛',x:0,z:78,tone:'#70ceff',title:'深海泰坦',height:17},
  {name:'翡翠岛',x:76,z:5,tone:'#81ef9e',title:'苔岩兽',height:17},
  {name:'紫晶岛',x:76,z:78,tone:'#d6a5ff',title:'紫晶兽',height:17},
  {name:'枫火岛',x:152,z:5,tone:'#ff9563',title:'炎枫巨兽',height:17},
  {name:'碧泉岛',x:152,z:78,tone:'#69f3e4',title:'泉灵守卫',height:17},
  {name:'樱霞岛',x:228,z:5,tone:'#ffa9ce',title:'霞云兽',height:17},
  {name:'金穗岛',x:228,z:78,tone:'#ffdf68',title:'金甲巨兽',height:17},
  {name:'霜羽岛',x:304,z:5,tone:'#b1dbff',title:'冰羽巨灵',height:17},
  {name:'青柠岛',x:304,z:78,tone:'#c5f779',title:'青藤守卫',height:17}
];
function regionId(x,z){return coastIndex(x,z)+1;}
function restoreTerrain(id){
  for(const [key,state] of timber)if(state.island===id)timber.delete(key);
  for(const h of homes)if(h.island===id){h.collapse=null;h.hits=0;}
  for(let i=falling.length-1;i>=0;i--){
    const f=falling[i];
    if(regionId(f.x,f.z)===id)falling.splice(i,1);
  }
}
const timber=new Map(),falling=[];
let route=2;
function resetTerrain(){
  timber.clear();falling.length=0;route=2;
  for(const h of homes){h.collapse=null;h.hits=0;h.island=regionId(h.x,h.z);}
}
const timberKey=t=>t.x+','+t.z;
function treeFall(t){return timber.size?timber.get(timberKey(t))?.fall:null;}
function hitTerrain(object,shot){
  if(!object||shot.terrain||object.collapse||object.lighthouse)return;
  const house=object.downstairs!==undefined;
  if(house&&room===object)return;
  const key=house?null:timberKey(object);
  if(!house&&!timber.has(key))timber.set(key,{island:regionId(object.x,object.z),hits:0,fall:null});
  const state=house?object:timber.get(key);
  if(state.fall)return;
  shot.terrain=true;hitMarker=.12;state.hits++;
  const threshold=house?20:10;
  if(state.hits<threshold){showNotice((house?'房屋':'树干')+' · '+state.hits+' / '+threshold);return;}
  const boss=bosses[regionId(object.x,object.z)-1];
  if(house)collapseHouse(object,boss,false);
  else state.fall=startFall(object,boss,6);
}
function startFall(source,boss,damage){
  const x=boss.x-source.x,z=boss.z-source.z,d=Math.hypot(x,z)||1;
  const f={x:source.x,z:source.z,progress:0,dx:x/d,dz:z/d,length:damage===6?9:6,boss,damage,life:boss.generation};
  falling.push(f);sound(165,52,.54,'triangle',.1);return f;
}
function collapseHouse(h,b,stomp){
  if(h.collapse||h===room)return;
  h.collapse=startFall(h,b,stomp?0:600);
  if(stomp){h.collapse.dx=-h.collapse.dx;h.collapse.dz=-h.collapse.dz;}
  for(let i=targets.length-1;i>=0;i--)if(targets[i].windowHouse===h)targets.splice(i,1);
  if(distanceFromPlayer(h)<31)showNotice(stomp?'怪兽踩碎了一栋楼':'房屋正在倒塌');
}
function updateFalls(dt){
  for(let i=falling.length-1;i>=0;i--){
    const f=falling[i],b=f.boss;
    if(regionId(f.x,f.z)===sunkenId()){falling.splice(i,1);continue;}
    f.progress=Math.min(1,f.progress+dt/.86);
    if(f.progress<1)continue;
    falling.splice(i,1);
    if(!f.damage||!b.hp||b.generation!==f.life)continue;
    b.crush+=f.damage;b.hp=Math.max(0,b.hp-f.damage);b.flash=.18;
    bursts.push({x:b.x,y:1.7,z:b.z,life:.45,duration:.45,radius:2.4});
    showNotice((f.damage===6?'倒树':'倒楼')+'砸中'+b.name+'  −'+f.damage+' HP');
    if(!b.hp)defeatBoss(b);
  }
}
function drawFalls(){
  for(const f of falling){
    if(!f.damage||f.progress<.44||regionId(f.x,f.z)===sunkenId())continue;
    const b=f.boss,t=(f.progress-.44)/.56;
    const len=Math.min(f.length,Math.hypot(b.x-f.x,b.z-f.z));
    for(let i=0;i<6;i++){
      const u=Math.max(0,t-i*.039),x=(f.x+len*f.dx)*(1-u)+b.x*u,z=(f.z+len*f.dz)*(1-u)+b.z*u;
      const v=cameraPoint([x,1+3*Math.sin(u*Math.PI),z]);if(v[2]<near)continue;
      const [cx,cy]=screen(v),r=clamp(focal*(.17-i*.02)/v[2],1,15);
      faces.push({depth:v[2],render:()=>oval(ctx,cx,cy,r,r,f.damage===6?'#bfff79':'#ffd392')});
    }
  }
}
function nextRoute(){
  const here=islandNumber(player.x,player.z);
  do{route=route%regions.length+1;}while(route===here||route===sunkenId());
  showNotice('导航 · '+regions[route-1].name);
}
function drawRoute(){
  const goal=regions[route-1],dx=goal.x-player.x,dz=goal.z-player.z;
  const angle=Math.atan2(dx,dz)-player.yaw;
  const bearing=SkyfallCore.compassBearing?SkyfallCore.compassBearing(dx,dz):{dir:'',distance:Math.round(Math.hypot(dx,dz))};
  panel(19,height-58,256,40);
  ctx.save();ctx.translate(39,height-38);ctx.rotate(angle);polygon([[0,-13],[9,10],[0,5],[-9,10]],goal.tone);ctx.restore();
  textAt('M　'+goal.name+' · '+(bearing.dir?bearing.dir+' ':'')+bearing.distance+' m',58,height-32,goal.tone,15);
}
function landFlight(x,z){
  Object.assign(player,{x,z,shield:3,yaw:0,pitch:.085});
  // Keep the first supply box within a single pickup even after a lateral glide.
  Object.assign(drops[0],{x:x-1.5,z:z+4});
  releaseInputs();rig();showNotice('着陆 · 按 E 领取空投');
  document.getElementById('deploy').hidden=true;
}
