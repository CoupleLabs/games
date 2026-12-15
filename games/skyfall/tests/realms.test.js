'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const vm=require('node:vm');
const fs=require('node:fs');
const path=require('node:path');

// Load the actual classic scripts in page order. Rendering is tested separately in Chromium.
function game(search=''){
  const read=file=>fs.readFileSync(path.join(__dirname,'..',file),'utf8');
  const noop=()=>{};
  const ctx=new Proxy({measureText:()=>({width:84}),createLinearGradient:()=>({addColorStop:noop}),createRadialGradient:()=>({addColorStop:noop})},{get:(obj,k)=>obj[k]??noop});
  const node=()=>({width:1120,height:630,dataset:{},style:{},getContext:()=>ctx,add:noop,querySelectorAll:()=>[],addEventListener:noop,focus:noop});
  const elements=new Map();
  const document={createElement:node,querySelector:node,querySelectorAll:()=>[],addEventListener:noop,getElementById(id){if(!elements.has(id))elements.set(id,node());return elements.get(id);}};
  document.getElementById('immortal').checked=true;
  const env=vm.createContext({document,Option:class{},Path2D:class{},window:{},addEventListener:noop,location:{search},URLSearchParams,performance:{now:()=>0},requestAnimationFrame:noop,assert});
  for(const [,file] of read('index.html').matchAll(/<script defer src="([\w.-]+\.js)"/g))vm.runInContext(read(file),env,{filename:file});
  return script=>vm.runInContext('active=true;'+script,env);
}
for(const quick of [false,true])test(`flight gate and manual jump, quick=${quick}`,()=>{
  const run=game(quick?'?mode=quick':'');
  run(`startFlight();updateFlight(599.99);changeEquipment('KeyL');assert.equal(flightPhase(),'cabin');
    updateFlight(.011);assert.equal(flightPhase(),'attack');updateFlight(60);assert.equal(flightPhase(),'door');
    changeEquipment('KeyO');assert.equal(flightPhase(),'door');changeEquipment('KeyL');updateFlight(8);
    assert.equal(flightPhase(),'fall');changeEquipment('KeyO');updateFlight(4);assert.equal(flightPhase(),'ground');
    assert.equal(roundSeconds,${quick?30:7200});assert.equal(elapsed,0);assert.equal(player.hp,Infinity);`);
});
test('ten real land masses, one boss per island, submerged island returns after travel',()=>{
  game()(`assert.equal(regions.length,10);assert.equal(bosses.length,10);
    for(const [i,z] of regions.entries()){
      assert.equal(islandNumber(z.x,z.z),i+1);assert.equal(bosses[i].hp,400);
      route=i+1;warpIsland();assert.equal(islandNumber(player.x,player.z),i+1);
      assert.ok(homes.some(h=>h.island===i+1));
    }
    const tree=nearbyTrees(player.x,player.z).find(t=>!t.beacon&&regionId(t.x,t.z)===10);
    assert.ok(tree);for(let n=0;n<10;n++)hitTerrain(tree,{});assert.ok(treeFall(tree));
    sinkShore(bosses[9]);assert.equal(islandNumber(player.x,player.z),0);
    assert.ok(homes.filter(h=>h.island===10).every(h=>h.collapse));
    route=2;warpIsland();assert.equal(islandNumber(regions[9].x,regions[9].z),10);
    assert.ok(homes.filter(h=>h.island===10).every(h=>!h.collapse));assert.ok(!treeFall(tree));`);
});
test('crate burst, loot pickup and sea safety',()=>{
  game()(`const b=bosses[0],d=drops[0];b.x=d.x;b.z=d.z;titanTerrain(b);assert.ok(d.broken);
    changeEquipment('KeyE');assert.equal(weaponIndex,d.weaponId);assert.ok(available.has(d.weaponId));assert.ok(!drops.includes(d));
    player.z=42;player.water=1;b.form=1;b.attackIn=0;dangerZones.push({owner:b,left:1});
    moveTitan(b,.05);updateIncoming(.05);assert.equal(dangerZones.length,0);assert.equal(b.windup,0);`);
});
test('elevator inventory is keyed per floor',()=>{
  game()(`room=homes[0];player.x=room.x;player.z=room.z;
    const unique=new Set();for(let i=1;i<=600;i++){
      towerTravel(i);assert.equal(towerFloor(),i);const loot=nearbySupply();assert.ok(loot&&weapons[loot.weaponId]);unique.add(loot.id);
    }
    assert.equal(unique.size,600);pickUpSupply();assert.equal(nearbySupply(),null);towerTravel(2);assert.ok(nearbySupply());
    towerTravel(600);assert.equal(nearbySupply(),null);`);
});
test('equipping wakes nearby sleepers, quiet actions and distant islands remain quiet',()=>{
  game()(`{changeEquipment('KeyN');const near=targets[0],far=bosses[9];
    assert.ok(near.sleeping&&bosses[0].sleeping&&far.sleeping);
    changeEquipment('KeyJ');assert.ok(near.sleeping);
    changeEquipment('KeyE');assert.ok(!near.sleeping&&!bosses[0].sleeping&&far.sleeping);
    changeEquipment('KeyN');changeEquipment('KeyN');changeEquipment('KeyB');assert.ok(near.sleeping);
    changeEquipment('KeyJ');assert.ok(!near.sleeping&&far.sleeping);
    changeEquipment('KeyN');changeEquipment('KeyN');changeEquipment('KeyJ');assert.ok(!near.sleeping&&far.sleeping);}`);
});
test('night, local noise and subsequent guard relocation',()=>{
  game()(`if(!isNight())cycleClimate('KeyN');worldSleep(0);assert.ok(bosses[0].sleeping);
    wakeByNoise();assert.ok(!bosses[0].sleeping);assert.ok(bosses[9].sleeping);
    const guard=targets.find(t=>t.windowHouse),slot=guard.slot;
    damageTarget(guard,1);refillSquads();assert.ok(!targets.some(t=>t.slot===slot));
    elapsed+=5.1;refillSquads();const next=targets.find(t=>t.slot===slot);assert.ok(next);
    assert.ok(Math.hypot(next.x-guard.x,next.z-guard.z)>1);`);
});
test('the same guard can engage visitors at six positions along the stairs',()=>{
  game()(`const h=room=homes[0],t=targets.find(u=>u.windowHouse===h);
    for(const z of [-1.65,-1,-.2,.55,1.32,1.82]){
      Object.assign(player,{x:h.x+2.38,z:h.z+z,elevation:stairHeight(z)});
      hostileShots.length=0;t.attackIn=0;updateGrunt(t,.05);assert.equal(hostileShots.length,1);
    }
    t.attempts=16-t.slot.n*3;t.attackIn=0;hostileShots.length=0;updateGrunt(t,.05);
    assert.equal(hostileShots.length,0);assert.ok(t.misfire>0);updateGrunt(t,.8);assert.ok(!targets.includes(t));`);
});
test('the vortex lifts actors and gear before settling damage',()=>{
  game()(`const b=bosses[0],t=targets[0],d=drops[0];
    for(const obj of [b,t,d]){obj.x=0;obj.z=6;}
    cycleClimate('KeyX');cycleClimate('KeyX');updateClimate(3);worldSleep(.01);updateGrunt(t,.01);
    assert.ok(b.lift>5&&d.lift>5&&t.y>5&&targets.includes(t));
    assert.ok(b.hp<400);assert.equal(player.hp,Infinity);
    updateClimate(1);assert.ok(!targets.includes(t));`);
});
test('disasters can damage mortal players and the DJ booth returns after changing islands',()=>{
  game()(`immortalChoice.checked=false;reset();player.shield=0;cycleClimate('KeyX');updateClimate(3);
    assert.ok(player.hp<300);route=2;warpIsland();deckOn=true;
    const b=bosses[1];b.x=deck.x;b.z=deck.z;titanTerrain(b);assert.ok(deck.broken&&!deckOn);
    route=1;warpIsland();assert.ok(!deck.broken);`);
});
