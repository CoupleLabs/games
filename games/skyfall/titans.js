'use strict';

function drawTitan(u) {
  const sea = u.giant, h = 2*u.y, scale = h/1000;
  const sleeping=!!u.sleeping,flight=clamp(u.lift||0,0,6);
  const t = elapsed*(sleeping?.8:sea ? 1.45 : 2.25) + (u.phase || 0);
  const hit = clamp((u.flash || 0)/.18,0,1), recoil = sleeping?0:Math.sin(hit*Math.PI)*hit*2;
  const rage = sleeping?0:1-clamp(u.hp/u.maxHp,0,1);
  const stride=sleeping?0:u.stride||0, drive=Math.sin(stride), charge=sleeping?0:clamp(u.windup||0,0,1);
  const lift=(sleeping?2.5:-4)*Math.sin(t)+recoil*13+8*drive*drive+24*charge;
  const sway=Math.sin(t*.57)*(sleeping?1.3:4)+recoil*9-11*drive;
  // u.y is still half-height. Flight moves the entire model in world metres.
  const base=cameraPoint([u.x,flight,u.z]);
  const forward=base[2]*camera.pitchCos+base[1]*camera.pitchSin;
  const depth=base[2]-u.y*camera.pitchSin;
  const close=clamp((4-forward)/3.8,0,1);
  // Keep boot width in metres. Widen the torso gradually above the knees.
  const bootScale=4/194;
  const form=clamp(u.form??0,0,1), f=form*form*(3-2*form);
  const mix=(a,b)=>a+(b-a)*f;
  const widthAt=y=>mix(.016+.003*clamp((765-y)/335,0,1),.016);
  const stomp=Math.sin(Math.PI*charge)**2;
  const crouch=lift+f*(30*charge-18*stomp);
  let knee=0,raise=0,step=0;
  let origin=null;
  function grow(x,y,draw){
    origin=[x,y+oy];
    draw();
    origin=null;
  }
  function vertex(x,y){
    if(origin){
      x=mix(origin[0],x);
      y=mix(origin[1],y);
    }
    const ankle=clamp((y-520)/390,0,1);
    const bend=clamp(1-Math.abs(y-695)/215,0,1);
    // Fold the old crest and cape inside the growing shell, keeping the core opaque.
    const py=fold?mix(y,240+y*.53):y;
    const up=(1000-py)*scale+raise*ankle;
    const dz=step*ankle;
    const px=fold?mix(x,x*.61):x;
    return [base[0]+(ox+side*(px+knee*bend))*widthAt(y),
      base[1]+up*camera.pitchCos+dz*camera.pitchSin,
      base[2]-up*camera.pitchSin+dz*camera.pitchCos];
  }
  const detail = focal*h/Math.max(near,depth)>100;
  const [ink,shade,mid,metal,rim,white,fire,cloth] = u.island===3
    ? ['#061f20','#114638','#26764f','#62b957','#c8f876','#fffddc','#d6ff32','#165745']
    : u.island===4
    ? ['#180e30','#38205d','#7040a5','#b277dd','#ffc3fa','#fff3ff','#ff58d9','#49267c']
    : (u.island==null?sea:u.island===2)
    ? ['#051329','#102951','#195789','#3297bb','#85e7ef','#ecffff','#34fff4','#273776']
    : ['#211322','#52252a','#995127','#d89137','#ffd77a','#fffbd7','#ff7425','#911f2b'];
  const steel = [shade,metal,rim,mid,shade], edge = [mid,white,rim,metal];
  const shell = [ink,mid,metal,shade,ink], dark = [ink,shade,ink];
  const pulse = .5+.5*Math.sin(t*(2+rage*3));
  const layers = [[],[],[]];
  let layer = 1, side = 1, ox = 0, oy = 0;

  // Pairs are vertices, four numbers describe a quadratic arc to its endpoint.
  function shape(fill,...path) {
    const points = [];
    let x,y;
    for(const p of path){
      if(p.length===4){
        const n = detail ? 10 : 2;
        for(let i=1;i<n;i++){
          const a = i/n,b = 1-a;
          points.push(vertex(b*b*x+2*a*b*p[0]+a*a*p[2],oy+b*b*y+2*a*b*p[1]+a*a*p[3]));
        }
      }
      x=p[p.length-2];y=p[p.length-1];
      points.push(vertex(x,oy+y));
    }
    const pixels=[];
    let left=Infinity,right=-Infinity,top=Infinity,bottom=-Infinity;
    function add(v){
      const p=screen(v);
      left=Math.min(left,p[0]);right=Math.max(right,p[0]);
      top=Math.min(top,p[1]);bottom=Math.max(bottom,p[1]);pixels.push(p);
    }
    let a=points.at(-1);
    for(const b of points){
      if((a[2]<near)!==(b[2]<near)){
        const k=(near-a[2])/(b[2]-a[2]);
        add([a[0]+k*(b[0]-a[0]),a[1]+k*(b[1]-a[1]),near]);
      }
      if(b[2]>=near)add(b);
      a=b;
    }
    if(pixels.length<3||right<0||left>width||bottom<0||top>height)return;
    layers[layer].push(()=>{
      let color=fill;
      if(Array.isArray(fill)){
        if(detail){
          color=ctx.createLinearGradient(left,top,right,top+(bottom-top)*.16);
          fill.forEach((c,i)=>color.addColorStop(i/(fill.length-1),c));
        }else color=fill[Math.floor(fill.length/2)];
      }
      polygon(pixels,color);
      if(hit>.02)polygon(pixels,`rgba(255,244,222,${hit*hit*.76})`);
    });
  }
  function jewel(x,y,w,r,c){shape(c,[x,y-r],[x+w,y],[x,y+r],[x-w,y]);}
  function glow(x,y,r){
    if(!detail)return;
    const v=vertex(x,y+oy);
    if(v[2]<near)return;
    const [px,py]=screen(v),radius=clamp(focal*r*widthAt(y+oy)/v[2],2,height*.18);
    if(px<-radius||py<-radius||px>width+radius||py>height+radius)return;
    layers[layer].push(()=>{
      const g=ctx.createRadialGradient(px,py,0,px,py,radius);
      g.addColorStop(0,white);g.addColorStop(.22,fire+'bc');g.addColorStop(1,fire+'00');
      ctx.fillStyle=g;ctx.fillRect(px-radius,py-radius,radius*2,radius*2);
    });
  }
  let fold=false;
  function scalePlate(x,y,w,r){
    shape(ink,[x-w,y],[x,y-r*.4],[x+w,y],[x+w*.8,y+r*.75,x,y+r]);
    shape(steel,[x-w,y],[x,y-r*.4],[x+w,y],[x,y+r*.81]);
    shape(rim,[x-w,y],[x,y-r*.4],[x+w,y],[x,y-r*.16]);
  }
  for(const s of [-1,1]){
    fold=true;
    side=s;layer=0;ox=sway;oy=lift;
    const wave=14*Math.sin(t+s);
    if(sea){
      // Swept dorsal fans and trailing bioluminescent feelers.
      for(let i=0;i<3;i++){
        const x=193+i*50,y=27+i*77+wave;
        shape([cloth,mid,metal],[60,340],[x-50,182,x,y],[x+8,y+98,161,384]);
        shape(edge,[89,310],[x-50,182,x,y],[x-13,y+109,89,310]);
      }
      for(let i=0;i<3;i++){
        const x=150+i*42,end=850-i*74;
        shape([ink,cloth,metal],[103,384],[x+60,520,x,628],[x-49,736,x+wave,end],
          [x-76,738,x-24,617],[x+10,520,65,407]);
        jewel(x+wave,end,5,14,fire);
      }
    }else{
      // Broken sun disc and split, windblown brocade.
      for(let i=0;i<9;i++){
        const a=i*.29+.02,b=a+.255;
        const arc=(angle,r)=>[Math.sin(angle)*r,178-Math.cos(angle)*r];
        shape(steel,arc(a,142),arc(a,165),arc(b,165),arc(b,142));
        shape(rim,arc(a,162),arc(a,166),arc(b,166),arc(b,162));
      }
      shape([ink,cloth,shade],[111,265],[200,523,256+wave,871],[179,817],[143,903],[29,530]);
      shape(metal,[135,403],[244+wave,852],[178,800],[147,868],[180,782],[229+wave,830]);
    }
    ox=0;oy=0;layer=1;
    // A short backswing and a fast descending stomp. Reduce depth travel
    // as the camera approaches so the leading foot cannot cross the lens.
    const swing=Math.max(0,s*drive), reach=s*Math.cos(stride);
    fold=false;
    const attack=s>0?stomp:0;
    raise=mix(3.6*swing*swing*(1-charge*.84),h*(.078*swing*swing*(1-charge)+.175*attack));
    knee=mix(34*swing+18*charge,22*swing+26*attack);
    step=(reach*(1-charge*.7)-f*attack*.45)*Math.min(mix(1.45,.38),Math.max(0,forward-near)*.27);
    const impact=Math.max(Math.max(0,-reach)**10,f*charge**10);
    const footX=s*119*widthAt(1000), footZ=step;
    function ring(radius,band,color,spin){
      const n=detail?(sea?28:12):6;
      radius*=mix(1,.44);band*=mix(1,.44);
      function point(i,r){
        const a=spin+i*2*Math.PI/n;
        const x=footX+r*Math.cos(a),z=footZ+r*Math.sin(a)*.76;
        return [u.x+x*camera.cosine+z*camera.sine,flight+.065,u.z-x*camera.sine+z*camera.cosine];
      }
      for(let i=0;i<n;i++){
        if(!sea&&i%3===2)continue;
        surface([point(i,radius),point(i+1,radius),point(i+1,radius-band),point(i,radius-band)],color,true);
      }
    }
    if(!sleeping||flight)ring(1.87+.36*charge,.15+.12*charge,fire+'af',s*t*.45);
    if(!sleeping&&!flight&&(impact>.02||charge>.02)){
      ctx.save();ctx.globalAlpha*=Math.max(impact,charge)*.8;
      ring(2.1+1.7*(1-impact)*(1-charge),.09+.08*pulse,rim,-s*t);
      ctx.restore();
    }
    if(flight){
      const trail=Math.min(165,flight/scale*.65),flutter=detail?12*Math.sin(elapsed*8+s):0;
      layer=0;
      shape(fire+'50',[45,980],[190,980],[147+flutter,1000+trail],[104,1030+trail],[61-flutter,1000+trail]);
      shape(rim+'b0',[83,987],[154,987],[117+flutter*.4,1010+trail*.72]);
      if(detail)for(let i=0;i<3;i++){
        const p=(elapsed*.65+i/3)%1;
        jewel(113+Math.sin(i*4+t)*38,1000+p*trail,3,8,fire+'aa');
      }
      layer=1;
    }
    // Planted boots, articulated knee and overlapping greaves.
    shape(dark,[18,483],[124,485],[161,682],[155,765],[142,904],[190,965],[185,1000],[48,1000],[54,910],[42,765],[33,695]);
    shape(shell,[49,951],[79,889],[145,895],[194,964],[190,987],[45,987]);
    shape(edge,[46,975],[123,963],[191,971],[191,982],[117,975],[46,987]);
    shape(ink,[48,988],[118,976],[189,983],[185,999],[48,999]);
    shape(fire,[49,995],[118,990],[186,994],[185,997],[118,993],[49,998]);
    if(sea){
      // Curved shell ridges and a luminous split claw.
      for(let i=0;i<3;i++){
        const y=977-i*12;
        shape(steel,[50,y],[77,y-36,178-i*9,y-27],[145,y-18,108,y+4]);
        shape(fire,[53,y],[82,y-32,169-i*9,y-26],[89,y-24,53,y+3]);
      }
      for(const x of [83,148]){
        shape(edge,[x-30,977],[x+15,961],[x+27,983],[x-20,999]);
        shape(mid,[x-20,999],[x+15,966],[x+27,983]);
      }
    }else{
      // Riveted toe blocks around a recessed furnace.
      for(let i=0;i<4;i++){
        const x=48+35*i,y=971+Math.abs(i-1.5)*5;
        shape(steel,[x,y],[x+31,y-3],[x+32,991],[x+2,994]);
        jewel(x+16,984,6,4,ink);jewel(x+16,983,4,2,rim);
      }
      jewel(111,958,47,24,edge);jewel(111,958,35,20,ink);
      jewel(111,958,22,15,fire);jewel(111,958,10,9,white);
    }
    glow(116,993,18+impact*14+charge*32);
    shape(steel,[30,700],[161,693],[137,834,155,913],[91,941],[52,915],[66,827,30,700]);
    shape(shade,[93,753],[145,726],[122,832,145,906],[95,923]);
    shape(rim,[59,765],[86,801],[89,908]);
    shape(ink,[25,692],[80,623],[159,650],[172,705],[91,783]);
    shape(steel,[32,692],[82,640],[152,657],[161,701],[91,767]);
    shape(mid,[91,753],[92,680],[151,669],[148,698]);
    jewel(92,695,19,36,ink);jewel(92,695,9,24,fire);
    if(detail)for(let i=0;i<3;i++){
      const y=851+i*15;
      shape(metal,[100,y],[133,y-15],[133,y-10],[100,y+3]);
    }
    for(let i=0;i<3;i++){
      const y=920-i*44;
      if(sea){
        shape(shell,[89,y+10],[148,y-6,185,y-62],[171,y-9,89,y+10]);
        shape(fire,[94,y+7],[140,y-6,177,y-50],[146,y-4,94,y+9]);
      }else{
        shape(steel,[49,y-25],[97,y-9],[151,y-30],[155,y-15],[97,y+6],[46,y-12]);
        shape(fire,[48,y-16],[97,y],[154,y-20],[154,y-16],[97,y+4]);
      }
      if(charge>.01)glow(97,y,charge*(30+12*pulse));
    }
    if(detail&&!sleeping)for(let i=0;i<9;i++){
      const f=(i*.618+elapsed*(.7+charge)+s+2)%1;
      const x=117+Math.sin(i*17+s+t*.8)*(75+30*f);
      jewel(x,997-f*(39+charge*125+impact*24),3+charge*3,2+charge*5,i%3?fire+'bf':white);
    }
    if(f){
      grow(111,790,()=>{
        shape(shell,[17,563],[213,526,218,713],[179,850],[208,965],[202,998],[35,998],[24,916],[46,829],[-6,708,17,563]);
        shape(steel,[27,901],[81,854,179,881],[209,965],[33,966]);
        for(let i=0;i<3;i++){
          const x=61+i*58;
          shape(edge,[x-26,941],[x,908,x+25,941],[x+33,973,x+10,1000],[x-19,983,x-26,941]);
        }
        for(let i=0;i<3;i++)scalePlate(112,823-72*i,73+i*8,78);
      });
    }
    knee=raise=step=0;
  }
  fold=true;
  ox=sway;oy=crouch;side=1;
  shape(dark,[-88,181],[88,181],[180,267],[99,457],[129,556],[0,606],[-129,556],[-99,457],[-180,267]);
  for(const s of [-1,1]){
    side=s;oy=lift;
    const wave=14*Math.sin(t+s);
    shape(shell,[0,494],[116,456],[173,602],[119,650],[18,585]);
    shape(edge,[29,567],[118,626],[166,589],[171,603],[119,644]);
    for(let i=0;i<3;i++){
      const y=436-i*42,w=111+i*17;
      shape(steel,[0,y+25],[w,y-39],[w-12,y+7],[0,y+62]);
      shape(ink,[0,y+47],[w-12,y+1],[0,y+63]);
    }
    shape(steel,[0,284],[116,214],[188,268],[146,366],[0,424]);
    shape(shade,[0,323],[170,267],[134,342],[0,408]);
    shape(edge,[0,358],[113,327,163,283],[119,349,0,377]);
    shape(fire,[40,385],[122,351],[85,372]);
    // The forearms swing independently under the shoulder plates.
    const swing=sleeping?3*Math.sin(t+s*.2):9*Math.sin(t+s*1.8)+recoil*17+34*s*Math.cos(stride)*(1-charge)-charge*(s>0?100:45);
    oy=lift+swing;
    shape(dark,[159,284],[257,294],[241,441],[282,557],[248,637],[184,612],[170,479]);
    if(sea){
      shape(shell,[162,441],[237,400],[289,348],[270,476],[297,443],[263,581],[199,610]);
      shape(edge,[191,464],[275,383],[221,483],[215,563]);
      for(let i=0;i<3;i++){
        const x=193+i*33,y=700-i*21+wave*.6;
        shape(steel,[x-9,559],[x+23,551],[x+30,633,x-19,y],[x+2,640,x-9,559]);
        shape(fire,[x+14,594],[x+13,650,x-19,y],[x+7,644,x+14,594]);
      }
    }else{
      shape(steel,[165,433],[268,404],[294,470],[271,566],[187,583]);
      shape(shade,[195,464],[267,427],[247,536],[213,555]);
      jewel(230,493,18,41,metal);jewel(230,493,8,24,fire);
      shape(edge,[184,560],[277,542],[273,562],[187,583]);
      for(let i=0;i<4;i++){
        const x=175+25*i,y=635-Math.abs(i-1)*8;
        shape(shell,[x,586],[x+21,580],[x+26,y-10],[x+9,y],[x,y-9]);
      }
    }
    oy=lift+swing*.32;
    if(sea){
      shape(shell,[98,241],[193,218,269,119],[253,213,300,254],[248,360],[165,334]);
      for(let i=0;i<3;i++){
        const y=254+34*i;
        shape(steel,[130+i*18,y],[223,y-14,290,y-53],[260,y+7,199,y+33]);
        shape(rim,[141+i*18,y],[223,y-14,290,y-53],[237,y-8,159+i*18,y+7]);
      }
    }else{
      shape(ink,[91,234],[166,155,258,224],[306,303],[256,367],[163,344]);
      shape(steel,[101,234],[175,168,251,230],[299,301],[207,278],[147,306]);
      shape(edge,[142,293],[206,266],[291,289],[300,303],[207,282],[150,308]);
      shape(shell,[156,315],[208,290],[286,313],[253,355],[175,337]);
      jewel(209,245,23,31,shade);jewel(209,245,14,22,rim);
      if(detail)for(let i=0;i<5;i++)jewel(179+i*17,318+Math.abs(i-2)*4,4,6,rim);
    }
  }
  layer=2;side=1;oy=lift;
  fold=true;
  if(!sea){
    shape([shade,cloth,shade],[-65,491],[65,491],[51,687],[0,744],[-51,687]);
    jewel(0,627,36,99,metal);jewel(0,621,29,87,cloth);jewel(0,640,10,46,rim);
  }
  jewel(0,509,64,51,ink);jewel(0,509,54,40,steel);jewel(0,509,24,31,shade);
  jewel(0,509,12,21,fire);
  // A pearl in a spiral shell, or a cut amber sunstone.
  if(sea){
    for(let i=0;i<7;i++){
      const a=i*2*Math.PI/7+t*.16;
      const p=(b,r)=>[Math.cos(a+b)*r,331+Math.sin(a+b)*r];
      shape(edge,p(0,32),p(.25,80),p(.62,59),p(.85,31));
    }
    shape(dark,[0,280],[86,331,0,382],[-86,331,0,280]);
  }else{
    jewel(0,332,67,96,ink);jewel(0,332,60,87,edge);jewel(0,332,43,68,shade);
  }
  jewel(0,332,32,sea?43:54,[mid,fire,white,fire]);
  glow(0,332,64+15*pulse+24*rage+hit*56);
  oy+=Math.sin(t+.9)*4+recoil*6;
  shape(dark,[-78,135],[0,62],[78,135],[55,224],[0,266],[-55,224]);
  for(const s of [-1,1]){
    side=s;
    if(sea){
      shape(steel,[19,128],[94,87,102,7],[129,87,62,172]);
      shape(rim,[41,127],[105,80,102,7],[118,85,41,127]);
      shape(shell,[44,155],[101,149,137,108],[111,191,49,208]);
      for(let i=0;i<3;i++)shape(metal,[14+i*12,201],[33+i*11,195],[23+i*22,262-i*9]);
    }else{
      shape(steel,[48,157],[134,127,117,58],[166,146,60,201]);
      shape(shell,[65,149],[86,215],[31,252],[56,183]);
      shape(rim,[64,174],[75,211],[40,239]);
    }
    shape(steel,[0,54],[60,75,79,140],[9,174],[0,151]);
    shape(edge,[0,157],[87,122],[75,150],[10,178]);
    if(sleeping){
      shape(ink,[9,181],[32,191],[60,173],[59,180],[32,199],[10,188]);
      shape(rim,[11,182],[32,192],[58,176],[32,195]);
    }else{
      shape(fire,[9,183],[61,159],[41,187],[15,193]);
      shape(white,[14,183],[54,165],[35,182]);
      glow(32,178,24+pulse*8+hit*16);
    }
  }
  side=1;
  jewel(0,94,sea?24:38,87,steel);jewel(0,100,12,49,fire);
  jewel(0,191,12,44,edge);
  if(detail&&!sleeping){
    for(let i=0;i<18;i++){
      const f=(i*.618+t*.105)%1;
      const x=(i%2?1:-1)*(132+144*Math.abs(Math.sin(i*3.7+t*.4)));
      jewel(x,788-f*690,3,3+8*f,fire+'bf');
    }
  }
  fold=false;
  if(f){
    oy=crouch;side=1;
    grow(0,419,()=>{
      shape(shell,[0,176],[213,137,239,414],[255,688,0,756],[-255,688,-239,414],[-213,137,0,176]);
      for(const s of [-1,1]){
        side=s;
        for(let row=0;row<3;row++){
          const y=634-row*72;
          scalePlate(111+row*10,y-24,57,83);
          scalePlate(48,y,50,84);
        }
      }
      jewel(0,550,38,72,ink);jewel(0,550,26,52,fire);
    });
    for(const s of [-1,1]){
      side=s;
      oy=crouch+(sleeping?2*Math.sin(t+s*.2):39*s*Math.cos(stride)*(1-charge)-stomp*(s>0?148:64));
      grow(219,476,()=>{
        shape(dark,[144,343],[255,258,281,406],[311,577,260,656],[169,651],[135,588,168,492]);
        shape(steel,[154,566],[216,482,287,536],[275,630],[166,645]);
        for(let i=0;i<3;i++){
          const x=184+40*i,end=760-i*25;
          shape(edge,[x-18,619],[x+17,598],[x+40,692,x-28,end],[x-4,684,x-18,619]);
        }
        scalePlate(221,438,72,96);scalePlate(206,354,85,113);
      });
    }
    side=1;oy=crouch+recoil*9;
    grow(0,195,()=>{
      shape(dark,[0,97],[175,86,187,272],[174,462,0,513],[-174,462,-187,272],[-175,86,0,97]);
      const jaw=443+34*stomp+8*drive;
      shape(ink,[-141,330],[0,374,141,330],[93,jaw],[0,jaw+24],[-93,jaw]);
      shape(cloth,[-86,jaw-6],[0,jaw-62,86,jaw-6],[0,jaw+14]);
      for(const s of [-1,1]){
        side=s;
        shape(edge,[70,162],[178,134,196,2],[234,168,136,228]);
        shape(metal,[128,187],[197,133,196,2],[215,156,136,213]);
        shape(steel,[0,89],[136,93,183,227],[136,332],[0,366]);
        shape(shell,[119,311],[202,278],[153,410],[84,461]);
        shape(ink,[14,252],[146,198],[115,296],[48,304]);
        if(sleeping){
          shape(ink,[22,260],[71,281],[130,240],[127,251],[72,292],[24,270]);
          shape(rim,[25,260],[72,282],[126,244],[72,286]);
        }else{
          shape(fire,[24,261],[128,221],[99,287,44,288]);
          jewel(77,263,11,25,ink);jewel(66,254,7,9,white);
        }
        shape(edge,[8,218],[155,168],[142,211],[13,262]);
        for(let i=0;i<3;i++){
          const x=23+i*39,y=354-i*6;
          shape([metal,white,rim],[x-18,y],[x+18,y-6],[x-5,y+(i===2?83:42)]);
          shape(white,[x-13,jaw],[x+11,jaw-4],[x-2,jaw-31]);
        }
        jewel(37,326,17,12,ink);
      }
      side=1;scalePlate(0,124,68,103);jewel(0,150,14,29,fire);
    });
  }
  layers.forEach((parts,i)=>{
    const visibleDepth=Math.max(near,base[2]+clamp(depth-base[2],-forward*.35,forward*.35));
    if(parts.length)faces.push({depth:Math.max(near,visibleDepth+(1-i)*.08),render:()=>{
      ctx.save();
      ctx.globalAlpha*=1-.68*close*close;
      for(const paintPart of parts)paintPart();
      ctx.restore();
    }});
  });
}
