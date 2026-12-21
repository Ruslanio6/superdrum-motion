const machine = $('.machine');
const rig = $('.rig');
const rear = $('.rear');
const gesture = $('.gesture');
const pile = $('.pile');
const paints = [0,222,148,274];
const gems = [0,0,213,72,123];
const descriptions = [
  'Кэшбэк за покупки в кафе и ресторанах быстрого питания',
  'Кэшбэк за оплату поездок в такси и чаевые водителям',
  'Скидка на одежду и обувь в Ламоде',
  'Скидка на покупки в Золотом Яблоке',
  'Кэшбэк за покупки в магазинах техники'
];
let eggs = [], handX, targetX, depth, heldAt, pointer, run = 0;
const clamp = (x,min,max) => Math.max(min, Math.min(max,x));
const ease = t => t*t*(3-2*t);
function pose(egg,x,y,angle,size){
  if(egg.enlarged)size/=3;
  egg.node.style.transform = `translate(${x}px,${y}px) rotate(${angle}deg) scale(${size})`;
}
function fillPile(){
  pile.replaceChildren();
  eggs=[];
  // Back-to-front placement keeps the upper contours irregular and the base packed.
  const layers = [
    [[2,237,34],[72,267,-55],[147,296,94],[218,298,-71],[296,266,43],[370,239,-31],
     [32,297,127],[107,321,22],[184,342,-46],[257,320,115],[341,299,-68],
     [-8,354,-40],[67,367,82],[144,382,37],[220,381,-114],[303,367,54],[379,350,136],
     [26,409,91],[105,420,-43],[182,434,125],[260,421,10],[345,409,-82],
     [-5,467,23],[71,473,-99],[145,483,52],[222,479,86],[302,472,-45],[378,466,110],
     [28,525,-72],[108,532,34],[185,536,105],[265,530,-58],[349,526,31],
     [1,579,42],[88,588,-71],[170,590,80],[252,583,22],[331,580,-52],[399,571,85]],
    [[-9,266,52],[90,304,-34],[183,325,59],[270,301,-48],[386,272,28],
     [32,349,-55],[129,385,27],[226,381,-76],[333,353,67],
     [3,432,75],[97,450,-35],[181,465,48],[277,441,102],[371,425,-62],
     [39,519,61],[148,531,-21],[242,522,63],[343,508,11]],
    [[48,283,39],[158,341,-27],[326,288,-38],[4,356,-57],[103,366,78],
     [362,361,37],[26,444,123],[191,449,-20],[320,441,94],[135,549,90],[262,551,30]],
    [[294,350,-15],[182,382,17],[52,376,-44],[304,447,56],
     [93,531,-17],[-49,552,-51],[408,536,-18],[256,560,49]]
  ];
  const sizes=[1.36,1.46,1.53,1.85];
  layers.forEach((layer,level)=>{
    layer.forEach(([x,y,angle],index)=>{
      const node=document.createElement('div');
      node.className=level===0?'egg distant':level===1?'egg middle-back':'egg';
      const palette=[0,3,1,2][level];
      const prize=(index+palette*2)%5;
      const color=level===3 ? [3,0,1,0,2,3,2,1][index] : (index*3+palette+1)%4;
      const foreground=level===3 && y>450;
      node.style.setProperty('--light',[1,1,.93,1.04][level]);
      node.style.setProperty('--blur',foreground ? '1.05px' : ['1.4px','.65px','0px','0px'][level]);
      node.style.setProperty('--paint',paints[color]+'deg');
      const tint=level===3 && index===0 ? 0 : gems[prize];
      node.style.setProperty('--gem',tint+'deg');
      node.innerHTML='<div class="dome"></div><div class="gem '+['star','ticket','coin','star','ticket'][prize]+'"></div><div class="shell"></div>';
      pile.append(node);
      eggs.push({
        node,prize,x,y:474+(y-260)*1.39,angle,plane:foreground?3:Math.min(level,2),
        size:(foreground ? 2.72 : sizes[level]) * (.96 + Math.random()*.12),
        response:foreground ? .13 : [.54,.7,.85,1][level],
        rock:foreground ? .39+Math.random()*.11 : [.69,.78,.88,1][level],
        tempo:1.4+Math.random()*.65,
        offset:Math.random()*Math.PI*2
      });
    });
  });
}
const cablePaths=rig.querySelectorAll('.rod path');
let suspension;
function resetSuspension(){
  suspension={at:performance.now(),anchor:handX,x:0,vx:0,y:0,vy:0,load:0,
    pivot:handX,velocity:0,rotation:0,omega:0};
}
function moveRig(){
  const s=suspension;
  const now=performance.now();
  const dt=Math.min(.064,(now-s.at)/1000);
  s.at=now;
  // The trolley leads the suspended mass. Substeps keep damping stable at low fps.
  const steps=Math.ceil(dt*120)||1, h=dt/steps;
  for(let i=0;i<steps;i++){
    s.x-=.44*(handX-s.anchor)/steps;
    s.vx-=(105*s.x+5.2*s.vx)*h;
    s.x+=s.vx*h;
    s.vy+=(220*(s.load-s.y)-9*s.vy)*h;
    s.y+=s.vy*h;
  }
  s.anchor=handX;
  const swing=reduced.matches?0:-.065*Math.tanh(s.x/25);
  const stretch=reduced.matches?0:s.y;
  const length=Math.max(0,depth+stretch-27);
  const dx=-length*Math.sin(swing);
  const span=length*Math.cos(swing);
  const dy=stretch+span-length;
  // The housing pivots independently at the pin. A heavier load slows its swing.
  const pivot=handX+dx;
  if(dt>0){
    const velocity=s.velocity+((pivot-s.pivot)/dt-s.velocity)*(1-Math.exp(-dt*24));
    const impulse=(velocity-s.velocity)*.0035;
    const stiffness=s.load?122:184;
    for(let i=0;i<steps;i++){
      s.omega+=impulse/steps-(stiffness*s.rotation+8*s.omega)*h;
      s.rotation+=s.omega*h;
    }
    s.velocity=velocity;
    s.pivot=pivot;
  }
  const tilt=reduced.matches?0:swing+.065*Math.tanh(s.rotation/.16);
  rig.style.transform='translateX('+(handX+dx)+'px)';
  rig.style.setProperty('--depth',depth+dy+'px');
  rig.style.setProperty('--swing',tilt+'rad');
  const rod=span ? `M${-dx} 0 L0 ${span}` : '';
  for(const path of cablePaths)path.setAttribute('d',rod);
  rear.style.translate=(handX+dx-71*Math.sin(tilt))+'px '+(depth+dy+71*(Math.cos(tilt)-1))+'px';
  rear.style.rotate=tilt+'rad';
  return {x:dx-157*Math.sin(tilt),y:dy+157*(Math.cos(tilt)-1),angle:tilt*180/Math.PI};

}
let lastFrame;
function movePile(now, pressure, progress=0){
  for(const egg of eggs){
    const t=reduced.matches ? 0 : now*.001*egg.tempo+egg.offset;
    const dx=egg.x-handX;
    const distance=Math.hypot(dx,egg.y-depth-103);
    const push=egg.response*pressure*ease(clamp(1-distance/145,0,1));
    const start=.14+(3-egg.plane)*.09;
    const drop=ease(clamp((progress-start)/.56,0,1));
    const sway=Math.sin(t)*1.7*egg.rock;
    const drift=(handX-187)*.095*egg.response*(1-drop);
    const shift=Math.tanh(dx/37)*push;
    pose(egg,egg.x+sway+drift+shift*25,egg.y+Math.cos(t*1.4)*.55*egg.rock+push*13+drop*610,
      egg.angle+sway*1.22+shift*10,egg.size);
  }
}
function live(now){
  const dt=clamp(now-lastFrame,0,64);
  lastFrame=now;
  if(phase==='holding'){
    const t=clamp((now-heldAt)/2300,0,1);
    handX+=(targetX-handX)*(1-Math.exp(-dt/82));
    depth=-142+722*ease(t);
    if(depth>90) rig.dataset.grip='spread';
    moveRig();
    if(t===1)return grab();
  }
  movePile(now,phase==='holding'?1:0);
  frame=requestAnimationFrame(live);
}
function switchMode(){
  run++;
  machine.classList.remove('present','started');
  stage.querySelector('.prize-flash')?.remove();
  machine.querySelector('.open-egg')?.remove();
  stage.style.removeProperty('--offer');
  pile.replaceChildren();
  gesture.disabled=false;

  reset();
  const active=location.hash==='#capsules';
  document.body.classList.toggle('capsules',active);
  document.querySelectorAll('nav a').forEach(a=>a.classList.toggle('active',a.hash===(active?'#capsules':'#drum')));
  machine.hidden=!active;
  pointer=null;
  if(active && !reduced.matches) swipeHint.play();
  else swipeHint.goToAndStop(28,true);
  if(!active)return;
  phase='idle';
  handX=targetX=187;
  depth=-142;
  resetSuspension();
  rig.style.opacity="";

  moveRig();
  rig.dataset.grip='rest';
  fillPile();
  lastFrame=performance.now();
  live(lastFrame);
}
function steer(x){
  targetX=clamp(x,54,320);
}
function begin(){
  resetSuspension();
  suspension.vx=210;
  suspension.vy=-260;
  phase='holding';
  machine.classList.add('started');
  swipeHint.pause();
  rig.dataset.grip='reach';
  heldAt=performance.now();
}
function steerToPointer(e){
  const rect=stage.getBoundingClientRect();
  steer((e.clientX-rect.left)*402/rect.width-14);
}
gesture.onpointerdown=e=>{
  if(phase!=='idle'||e.button!==0)return;
  pointer=e.pointerId;
  steerToPointer(e);
  gesture.setPointerCapture(pointer);
  begin();
};
gesture.onpointermove=e=>{
  if(phase==='holding' && pointer===e.pointerId)steerToPointer(e);
};
gesture.onpointerup=gesture.onlostpointercapture=gesture.onpointercancel=e=>{
  if(pointer===e.pointerId)grab();
};
gesture.onkeydown=e=>{
  if(![' ','Enter','ArrowLeft','ArrowRight'].includes(e.key))return;
  e.preventDefault();
  if(phase==='idle'&&!e.repeat)begin();
  if(phase==='holding'&&e.key.startsWith('Arrow'))steer(targetX+(e.key==='ArrowLeft'?-18:18));
};
gesture.onkeyup=e=>{
  if(e.key===' '||e.key==='Enter')grab();
};
function tween(ms,update){
  const id=run;
  return new Promise(resolve=>{
    const start=performance.now();
    function step(now){
      if(id!==run)return;
      const t=clamp((now-start)/(reduced.matches?70:ms),0,1);
      update(ease(t),t);
      if(t===1)resolve();
      else frame=requestAnimationFrame(step);
    }
    frame=requestAnimationFrame(step);
  });
}
async function grab(){
  if(phase!=='holding')return;
  phase='grabbing';
  pointer=null;
  cancelAnimationFrame(frame);
  const distance=egg=>Math.hypot(egg.x-targetX,egg.y-depth-103);
  const nearby=eggs.filter(e=>e.x>30&&e.x<344&&e.y<720).sort((a,b)=>distance(a)-distance(b));
  const selected=Math.random()<.72?nearby[0]:nearby[1];
  gesture.disabled=true;
  const fromX=handX, fromDepth=depth;
  const x=clamp(selected.x,55,319);
  const bottom=Math.max(535,depth);
  const descent=180+(bottom-depth)*1.8;
  // Carry the current downwards velocity through release, then ease to rest.
  const held=clamp((performance.now()-heldAt)/2300,0,1);
  const velocity=722*6*held*(1-held)/2300;
  const tangent=Math.min(velocity*descent,2*(bottom-fromDepth));
  await tween(descent,(t,time)=>{
    handX=fromX+(x-fromX)*t;
    depth=fromDepth+(bottom-fromDepth)*t+tangent*time*(1-time)**2;
    if(depth>90) rig.dataset.grip='spread';
    moveRig();
    movePile(performance.now(),1);
  });
  rig.dataset.grip='hold';
  // Keep the moving prize behind the pile until it clears the top row.
  const egg={...selected,node:selected.node.cloneNode(true),enlarged:true};
  egg.node.classList.add('enlarged');
  egg.node.style.removeProperty('--blur');
  egg.node.style.removeProperty('--light');
  pile.append(egg.node);
  const heldSize=1.25;
  suspension.vy=195;
  suspension.vx+=95;
  suspension.load=10;
  await tween(220,t=>{
    const offset=moveRig();
    pose(egg,x+offset.x,bottom+103+offset.y,-10+offset.angle,heldSize);
    movePile(performance.now(),1-t*.45);
  });
  let detached;
  const open=document.createElement('button');
  open.className='open-egg';
  open.textContent='Открыть';
  open.disabled=true;
  machine.append(open);
  const release=.47;
  const ramp=.18;
  const speed=(bottom-241)/(release-ramp/2);
  await tween(1570,(_,time)=>{
    const t=ease(Math.min(1,time/release));
    const zoom=ease(clamp((time-release)/.26,0,1));
    if(time>=release && !machine.classList.contains('present')){
      rig.dataset.grip='release';
      machine.classList.add('present');
      stage.classList.add('caught');
    }
    handX=x+(187-x)*t;
    // Accelerate once and keep pulling through the release.
    const travel=time<ramp ? time*time/(2*ramp) : time-ramp/2;
    depth=bottom-speed*travel;
    const attached=moveRig();
    if(time>=release && !detached){
      detached=attached;
      suspension.load=0;
      suspension.vy=-235;
      suspension.vx-=155;
    }
    const flight=clamp((time-release)/.36,0,1);
    const rebound=clamp((time-.83)/.17,0,1);
    // Keep the upward velocity at separation, then let gravity take over.
    const y=time<release ? depth+103 :
      344-speed*.36*flight*(1-flight)+111*flight*flight
      -18*rebound-14*Math.sin(Math.PI*rebound);
    const offset=detached||attached;
    pose(egg,handX+offset.x*(1-zoom),y+offset.y*(1-zoom),
      -10+12*zoom+offset.angle*(1-zoom),heldSize+(2.43-heldSize)*zoom);
    egg.node.style.setProperty('--glow','drop-shadow(0 0 '+zoom*32+'px #b0d9ff99)');
    movePile(performance.now(),.55*(1-t),time);
  });
  phase='waiting';
  if(!reduced.matches){
    egg.float=egg.node.animate([
      {translate:'0 0'},
      {translate:'0 -12px'},
      {translate:'0 0'}
    ],{duration:3300,iterations:Infinity,easing:'ease-in-out'});
  }
  open.disabled=false;
  open.onclick=()=>openPrize(egg,open);
}
function createLightWaves(flash,x,y){
  const canvas=document.createElement('canvas');
  canvas.width=804;
  canvas.height=1748;
  flash.append(canvas);
  const ctx=canvas.getContext('2d');
  ctx.scale(2,2);
  const waves=[0,.19].map((delay,i)=>({
    angle:Math.random()*Math.PI*2,
    bend:Math.random()*Math.PI*2,
    delay,
    speed:i ? 1.32 : 1.5,
    lobes:2+Math.floor(Math.random()*3),
    brightness:i%2 ? .56 : .95,
    width:i%2 ? .52 : 1,
    stretch:.92+Math.random()*.16
  }));
  return time=>{
    ctx.clearRect(0,0,402,874);
    for(const wave of waves){
      const u=(time-wave.delay)*wave.speed;
      if(u<=0 || u>=1)continue;
      const radius=470*(1-(1-u)**1.45);
      const alpha=Math.min(1,u*10)*(1-ease(u));
      ctx.beginPath();
      for(let i=0;i<=144;i++){
        const a=i*Math.PI/72;
        const r=radius*(1+.065*Math.sin(wave.lobes*a+wave.angle+u*3)
          +.026*Math.cos(5*a+wave.bend-u*4));
        ctx.lineTo(x+r*Math.cos(a),y+r*wave.stretch*Math.sin(a));
      }
      ctx.closePath();
      const sheen=ctx.createLinearGradient(x-radius,y,x+radius,y);
      sheen.addColorStop(0,'#fff5bf33');
      sheen.addColorStop(.45+.26*Math.sin(wave.angle+u*4),'#ffffff');
      sheen.addColorStop(1,'#ffebb844');
      ctx.strokeStyle=sheen;
      for(const [width,strength] of [[68,.15],[34,.24],[15,.46],[5,1]]){
        ctx.lineWidth=width*wave.width;
        ctx.globalAlpha=alpha*strength*wave.brightness;
        ctx.stroke();
      }
    }
  };
}
async function openPrize(egg,open){
  if(phase!=='waiting')return;
  phase='opening';
  if(egg.float){
    egg.float.commitStyles();
    egg.float.cancel();
  }
  open.disabled=true;
  open.animate([{opacity:1},{opacity:0}],{duration:280,fill:'forwards'});
  const [lid,gem,base]=egg.node.children;
  await tween(460,(t,time)=>{
    pose(egg,187+Math.sin(time*47)*t*3,437,2+Math.sin(time*39)*t*3,2.43-t*t*.26);
    egg.node.style.setProperty('--glow','drop-shadow(0 0 72px #cbeaff) brightness('+(1+t*.84)+')');
  });
  // The latch is at 45% × 69% of the original transparent PNG.
  const latch=document.createElement('i');
  latch.className='latch-origin';
  base.append(latch);
  const point=latch.getBoundingClientRect();
  const screen=stage.getBoundingClientRect();
  const flash=document.createElement('div');
  flash.className='prize-flash';
  flash.style.setProperty('--x',(point.left-screen.left)/screen.width*100+'%');
  flash.style.setProperty('--y',(point.top-screen.top)/screen.height*100+'%');
  const wash=document.createElement('div');
  wash.className='light-wash';
  flash.append(wash);
  stage.append(flash);
  Promise.allSettled(wash.getAnimations().map(a=>a.finished)).then(()=>flash.remove());
  const waves=reduced.matches ? null : createLightWaves(flash,
    (point.left-screen.left)*402/screen.width,(point.top-screen.top)*874/screen.height);
  const duration=reduced.matches ? 70 : 470;
  const release='cubic-bezier(.12,.86,.19,1)';
  for(const [part,trajectory] of [
    [lid,'translate(84px,-294px) rotate(19deg)'],
    [base,'translate(-87px,315px) rotate(-21deg)']
  ]){
    part.animate([{transform:'none'},{transform:trajectory}],
      {duration,easing:release,fill:'forwards'});
    part.animate([{opacity:1,offset:.16},{opacity:0}],
      {duration,easing:'cubic-bezier(.42,0,.75,1)',fill:'forwards'});
  }
  gem.animate([{opacity:1,scale:'1'},{opacity:0,scale:'1.45'}],
    {duration:duration*.68,easing:'cubic-bezier(.22,.65,.28,1)',fill:'forwards'});
  await tween(duration,(t,time)=>{
    waves?.(time);
    egg.node.style.setProperty('--glow','drop-shadow(0 0 78px #ffd381) brightness('+(1.84+t*.5)+')');
  });
  flash.querySelector("canvas")?.remove();
  const card=cards.find(item=>item.querySelector('.name').textContent===prizes[egg.prize][1]);
  card.style.setProperty('--reward-size',egg.prize===1?'220px':'155px');
  card.style.opacity=1;
  card.style.transform='none';
  const colors=['#ff9467','#ffc34c','#c2b4d9','#c6e959','#88bbff'];
  stage.style.setProperty('--offer',colors[egg.prize]);
  reveal(card,descriptions[egg.prize]);
  $('#again').textContent='Поймать ещё';
  $('#again').onclick=switchMode;
}
$('.reset').onclick=()=>{
  if(phase==='idle') location.hash='drum';
  else switchMode();
};
addEventListener('hashchange',switchMode);
switchMode();
