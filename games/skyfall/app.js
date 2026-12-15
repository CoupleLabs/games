'use strict';

const canvas = document.querySelector('canvas');
const ctx = canvas.getContext('2d');
const ui = Object.fromEntries(['overlay', 'start', 'heading', 'result', 'time', 'score', 'distance', 'weapon', 'ammo', 'loot', 'status', 'grenade-status'].map(id => [id, document.getElementById(id)]));
const otherMode = document.getElementById('other-mode');
const kidsModeLink = document.getElementById('kids-mode');
const questTitleEl = document.getElementById('quest-title');
const questPromptEl = document.getElementById('quest-prompt');
const scienceTipEl = document.getElementById('science-tip');
const soundToggleBtn = document.getElementById('sound-toggle');
const {width, height} = canvas;
let focal = 510;
const near = .2;
const cameraOffset = 1.02;
const rawMode = new URLSearchParams(location.search).get('mode');
const roundMode = rawMode === 'quick' ? 'quick' : rawMode === 'kids' ? 'kids' : 'hour';
const hourMode = roundMode !== 'quick';
const rules = SkyfallCore.roundConfig ? SkyfallCore.roundConfig(roundMode) : SkyfallCore.roundRules(hourMode);
const roundSeconds = rules.seconds;
const tileSize = 4;
const pickupRadius = 6;
const inputs = new Set();
const touchInputs = new Map();
const movementKeys = new Set(['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space']);
const actions = new Set(['KeyK','KeyL','KeyG','KeyF','KeyZ','KeyV','KeyN','KeyX','KeyO','KeyM','KeyT', 'KeyH', 'KeyJ', 'KeyE', 'KeyB', 'KeyQ', 'KeyI', 'KeyC', 'ShiftLeft', 'ShiftRight', 'KeyP']);
const player = {x:0, z:0, yaw:0, pitch:.085, stride:0, distance:0};
const camera = {};
let faces = [];
let active = false;
let started = 0;
let previous = 0;
let score = 0;
let kills = 0;
let weaponIndex = 0;
let held = 'empty';
let hasEnhancedGrenade = false;

let hasGoldRounds = false;
let balls = 0;
let drops = [];

let nextDrop = 0;
let dropCount = 0;
let elapsed = 0;
let hitMarker = 0;
let notice = '';
let noticeLeft = 0;
let cooldown = 0;
let firePending = false;
let mouseFire = false;
let flash = 0;
let targets = [];
let grenades = [];
let bullets = [];
let bursts = [];
let spawnIn = 0;
let audio;
let soundMuted = false;
let guardianAutoPaused = false;
let threwBallThisRound = false;
let completedQuestIds = new Set();
let bestRoundScore = 0;

const QUEST_SAVE_KEY = 'mini-games:skyfall:quests:v1';
const SOUND_MUTE_KEY = 'mini-games:sound-muted:v1';

try {
  if (typeof localStorage !== 'undefined') {
    soundMuted = localStorage.getItem(SOUND_MUTE_KEY) === '1';
    const saved = JSON.parse(localStorage.getItem(QUEST_SAVE_KEY) || '{}');
    if (saved && Array.isArray(saved.quests)) {
      completedQuestIds = new Set(saved.quests);
    }
    if (saved && Number.isFinite(Number(saved.best))) {
      bestRoundScore = Math.max(0, Math.floor(Number(saved.best)));
    }
  }
} catch {}

function saveSkyfallProgress(creditSolve) {
  bestRoundScore = Math.max(bestRoundScore, Math.floor(score));
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(QUEST_SAVE_KEY, JSON.stringify({
        version: 1,
        quests: [...completedQuestIds],
        best: bestRoundScore,
      }));
    }
  } catch {}
  const total = (SkyfallCore.EXPLORER_QUESTS || []).length || 10;
  const completed = Math.min(total, completedQuestIds.size);
  const stars = Math.min(3, Math.floor(completed / 3) + (completed >= 10 ? 1 : 0));
  if (typeof KidsShell !== 'undefined' && KidsShell && typeof KidsShell.reportProgress === 'function') {
    KidsShell.reportProgress('skyfall', {completed, total, stars, best:bestRoundScore}, Boolean(creditSolve));
  }
}

function syncSoundButton() {
  if (!soundToggleBtn) return;
  setText(soundToggleBtn, soundMuted ? '🔇 静音' : '🔊 音效');
}
syncSoundButton();
if (soundToggleBtn) {
  soundToggleBtn.addEventListener('click', () => {
    soundMuted = !soundMuted;
    try {
      if (typeof localStorage !== 'undefined') {
        localStorage.setItem(SOUND_MUTE_KEY, soundMuted ? '1' : '0');
      }
    } catch {}
    if (soundMuted && audio && audio.state === 'running' && typeof audio.suspend === 'function') {
      audio.suspend().catch(() => {});
    } else if (!soundMuted && audio && audio.state === 'suspended' && pausedAt === null && typeof audio.resume === 'function') {
      audio.resume().catch(() => {});
    }
    syncSoundButton();
  });
}
let lastPointer = null;
const aim={x:width/2,y:height/2,client:null};
function centreAim(){
  aim.x=width/2;aim.y=height/2;aim.client=null;
  canvas.style.cursor='crosshair';
}
function pointAim(event){
  const rect=canvas.getBoundingClientRect();
  if(!rect.width||!rect.height)return;
  aim.x=clamp((event.clientX-rect.left)*width/rect.width,0,width);
  aim.y=clamp((event.clientY-rect.top)*height/rect.height,0,height);
  aim.client={clientX:event.clientX,clientY:event.clientY};
  canvas.style.cursor='none';
}
function aimVector(reach){
  // Invert screen() and cameraPoint(), including the current pitch and yaw.
  const right=(aim.x-width*.5)/focal,up=(height*.5-aim.y)/focal;
  const forward=camera.pitchCos+up*camera.pitchSin;
  const scale=reach/Math.hypot(1,right,up);
  return [(camera.sine*forward+camera.cosine*right)*scale,
    (up*camera.pitchCos-camera.pitchSin)*scale,
    (camera.cosine*forward-camera.sine*right)*scale];
}

const clamp = (value, low, high) => Math.max(low, Math.min(high, value));
const length = (x, y, z) => Math.hypot(x, y, z);
const down = key => inputs.has(key) || [...touchInputs.values()].includes(key);
const weapon = () => weapons[weaponIndex];
const distanceFromPlayer = object => Math.hypot(object.x - player.x, object.z - player.z);

function noise(x, z) {
  const value = Math.sin(x * 127.1 + z * 311.7) * 43758.5453;
  return value - Math.floor(value);
}

function rig() {
  const sine = Math.sin(player.yaw);
  const cosine = Math.cos(player.yaw);
  followCamera(sine,cosine);
}

function cameraPoint([x, y, z]) {
  const dx = x - camera.x;
  const dy = y - camera.y;
  const dz = z - camera.z;
  const forward = dx * camera.sine + dz * camera.cosine;
  return [dx * camera.cosine - dz * camera.sine, dy * camera.pitchCos + forward * camera.pitchSin,
    forward * camera.pitchCos - dy * camera.pitchSin];
}

function screen([x, y, z]) {
  return [width / 2 + x * focal / z, height / 2 - y * focal / z];
}

function project(point) {
  const view = cameraPoint(point);
  return view[2] > near ? screen(view) : null;
}

function polygon(points, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(...points[0]);
  for (let index = 1; index < points.length; index++) ctx.lineTo(...points[index]);
  ctx.closePath();
  ctx.fill();
}

function surface(points, color, ground = false) {
  const view = points.map(cameraPoint);
  const clipped = [];
  for (let index = 0; index < view.length; index++) {
    const a = view[index];
    const b = view[(index + 1) % view.length];
    if (a[2] >= near) clipped.push(a);
    if ((a[2] >= near) !== (b[2] >= near)) {
      const blend = (near - a[2]) / (b[2] - a[2]);
      clipped.push([a[0] + (b[0] - a[0]) * blend, a[1] + (b[1] - a[1]) * blend, near]);
    }
  }
  if (clipped.length < 3) return;
  const pixels = clipped.map(screen);
  if (pixels.every(p => p[0] < -2) || pixels.every(p => p[0] > width + 2) ||
      pixels.every(p => p[1] < -2) || pixels.every(p => p[1] > height + 2)) return;
  if (ground) {
    polygon(pixels, color);
    return;
  }
  let winding = 0;
  for (let index = 0; index < pixels.length; index++) {
    const [x, y] = pixels[index];
    const [nx, ny] = pixels[(index + 1) % pixels.length];
    winding += x * ny - y * nx;
  }
  if (winding < 0) faces.push({pixels, color, depth:clipped.reduce((sum, point) => sum + point[2], 0) / clipped.length});
}

function paint(hex, shade) {
  const r = (hex >> 16) & 255;
  const g = (hex >> 8) & 255;
  const b = hex & 255;
  return `rgb(${Math.round(r * shade)},${Math.round(g * shade)},${Math.round(b * shade)})`;
}

const boxFaces = [
  [[0,1,2,3], .81], [[5,4,7,6], .98], [[3,2,6,7], 1.18],
  [[0,4,5,1], .59], [[4,0,3,7], .72], [[1,5,6,2], 1.04]
];

function box(transform, x, y, z, w, h, d, color) {
  const points = [[-1,-1,-1],[1,-1,-1],[1,1,-1],[-1,1,-1],[-1,-1,1],[1,-1,1],[1,1,1],[-1,1,1]]
    .map(([sx, sy, sz]) => transform([x + sx * w / 2, y + sy * h / 2, z + sz * d / 2]));
  for (const [corners, shade] of boxFaces) surface(corners.map(index => points[index]), paint(color, shade));
}

function rings(transform, x, z, levels, color, sides = 8) {
  const bands = levels.map(([y, rx, rz]) => Array.from({length:sides}, (_, side) => {
    const angle = side / sides * Math.PI * 2;
    return transform([x + Math.cos(angle) * rx, y, z + Math.sin(angle) * rz]);
  }));
  for (let level = 1; level < bands.length; level++) {
    for (let side = 0; side < sides; side++) {
      const next = (side + 1) % sides;
      const shade = .92 + .18 * Math.cos((side + .5) / sides * Math.PI * 2 + .8) + level * .018;
      surface([bands[level - 1][side], bands[level - 1][next], bands[level][next], bands[level][side]], paint(color, shade));
    }
  }
  surface(bands.at(-1), paint(color, 1.13));
}

function transformAt(x, z, yaw) {
  const sine = Math.sin(yaw);
  const cosine = Math.cos(yaw);
  return ([side, y, forward]) => [x + side * cosine + forward * sine, y, z + forward * cosine - side * sine];
}

function limb(transform, from, to, thickness, color) {
  const [dx, dy, dz] = to.map((value, index) => value - from[index]);
  const span = length(dx, dy, dz);
  if (span < .001) return;
  const direction = [dx / span, dy / span, dz / span];
  const reference = Math.abs(direction[0]) < .9 ? [1,0,0] : [0,0,1];
  const projection = reference.reduce((sum, value, index) => sum + value * direction[index], 0);
  const right = reference.map((value, index) => (value - projection * direction[index]) / Math.sqrt(1 - projection * projection));
  const forward = [right[1] * direction[2] - right[2] * direction[1], right[2] * direction[0] - right[0] * direction[2], right[0] * direction[1] - right[1] * direction[0]];
  const segment = ([x,y,z]) => transform(from.map((value, index) => value + right[index] * x + direction[index] * y + forward[index] * z));
  rings(segment, 0, 0, [[-.025,thickness*.46,thickness*.43],[span*.25,thickness*.52,thickness*.46],
    [span+.026,thickness*.38,thickness*.40]], color, 7);
}

function drawBall(transform,x,y,z,radius,spin=0){drawGoldBall(transform,x,y,z,radius,spin);}

function drawDrop(drop) {
  const transform = transformAt(drop.x, drop.z, .17);
  if(drop.broken)return drawLooseGear(drop);
  const bottom = drop.altitude+(drop.lift||0);
  box(transform, 0, bottom+.46, 0, 1.66,.91,1.36,0x465a59);
  for (const band of [-.56,.56]) {
    box(transform, band,bottom+.46,0,.13,.93,1.39,0xd5b469);
  }
  box(transform, 0,bottom+.44,-.698,.35,.18,.05,0xe1ac56);
  for(const s of [-1,1]){
    box(transform,s*.61,bottom+.43,-.69,.10,.87,.065,0xd3963e);
    box(transform,s*.58,bottom+.56,-.746,.16,.14,.054,0x293943);
  }
  box(transform,0,bottom+.43,-.74,.14,.39,.021,0xf5e6ac);
  const lidZ = 0;
  const lidY = bottom + .97;
  box(transform, 0,lidY,lidZ,1.82,.14,1.49,0xaa6c3c);
  if (bottom <= 0 || drop.indoor) return;
  const canopy = bottom + 3.4;
  rings(transform, 0, 0, [[canopy,2.36,2.02],[canopy+.57,1.90,1.65],[canopy+.99,1.25,1.11],[canopy+1.21,.08,.06]], 0xf0b953, 11);
  for (const side of [-1,1]) {
    for (const end of [-1,1]) {
      const cable = [[side*.67,bottom+1,end*.54],[side*.72,bottom+1,end*.54],[side*1.58,canopy,end*1.37],[side*1.54,canopy,end*1.36]].map(transform);
      surface(cable, '#ecd3a5');
      surface(cable.slice().reverse(), '#ecd3a5');
    }
  }
}

function sound(frequency, end, seconds, shape, volume) {
  if (soundMuted || audio?.state !== 'running') return;
  const now = audio.currentTime;
  const oscillator = audio.createOscillator();
  const gain = audio.createGain();
  oscillator.type = shape;
  oscillator.frequency.setValueAtTime(frequency, now);
  oscillator.frequency.exponentialRampToValueAtTime(end, now + seconds);
  gain.gain.setValueAtTime(volume, now);
  gain.gain.exponentialRampToValueAtTime(.001, now + seconds);
  oscillator.connect(gain).connect(audio.destination);
  oscillator.start();
  oscillator.stop(now + seconds);
}

function setText(element, value) {
  const text = String(value);
  if (element.textContent !== text) element.textContent = text;
}

function formatTime(seconds) {
  const remaining = Math.ceil(seconds);
  if (!hourMode) return `${remaining} 秒`;
  return [Math.floor(remaining/3600),Math.floor(remaining/60)%60,remaining%60].map(n=>String(n).padStart(2,'0')).join(':');
}

function showNotice(text) {
  notice = text;
  noticeLeft = 2.3;
}

function updateSupply(dt) {
  if (elapsed >= nextDrop&&!submergedIsland) {
    spawnDrop(dropCount % 2 ? 2.5 : -2.5, 17);
    nextDrop = elapsed+rules.dropInterval;
  }
  for (const drop of drops) drop.altitude = Math.max(0, drop.altitude - dt*5.2);
}

function damageTarget(target, damage) {
  hitMarker = .17;
  target.hp = Math.max(0, target.hp - damage);
  if (target.hp) return;
  const index=targets.indexOf(target);
  if(index<0)return;
  targets.splice(index,1);
  relocateSlot(target);
  kills++;
  score += gruntPoints;
  showNotice('击退巡逻守卫  +'+gruntPoints);
  bursts.push({x:target.x, y:target.y, z:target.z, life:.29, duration:.29, radius:.9});
  sound(458, 745, .11, 'triangle', .08);
}

// Clip the entire flight segment against each hitbox, keeping the first impact.
function firstImpact(origin, dx, dy, dz, padding = 0) {
  let fraction = dy < 0 ? Math.min(1, (origin.y-padding)/-dy) : 1;
  const contact={};
  const cover = obstruction(origin.x,origin.y,origin.z,dx,dy,dz,padding,false,contact);
  fraction = Math.min(fraction,cover);
  let hit = null;
  for (const target of [...targets,...bosses]) {
    if(!target.hp||target.island===submergedIsland)continue;
    const halfWidth = (target.boss?4.05:.43)+padding;
    let enter = 0, exit = fraction;
    for (const [offset, delta, extent] of [[target.x-origin.x, dx, halfWidth],
      [target.y+(target.lift||0)-origin.y, dy, (target.boss?target.y:.9)+padding], [target.z-origin.z, dz, halfWidth]]) {
      if (Math.abs(delta) < 1e-9) {
        if (Math.abs(offset) > extent) exit = -1;
      } else {
        const a = (offset-extent)/delta, b = (offset+extent)/delta;
        enter = Math.max(enter, Math.min(a,b));
        exit = Math.min(exit, Math.max(a,b));
      }
      if (exit < enter) break;
    }
    if (enter <= exit) {
      hit = target;
      fraction = enter;
    }
  }
  return {hit,fraction,terrain:!hit&&cover===fraction?contact.object:null};
}

function launch(reach, speed, gravity = 0) {
  const [dx,dy,dz]=aimVector(reach);
  const {hit, fraction} = firstImpact(camera, dx, dy, dz);
  const [sx,sy,sz] = releasePoint();
  const py=player.elevation+player.jump+1.4;
  const start=clamp(obstruction(player.x,py,player.z,sx-player.x,sy-py,sz-player.z,.03)-.04,0,1);
  const atWindow=room&&player.elevation===stairs.height&&camera.boom<.1;
  const x=atWindow?camera.x:player.x+(sx-player.x)*start;
  const y=atWindow?camera.y:py+(sy-py)*start;
  const z=atWindow?camera.z:player.z+(sz-player.z)*start;
  const ax = camera.x + dx*fraction - x;
  const ay = camera.y + dy*fraction - y;
  const az = camera.z + dz*fraction - z;
  const time = Math.max(.01, Math.hypot(ax,ay,az)/speed);
  return {x,y,z, vx:ax/time, vy:ay/time + gravity*time*.5, vz:az/time, age:0,
    lifetime:gravity ? (hit ? time+.15 : time) : reach/speed};
}

function shoot() {
  wakeByNoise();
  const gun = weapon();
  cooldown = gun.interval;
  flash = .042;
  sound(weaponIndex === 0 ? 135 : 172, 43, .095, 'sawtooth', .058);
  const base = launch(gun.reach, gun.speed);
  player.shots++;
  const shot={hitBoss:false};
  const count = gun.count || 1;
  for (let i=0; i<count; i++) {
    const spread = count === 2 ? (i-.5)*.012 : (i-(count-1)/2)*.028;
    const lateral = spread*gun.speed;
    bullets.push({...base, vx:base.vx + camera.cosine*lateral, vz:base.vz-camera.sine*lateral,
      vy:base.vy+(count>2 ? Math.sin((i-3)*2.4)*1.4 : 0), gold:hasGoldRounds,
      gun, shot, damage:gun.damage*(hasGoldRounds?20:10)});
  }
}

function tossGrenade() {
  grenades.push({...launch(34,28,12),ball:false,enhanced:hasEnhancedGrenade});
  cooldown = .65;
  sound(300, 190, .1, 'triangle', .09);
}

function explode(item, hit) {
  const radius = item.slam?8:item.ball?4:item.enhanced?7:4.8;
  for(const b of bosses){
    if(!b.hp||b.island===submergedIsland)continue;
    const dx=b.x-item.x,dz=b.z-item.z;
    const dy=clamp(item.y,0,b.y*2)-item.y;
    const nearBody=Math.hypot(Math.max(0,Math.abs(dx)-4.05),Math.max(0,Math.abs(dz)-4.05),dy)<=radius;
    if(hit===b||(nearBody&&obstruction(item.x,item.y,item.z,dx,dy,dz)>1))strikeBoss(b,{},item.slam?10:item.bonus?1:item.ball?4:6);
  }
  if(item.slam){jumpSlam(item);return;}
  const damage = item.ball ? 14 : item.bonus ? 8 : item.enhanced ? 24 : 12;
  bursts.push({x:item.x, y:item.y, z:item.z, life:.54, duration:.54, radius});
  sound(80, 26, .32, 'triangle', .25);
  let rewarded = false;
  for (const target of [...targets]) {
    if (target !== hit && Math.hypot(target.x-item.x, target.y-item.y, target.z-item.z) > radius) continue;
    if(target!==hit&&obstruction(item.x,item.y,item.z,target.x-item.x,target.y-item.y,target.z-item.z)<1)continue;
    if (item.ball && !rewarded) {
      rewarded = true;
      showNotice('黄金球命中 · 弹出奖励手雷');
      // The bonus hops out on impact. Keep it independent of the next throw.
      grenades.push({x:item.x,y:item.y,z:item.z,age:0,bonus:true,ball:false,enhanced:true});
      hasEnhancedGrenade = true;
    }
    damageTarget(target, damage);
  }
}

function advanceProjectile(item, dt, thrown) {
  const step = Math.min(dt, item.lifetime - item.age);
  const padding = thrown ? (item.ball ? ballRadius : .1) : 0;
  const gravity=thrown?(item.gravity??12):0;
  const dx = item.vx*step, dz = item.vz*step;
  const dy = (item.vy - gravity*step*.5)*step;
  const {hit,fraction,terrain}=firstImpact(item,dx,dy,dz,padding);
  item.x += dx*fraction;
  item.y += dy*fraction;
  item.z += dz*fraction;
  item.age += step;
  if (thrown) item.vy -= gravity*step;
  if (!hit && !terrain && item.y > padding && fraction === 1 && item.age < item.lifetime) return true;
  if (thrown) explode(item, hit);
  else {
    if (hit || item.y < .02 || fraction < 1) impacts.push({x:item.x,y:item.y,z:item.z,life:.28,hit:!!hit,tint:item.gun.tint});
    if(terrain)hitTerrain(terrain,item.shot);
    if(hit?.boss)strikeBoss(hit,item.shot);
    else if (hit) {
      if(item.gun.frost)hit.frost=1.8;
      damageTarget(hit,item.damage);
    }
    if(item.gun.splash && (hit || item.y < .02)) {
      bursts.push({x:item.x,y:item.y,z:item.z,life:.4,duration:.4,radius:3.4});
      for(const other of [...targets])if(other!==hit && Math.hypot(other.x-item.x,other.z-item.z)<3.4 && obstruction(item.x,item.y,item.z,other.x-item.x,other.y-item.y,other.z-item.z)>1)damageTarget(other,12);
    }
  }
  return false;
}

function update(dt) {
  if(flightActive()){updateFlight(dt);return;}
  elapsed += dt;
  for(let i=impacts.length-1;i>=0;i--)if((impacts[i].life-=dt)<=0)impacts.splice(i,1);
  noticeLeft = Math.max(0, noticeLeft - dt);
  hitMarker = Math.max(0, hitMarker - dt);
  updateLife(dt);
  if(!player.reviveAt&&!flyPlayer(dt))movePlayer(dt);
  if(typeof updateTower==='function')updateTower(dt);
  if(!player.airborne)arriveShore(islandNumber(player.x,player.z));
  updateClimate(dt);worldSleep(dt);
  updateExpedition(dt);
  updateFalls(dt);
  updateSupply(dt);
  cooldown = Math.max(0, cooldown - dt);
  flash = Math.max(0, flash - dt);
  if (!player.reviveAt && equipped && cooldown === 0 && (firePending || mouseFire || down('Space'))) {
    if (held === 'gun') shoot();
    else if(held==='ball'){
      if(!shotMotion&&!grenades.some(g=>g.ball)){threwBallThisRound=true;beginJumper();}
    }else tossGrenade();
    firePending = false;
  }

  bullets = bullets.filter(item => advanceProjectile(item, dt, false));
  const inFlight = grenades;
  grenades = [];
  for (const item of inFlight) {
    if (!item.bonus) {
      if (advanceProjectile(item, dt, true)) grenades.push(item);
      continue;
    }
    item.age += dt;
    if (item.age < .52) grenades.push(item);
    else explode(item, null);
  }
  updateJumper(dt);
  bursts = bursts.filter(burst => (burst.life -= dt) > 0);
}

function updateExplorerQuests() {
  const quests = SkyfallCore.EXPLORER_QUESTS;
  if (!quests || !questTitleEl) return;
  const label = typeof climateLabel === 'function' ? climateLabel() : '';
  const parts = label.split(' · ');
  const season = parts[0] || '';
  const night = typeof isNight === 'function' ? isNight() : parts[1] === '夜';
  const weather = parts[2] || '';
  const disaster = (parts[3] || '').replace(/预警.*$/, '');

  const snap = {
    equipped,
    floor: typeof towerFloor === 'function' ? towerFloor() : 0,
    island: typeof islandNumber === 'function' ? islandNumber(player.x, player.z) : 1,
    season,
    night,
    threwBall: threwBallThisRound,
  };

  let nextQuest = quests.find(q => !completedQuestIds.has(q.id));
  if (nextQuest && active && !flightActive() && SkyfallCore.checkExplorerQuest(nextQuest, snap)) {
    completedQuestIds.add(nextQuest.id);
    score += nextQuest.reward;
    showNotice(`🎉 科考完成：${nextQuest.title}  +${nextQuest.reward}`);
    saveSkyfallProgress(true);
    if (typeof KidsShell !== 'undefined' && KidsShell && typeof KidsShell.celebrate === 'function') {
      KidsShell.celebrate('十岛科考任务达成！', `${nextQuest.title}（+${nextQuest.reward} 分）`, completedQuestIds.size >= 10 ? 3 : 2);
    }
    nextQuest = quests.find(q => !completedQuestIds.has(q.id));
  }

  setText(questTitleEl, `🧭 十岛科考 (${completedQuestIds.size}/${quests.length})`);
  setText(questPromptEl, nextQuest ? `${nextQuest.title}：${nextQuest.prompt}` : '🏆 恭喜完成全部 10 项算术登塔、指南针航行与气象科考挑战！');
  if (scienceTipEl && SkyfallCore.scienceTipFor) {
    setText(scienceTipEl, SkyfallCore.scienceTipFor({weather, disaster, night, season}));
  }
}

function frame(now) {
  if (pausedAt !== null) { requestAnimationFrame(frame); return; }
  if(flightActive()){
    if(flightPhase()==='cabin'&&now-previous<80){requestAnimationFrame(frame);return;}
    let delta=Math.max(0,(now-previous)/1000);
    if(flightPhase()==='cabin'){updateFlight(delta);delta=0;}
    delta=Math.min(.25,delta);
    while(delta>1e-6&&flightActive()){
      const step=Math.min(delta,1/60);updateFlight(step);delta-=step;
    }
    started=previous=now;
    draw();requestAnimationFrame(frame);return;
  }
  // A suspended tab must not consume the round or run a second of AI in one frame.
  const lost=Math.max(0,now-previous-250);
  started+=lost;previous+=lost;
  const until = Math.min(now, started + roundSeconds * 1000);
  let remaining = Math.min(1, Math.max(0, (until-previous)/1000));
  previous = until;
  while (remaining > .00001) {
    const step = Math.min(remaining>.1 ? 1/45 : 1/90, remaining);
    update(step);
    remaining -= step;
  }
  const time = Math.max(0, roundSeconds - (now-started)/1000);
  setText(ui.time, formatTime(time));
  setText(ui.score, score);
  setText(ui.distance, `${Math.floor(player.distance + 1e-6)} 米`);
  displayEquipment();updateWorldBar();updateExplorerQuests();
  if (time > 0) {
    draw();
    requestAnimationFrame(frame);
    return;
  }
  active = false;updateWorldBar();saveSkyfallProgress(false);
  releaseInputs();
  draw();
  ui.heading.textContent = `科考结束 · 得分 ${score}`;
  ui.result.textContent = `完成科考 ${completedQuestIds.size}/10 项 · 击退守卫 ${kills} 次 · 击败首领 ${victories} 次`;
  ui.start.textContent = '再次登机';
  ui.overlay.hidden = false;
  document.getElementById('pause').hidden = true;
  ui.start.focus();
  sound(600, 270, .30, 'triangle', .09);
}

function reset() {
  centreAim();
  Object.assign(player, {x:0,z:0,yaw:0,pitch:.085,stride:0,distance:0,motion:0,side:0,forward:1,stepDir:0,settle:0});
  score = kills = balls = weaponIndex = cooldown = flash = elapsed = hitMarker = noticeLeft = dropCount = 0;
  threwBallThisRound = false;
  shotMotion=null;
  resetKit();
  resetRealms();
  resetTerrain();
  resetCombat();
  player.water=0;
  nextDrop = rules.dropInterval;
  drops = [];

  targets = [];
  grenades = [];
  bursts = [];
  bullets = [];
  spawnIn = .95;
  rig();
  spawnDrop(-1.5, 4);
  drops[0].altitude = 0;
  spawnDrop(6.45, 18.8);
  resetExpedition();
  setText(ui.time, formatTime(roundSeconds));
  setText(ui.score, '0');
  setText(ui.distance, '0 米');
  displayEquipment();
  updateExplorerQuests();
}

function releaseInputs() {
  inputs.clear();
  touchInputs.clear();
  mouseFire = firePending = false;
  lastPointer = null;
  centreAim();
}

ui.start.addEventListener('click', () => startRound(true));
document.getElementById('explore').addEventListener('click', () => startRound(false));
function startRound(byPlane) {
  if (active) return;
  releaseInputs();
  reset();
  try {
    const Audio = window.AudioContext || window.webkitAudioContext;
    if (Audio) {
      audio ||= new Audio();
      audio.resume().catch(() => {});
    }
  } catch {}
  ui.overlay.hidden = true;
  document.getElementById('pause').hidden = false;
  active = true;
  if(byPlane){
    startFlight();
    setText(ui.status,'K 快进 · 开门后 L 跳出 · O 开伞');
  }else{
    landFlight(0,0);
    updateWorldBar();
    displayEquipment();
  }
  draw();
  started = previous = performance.now();
  requestAnimationFrame(frame);
}

function turn(dx, dy) {
  if (pausedAt !== null) return;
  player.yaw += clamp(dx, -100, 100)*.0054;
  player.pitch = clamp(player.pitch + clamp(dy, -100, 100)*.003, -.46, .69);
}

addEventListener('keydown', event => {
  if(event.target?.matches?.('input[type=number],select'))return;
  if (pausedAt !== null && event.code !== 'KeyP') return;
  if (!active || (!movementKeys.has(event.code) && !actions.has(event.code))) return;
  event.preventDefault();
  if (actions.has(event.code)) {
    if (!event.repeat) changeEquipment(event.code);
    return;
  }
  inputs.add(event.code);
  if (event.code === 'Space' && !event.repeat) firePending = true;
});
addEventListener('keyup', event => inputs.delete(event.code));
addEventListener('blur', releaseInputs);
function endPointer(event){
  if(event.button===0||event.type==='pointercancel')mouseFire=false;
  if(event.pointerId===lastPointer?.id){
    lastPointer=null;
    if(!canvas.matches(':hover'))centreAim();
  }
}
addEventListener('pointerup',endPointer);
addEventListener('pointercancel',endPointer);
canvas.addEventListener('contextmenu',event=>event.preventDefault());
canvas.addEventListener('pointerdown',event=>{
  if(!active||pausedAt!==null||flightActive())return;
  const mouse=event.pointerType==='mouse';
  if(mouse)pointAim(event);else centreAim();
  if(mouse&&event.button===0){mouseFire=firePending=true;return;}
  if(mouse&&event.button!==2)return;
  lastPointer={id:event.pointerId,x:event.clientX,y:event.clientY};
  if(canvas.isConnected&&event.isTrusted)canvas.setPointerCapture(event.pointerId);
});
canvas.addEventListener('pointermove',event=>{
  if(!active||pausedAt!==null||flightActive())return;
  if(event.pointerType==='mouse')pointAim(event);
  if(event.pointerId!==lastPointer?.id)return;
  turn(event.clientX-lastPointer.x,event.clientY-lastPointer.y);
  lastPointer.x=event.clientX;lastPointer.y=event.clientY;
});
canvas.addEventListener('pointerleave',()=>{
  if(!lastPointer){mouseFire=false;if(!firePending)centreAim();}
});
function syncCursor(){if(aim.client)pointAim(aim.client);}
addEventListener('resize',syncCursor);
addEventListener('scroll',syncCursor,true);
for (const button of document.querySelectorAll('[data-key]')) {
  button.addEventListener('pointerdown', event => {
    event.preventDefault();
    if (!active) return;
    button.setPointerCapture(event.pointerId);
    touchInputs.set(event.pointerId, button.dataset.key);
    if (button.dataset.key === 'Space') firePending = true;
  });
  for (const event of ['pointerup','pointercancel','lostpointercapture']) {
    button.addEventListener(event, input => touchInputs.delete(input.pointerId));
  }
}
for (const button of document.querySelectorAll('[data-action]')) {
  button.addEventListener('click', () => changeEquipment(button.dataset.action));
}
ui.heading.textContent =
  roundMode === 'kids' ? '十岛空降 · 10 分钟少儿科考' :
  hourMode ? '十岛空降 · 自由科考' : '十岛空降 · 30 秒闪电版';
otherMode.textContent = hourMode ? '玩 30 秒闪电版' : '玩自由长局版';
otherMode.href = hourMode ? '?mode=quick' : '?mode=hour';
if (kidsModeLink) {
  kidsModeLink.textContent = roundMode === 'kids' ? '✓ 当前：10 分钟少儿科考版' : '🌱 推荐：10 分钟少儿科考版';
  kidsModeLink.href = roundMode === 'kids' ? '?mode=hour' : '?mode=kids';
}
// Export only the in-game canvas, never the rest of the desktop.
const captureButton=document.getElementById('capture');
captureButton.addEventListener('click',()=>{
  const message=document.getElementById('photo-note');
  const stamp=new Date().toISOString().replace(/[:.]/g,'-');
  const save=document.createElement('a');
  try{
    save.download='Skyfall-'+stamp+'.png';
    save.href=canvas.toDataURL('image/png');
    if(!save.href.startsWith('data:image/png'))throw new Error('No image');
    document.body.appendChild(save);
    save.click();
    setText(message,'已请求保存 PNG · 查看下载');
  }catch{
    setText(message,'图片没能导出，请重试');
  }finally{save.remove();}
});

document.addEventListener('visibilitychange',()=>{
  if(document.hidden&&active&&pausedAt===null)togglePause();
});
addEventListener('guardian:pause', () => {
  if (active && pausedAt === null) {
    guardianAutoPaused = true;
    togglePause();
  }
  if (audio && audio.state === 'running' && typeof audio.suspend === 'function') {
    audio.suspend().catch(() => {});
  }
});
addEventListener('guardian:resume', () => {
  if (guardianAutoPaused && active && pausedAt !== null) {
    guardianAutoPaused = false;
    togglePause();
  }
  if (!soundMuted && audio && audio.state === 'suspended' && pausedAt === null && typeof audio.resume === 'function') {
    audio.resume().catch(() => {});
  }
});
saveSkyfallProgress(false);
reset();
draw();
