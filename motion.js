const $ = s => document.querySelector(s);
const stage = $('#stage'), wheel = $('.wheel'), spin = $('#spin'), statusText = $('.sr');
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const prizes = [
  ['20%', 'Фастфуд', '#292a21', 'burger-large', 80],
  ['15%', 'Такси', '#32271f', 'taxi', 64],
  ['700 ₽', 'Ламода', '#362327', 'lamoda', 64],
  ['700 ₽', 'Золотое Яблоко', '#282c29', 'apple', 64],
  ['10%', 'Техника', '#282632', 'tech', 64]
];
const cards = Array.from({length:7}, () => {
  const card = document.createElement('div');
  card.className = 'card';
  card.innerHTML = '<div class="token"></div><div class="value"></div><div class="name"></div>';
  return card;
});
let phase, charge, frame, confettiFrame, timer, pointerAngle, pointerSpeed;
const ctx = $('.confetti').getContext('2d');
const light = $('.glint').getContext('2d');
ctx.scale(2,2);
light.scale(2,2);
const boosts = [];
let lightFrame;
const phone = $('.phone'), tabs = $('nav');
function fit() {
  const {clientWidth: width, clientHeight: height} = document.body;
  const gap = Math.min(32, width * .025, height * .032);
  const controls = tabs.offsetHeight + Math.min(18,height*.018);
  const scale = Math.min((width - gap*2) / phone.offsetWidth,
                         (height - controls - gap*2) / phone.offsetHeight, 1.25);
  tabs.style.setProperty('--tabs-top',(height-controls-phone.offsetHeight*scale)/2+'px');
  phone.style.setProperty('--phone-top',(height+controls)/2+'px');
  phone.style.setProperty('--scale', scale);
}
fit();
new ResizeObserver(fit).observe(document.body);
function draw(position) {
  const center = Math.round(position);
  for (let slot = center - 3; slot <= center + 3; slot++) {
    const card = cards[(slot % 7 + 7) % 7];
    const prize = prizes[(slot % prizes.length + prizes.length) % prizes.length];
    if (card.dataset.slot !== String(slot)) {
      card.dataset.slot = slot;
      card.querySelector('.value').textContent = prize[0];
      card.querySelector('.name').textContent = prize[1];
      card.style.setProperty('--tile', prize[2]);
      card.style.setProperty('--icon', 'url("icons/'+prize[3]+'.png")');
      const largeIcon=['lamoda','apple','tech'].includes(prize[3]) ? prize[3]+'-large' : prize[3];
      card.style.setProperty('--reward-icon', 'url("icons/'+largeIcon+'.png")');
      card.style.setProperty('--size', prize[4]+'px');
    }
    const d = slot-position, a = Math.abs(d);
    const width = 1 - .11*Math.min(a,1) - .066*Math.max(0,a-1);
    const height = 1 - .167*Math.min(a,1) - .083*Math.max(0,a-1);
    card.style.transform = 'translateY('+ (d*(102-6*a)) +'px) scale('+width+','+height+')';
    card.style.opacity = Math.max(0, 1-.4*Math.min(a,1)-.34*Math.max(0,a-1));
    card.style.zIndex = 5-Math.round(a);
  }
}
// Matching Bézier segments keep the base round as the flame grows above the digit.
const levels = [
  'M10 27 C5 27 1 23 1 18 C1 16 1.6 14.2 2.8 12.6 C3.3 11.9 4 11.3 4.7 10.7 C6 9.7 8 9 10 9 C12 9 14 9.7 15.3 10.7 C16 11.3 16.7 11.9 17.2 12.6 C18.4 14.2 19 16 19 18 C19 23 15 27 10 27Z',
  'M10 27 C5 27 1 23 1 18 C1 14.8 2.3 12 4.3 9.4 C4.7 10.4 5.3 11.3 6.1 12 C7 9 9.5 6.9 10.8 4 C13.1 6 15.1 8.4 16.5 10.7 C17.1 11.7 17.6 12.6 18 13.6 C18.7 15.1 19 16.5 19 18 C19 23 15 27 10 27Z',
  'M10 27 C4.7 27 .5 23 .5 17.7 C.5 14.5 1.6 11.8 3.5 9 C4 10.2 4.7 11.1 5.5 11.8 C6 8.3 9 5 10 1.8 C12.5 4.5 14.3 7.9 14.8 11.1 C15.6 10.3 16.2 9.3 16.6 8.1 C18.5 11.1 19.5 14.5 19.5 17.7 C19.5 23 15.3 27 10 27Z'
];
function updateMeter(){
  const badge = $('.level');
  const shape = badge.querySelector('path');
  const previous = shape.getAttribute('d');
  badge.dataset.level = charge;
  const next = levels[Math.min(charge,3)-1];
  shape.setAttribute('d',next);
  badge.querySelector('b').textContent = charge;
  if(phase==='running' && !reduced.matches){
    shape.animate([
      {d:'path("'+previous+'")'},
      {d:'path("'+next+'")'}
    ],{duration:340,easing:'cubic-bezier(.22,.87,.32,1.15)'});
    badge.querySelector('svg').animate([
      {transform:'scale(1.04,.9)'},
      {transform:'scale(.97,1.09)',offset:.45},
      {transform:'none'}
    ],{duration:320,easing:'ease-out'});
  }
  document.querySelectorAll('.bars i').forEach((el,i)=>el.classList.toggle('lit', i<charge));
}
function reset() {
  cancelAnimationFrame(frame); cancelAnimationFrame(confettiFrame); clearTimeout(timer);
  cancelAnimationFrame(lightFrame);
  light.clearRect(0,0,402,874);
  boosts.length = 0;
  stage.getAnimations({subtree:true}).forEach(a=>a.cancel());
  ctx.clearRect(0,0,402,874);
  stage.className=''; phase='ready'; charge=1; pointerAngle=pointerSpeed=0;
  wheel.replaceChildren(...cards); wheel.setAttribute('aria-hidden','true');
  for(const card of cards){
    card.className='card';card.removeAttribute('aria-hidden');card.style.transition='';
    card.querySelectorAll('.buttons,.details').forEach(el=>el.remove());
  }
  spin.hidden=false; spin.disabled=false; spin.textContent='Крутить скорее!';
  $('.pin').style.transform=''; $('.terms').style.opacity=0;
  statusText.textContent=''; draw(0); updateMeter();
}
function sweep(){
  if(reduced.matches) return;
  cancelAnimationFrame(lightFrame);
  const level = charge;
  const power = [.24,.42,.68,1][level-1];
  const start = performance.now();
  const sparks = Array.from({length:level*13}, () => ({
    x: Math.random()*354-177,
    drift: Math.random()*120-60,
    delay: Math.random()*.26,
    travel: 180+Math.random()*630,
    size: .55+Math.random()*1.45
  }));
  function glow(x,y,width,height,color){
    light.save();
    light.translate(x,y);
    light.scale(width,height);
    const gradient = light.createRadialGradient(0,0,0,0,0,1);
    gradient.addColorStop(0,color);
    gradient.addColorStop(.42,'#20fb9740');
    gradient.addColorStop(1,'#00d99a00');
    light.fillStyle = gradient;
    light.fillRect(-1,-1,2,2);
    light.restore();
  }
  function paint(now){
    const t = Math.max(0,(now-start)/1250);
    light.clearRect(0,0,402,874);
    if(t>=1) return;
    light.globalCompositeOperation='lighter';
    light.globalAlpha = power*Math.min(1,t*14)*(1-t)**1.3;
    glow(201,797,490,130+level*32,'#bcffda');
    glow(201,794,390,44,'#efffff');
    for(let i=0;i<level+1;i++){
      const u = (t-i*.036)/.84;
      if(u<0 || u>1) continue;
      const y = 797-985*(1-(1-u)**1.65);
      const tilt = Math.sin(u*7+i*1.6)*Math.min(1,u*8);
      const arc = 34+Math.sin(u*4+i)*31;
      light.globalAlpha = power*Math.min(1,u*14, (1-u)*3)/(1+i*.72);
      glow(201+tilt*94,y+45,370,175,'#56ffa482');
      light.save();
      light.translate(201,y);
      light.rotate(tilt*.24);
      const sheen = light.createLinearGradient(-270,0,270,0);
      sheen.addColorStop(0,'#29eab300');
      sheen.addColorStop(.33,'#44efa8');
      sheen.addColorStop(.56,'#d8fff1');
      sheen.addColorStop(1,'#33ffe500');
      light.strokeStyle=sheen;
      light.beginPath();
      light.moveTo(-315,arc*2);
      light.bezierCurveTo(-125,-arc*1.6,82,arc*.6,315,arc);
      const opacity=light.globalAlpha;
      for(const [width,strength] of [[54,.04],[25,.07],[11,.1],[4,.18],[1.4,.65]]){
        light.lineWidth=width;
        light.globalAlpha=opacity*strength;
        light.stroke();
      }
      light.restore();
    }
    for(const spark of sparks){
      const age=(t-spark.delay)/.71;
      if(age<0 || age>1) continue;
      light.globalAlpha=power*Math.sin(age*Math.PI);
      const x=201+spark.x+spark.drift*age;
      const y=794-spark.travel*age*(2-age);
      glow(x,y,spark.size*2,spark.size*(12-10*age),'#edfffa');
    }
    lightFrame=requestAnimationFrame(paint);
  }
  lightFrame=requestAnimationFrame(paint);
}
function start(){
  phase='running';
  stage.classList.add('running');
  spin.textContent='Раскрутить сильнее';
  sweep();
  const quiet = reduced.matches;
  const startTime = performance.now();
  const acceleration = 1265, cruiseEnd = 2805, braking = 2695;
  const speed = 26 / (cruiseEnd - acceleration/2 + braking/2);
  const integral = x => x*x*x*(1-x/2);
  // Integrate each smooth speed increase so that repeated taps never jump the reel.
  const ramp = 460;
  function distance(time){
    let position = speed*(time<acceleration
      ? acceleration*integral(time/acceleration)
      : time-acceleration/2);
    for(const tap of boosts){
      const age = Math.max(0,time-(tap-startTime));
      position += speed*.16*(age<ramp ? ramp*integral(age/ramp) : age-ramp/2);
    }
    return position;
  }
  let last=startTime, lastSlot=0;
  function tick(now){
    const elapsed = Math.max(0,now-startTime);
    const brakeAt = cruiseEnd + boosts.length*1400;
    const velocity = speed*(1+.16*boosts.length);
    const coast = distance(brakeAt);
    // Choose the closest taxi slot, matching position and velocity at the start of braking.
    const target = coast + velocity*braking/2;
    const slots = quiet ? 1 : 1 + prizes.length*Math.round((target-1)/prizes.length);
    const stopTime = 2*(slots-coast)/velocity;
    const end = quiet ? 1900 + boosts.length*450 : brakeAt + stopTime;
    let pos;
    if(quiet){
      pos = Math.min(1,Math.max(0,(elapsed-end+500)/500));
    }else if(elapsed<brakeAt){
      pos = distance(elapsed);
    }else{
      const remaining = Math.max(0,(end-elapsed)/stopTime);
      pos = slots-velocity*stopTime*integral(remaining);
    }
    draw(pos);
    const slot=Math.floor(pos+.5), dt=Math.min((now-last)/1000,.032);
    if(slot!==lastSlot) pointerSpeed=400;
    pointerSpeed+=(-285*pointerAngle-20*pointerSpeed)*dt;
    pointerAngle+=pointerSpeed*dt;
    $('.pin').style.transform='rotate('+(reduced.matches?0:pointerAngle)+'deg)';
    last=now;lastSlot=slot;
    if(elapsed >= (quiet ? end-500 : brakeAt) && phase==='running'){
      phase='braking';
      spin.disabled=true;
    }
    if(elapsed<end) frame=requestAnimationFrame(tick);
    else {
      $('.pin').style.transform='';
      const winner=cards[slots%7];
      if(reduced.matches) reveal(winner);
      else anticipate(winner);
    }
  }
  frame=requestAnimationFrame(tick);
}
function anticipate(winner){
  const duration = 680;
  const shake = [{transform:'scale(1)'},{transform:'scale(1.035)',offset:.18}];
  for(let step=1; step<=16; step++){
    const t=step/16;
    const amplitude=(step%2 ? 1 : -1)*t*t;
    shake.push({
      offset:.18+t*.72,
      transform:'translate('+amplitude*4+'px,'+Math.sin(step*2)*t*2+'px) rotate('+amplitude*.85+'deg) scale('+(1.035-.082*t)+')'
    });
  }
  shake.push({transform:'scale(1)'});
  winner.animate(shake,{duration});
  winner.animate([
    {boxShadow:'0 0 0 #ffb23200'},
    {boxShadow:'0 0 48px #ffb23272, inset 0 0 20px #ffde8e55',offset:.92},
    {boxShadow:'0 0 85px #ffbc55aa'}
  ],{duration});
  for(const card of cards){
    if(card!==winner) card.animate([{opacity:card.style.opacity},{opacity:0}],{duration,fill:'forwards'});
  }
  timer=setTimeout(()=>reveal(winner),duration);
}
function confetti(){
  const palette=['#ffcb53','#ff879d','#fff4cd','#be9aff','#ff8746','#6ee6c7'];
  const bits=Array.from({length:118},(_,i)=>{
    const spread=Math.random()*2-1;
    const size=8+Math.random()**2*13;
    return {
      x:201+spread*145, y:910+Math.random()*45,
      vx:spread*65+Math.random()*180-90, vy:-850-Math.random()*300,
      size, length:size*(1.15+Math.random()*1.6),
      phase:Math.random()*6.28, spin:3+Math.random()*7,
      delay:Math.random()*.28, color:palette[i%palette.length]
    };
  });
  const began=performance.now();
  function paint(now){
    const elapsed=(now-began)/1000;
    ctx.clearRect(0,0,402,874);
    if(elapsed>3.6) return;
    for(const b of bits){
      const t=elapsed-b.delay;
      if(t<0) continue;
      const angle=b.phase+t*b.spin;
      const x=b.x+b.vx*(1-Math.exp(-t*1.3))/.93+Math.sin(angle)*14;
      const y=b.y+b.vy*t+354*t*t;
      const flip=Math.cos(angle);
      ctx.save();
      ctx.translate(x,y);
      ctx.rotate(b.phase+2*t+Math.sin(angle)*.6);
      ctx.scale(flip,1);
      ctx.globalAlpha=Math.min(1,t*10,Math.max(0,(3.6-elapsed)*2));
      ctx.fillStyle=b.color;
      ctx.beginPath();
      ctx.roundRect(-b.size/2,-b.length/2,b.size,b.length,2);
      ctx.fill();
      ctx.fillStyle=flip<0?'#57214b40':'#ffffff60';
      ctx.fillRect(-b.size/2,-b.length/4,b.size,b.length*.25);
      ctx.restore();
    }
    confettiFrame=requestAnimationFrame(paint);
  }
  confettiFrame=requestAnimationFrame(paint);
}
function reveal(card, reward){
  phase='reward';stage.className='reveal';
  spin.hidden=true;
  wheel.removeAttribute('aria-hidden');statusText.textContent='Ваша награда — '+card.innerText;
  const duration=reduced.matches?1:760;
  for(const other of cards.filter(c=>c!==card)){
    other.setAttribute('aria-hidden','true');
    other.style.opacity=0;
  }
  card.removeAttribute('aria-hidden');card.classList.add('win');
  card.style.zIndex=10;
  const elements=['.value','.name','.token'].map(sel=>card.querySelector(sel));
  const before=elements.map(e=>e.getBoundingClientRect());
  card.classList.add('open');
  card.insertAdjacentHTML('beforeend','<div class="details">Кэшбэк за оплату поездок в такси<br>и чаевые водителям</div><div class="buttons"><button id="again">Крутить ещё</button><button id="claim">Забрать</button></div>');
  if(reward) card.querySelector('.details').textContent=reward;
  // Measure the final pose in local coordinates, then animate each existing layer from its wheel pose.
  const scale=stage.getBoundingClientRect().width/402;
  card.style.transition='none';
  void card.offsetWidth;
  const after=elements.map(e=>e.getBoundingClientRect());
  card.animate(reward ? [
    {transform:"scale(.48)",opacity:0},
    {transform:"scale(1.025)",opacity:1,offset:.74},
    {transform:"none",opacity:1}
  ] : [
    {left:'20px',width:'362px',top:'381px',height:'96px',borderRadius:'30px',color:'#ddd'},
    {left:'16px',width:'370px',top:'292px',height:'324px',borderRadius:'32px',color:'#251f1d'}
  ],{duration,easing:'cubic-bezier(.2,.78,.24,1)'});
  if(!reduced.matches){
    card.animate([
      {boxShadow:'0 0 85px #ffbc55aa',filter:'brightness(1.45)'},
      {boxShadow:'0 0 110px #ffbb4455',filter:'brightness(1.12)',offset:.33},
      {boxShadow:'0 0 0 #ffbb4400',filter:'brightness(1)'}
    ],{duration:900});
  }
  elements.forEach((el,i)=>{
    const a=before[i],b=after[i];
    const dx=reward?0:(a.left+a.width/2-b.left-b.width/2)/scale-4;
    const dy=reward?15:(a.top+a.height/2-b.top-b.height/2)/scale-89;
    const ratio=i===0 ? .5 : .72;
    if(i===2){
      el.animate([
        {transform:'translate('+dx+'px,'+dy+'px) scale('+64/220+')'},
        {transform:'translateY(-31px) rotate(-6deg) scale(1.12)',offset:.48},
        {transform:'translateY(6px) rotate(3deg) scale(.96)',offset:.69},
        {transform:'translateY(-7px) rotate(-1deg) scale(1.03)',offset:.84},
        {transform:'none'}
      ],{duration:reduced.matches ? 1 : 940,easing:'cubic-bezier(.21,.68,.33,1)'});
    }else{
      el.animate([
        {transform:'translate('+dx+'px,'+dy+'px) scale('+ratio+')'},
        {transform:'scale(1.045)',offset:.77},
        {transform:'none'}
      ],{duration,easing:'cubic-bezier(.18,.77,.28,1)'});
    }
  });
  for(const sel of ['.details','.buttons']) card.querySelector(sel).animate([{opacity:0,transform:'translateY(14px)'},{opacity:1,transform:'none'}],{duration:duration*.55,delay:duration*.52,fill:'backwards'});
  $('.terms').style.opacity=1;
  $('.terms').animate([{opacity:0,transform:'translateY(-68px)'},{opacity:1,transform:'translateY(7px)',offset:.73},{transform:'translateY(-2px)',offset:.9},{transform:'none'}],{duration:duration*.85,delay:duration*.62,fill:'backwards'});
  if(!reduced.matches) confetti()
  $('#again').onclick=()=>{reset();start()};
  $('#claim').onclick=()=>{$('#claim').textContent='Получено ✓';$('#claim').disabled=true;statusText.textContent='Награда получена'};
  if(stage.matches(':focus-within')) $('#again').focus({preventScroll:true});
}
spin.onclick=()=>{
  if(phase==='ready') return start();
  if(phase==='running' && charge<4){
    boosts.push(performance.now());
    charge++;updateMeter();sweep();
    statusText.textContent='Сила раскрутки '+charge+' из 4';
    if(charge===4){spin.disabled=true;spin.textContent='Максимальная раскрутка'}
  }
};
$('.reset').onclick=reset;
reset();
