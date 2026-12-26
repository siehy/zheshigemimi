"use strict";
// The illustrations share one coordinate system. The two layers follow the art and the viewport separately.
const Painter = (() => {
  const width = 670, height = 1173;
  const tau = Math.PI * 2;
  const {sin,cos,PI,pow} = Math;
  const slow = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const surface = document.getElementById('life');
  const air = document.getElementById('air');
  const ctx = surface.getContext('2d');
  const fx = air.getContext('2d');
  const limit = value => Math.min(1,Math.max(0,value));
  const ease = value => .5-.5*cos(PI*limit(value));
  let scene = 0, time = 0, epoch = 0, phase = '', progress = 0;
  let flash = 0, lastFrame = 0, particles = [];
  let cloudLayer;
  const colors = ['#ffce54','#f87448','#ffd5a3','#fff3cb','#95c7ac','#fc998a'];
  const points = Array.from({length:76},(_,i)=>({
    x:(i*191.87+35)%width,y:(i*313.97+83)%height,
    size:1+Math.random()*3,drift:Math.random()*tau
  }));
  function resize(){
    for (const canvas of [surface,air]){
      const factor=Math.min(1.6, Math.max(.82,canvas.clientWidth*devicePixelRatio/width));
      canvas.width=Math.round(width*factor);
      canvas.height=Math.round(height*factor);
      canvas.getContext('2d').setTransform(canvas.width/width,0,0,canvas.height/height,0,0);
    }
    paint();
  }
  function path(d,fill,line,thickness=1){
    const p = new Path2D(d);
    if(fill){ctx.fillStyle=fill;ctx.fill(p)}
    if(line){ctx.strokeStyle=line;ctx.lineWidth=thickness;ctx.stroke(p)}
  }
  function circle(x,y,r,color){
    ctx.fillStyle=color;
    ctx.beginPath();ctx.arc(x,y,r,0,tau);ctx.fill();
  }
  function glow(x,y,r,color='#ffd982',alpha=.7){
    const gradient=ctx.createRadialGradient(x,y,0,x,y,r);
    gradient.addColorStop(0,color);
    gradient.addColorStop(1,color+'00');
    ctx.save();ctx.globalAlpha*=alpha;
    ctx.fillStyle=gradient;
    ctx.fillRect(x-r,y-r,r*2,r*2);
    ctx.restore();
  }
  function impact(x,y,count=30,firework=false){
    if(slow)return;
    if(firework) flash=.13;
    for(let i=0;i<count;i++){
      const angle=tau*i/count;
      const speed=(firework?156:95)*(1+Math.random());
      particles.push({x,y,vx:speed*cos(angle),vy:speed*sin(angle)-(firework?5:164),
        color:colors[i%colors.length],age:0,life:1.2+Math.random()*.75,
        rotation:angle,firework,size:1.4+Math.random()*3});
    }
  }
  function fireworks(){
    impact(318,199,78,true);
    impact(110,348,43,true);
    impact(549,342,49,true);
  }
  function effects(dt){
    fx.clearRect(0,0,width,height);
    if(flash>0){
      fx.fillStyle='rgba(255,238,167,'+flash+')';
      fx.fillRect(0,0,width,height);
      flash=Math.max(0,flash-dt*.48);
    }
    for(const p of particles){
      p.age+=dt;
      const damping=p.firework?1.32:.45;
      p.vx*=Math.exp(-dt*damping);
      p.vy=p.vy*Math.exp(-dt*damping)+dt*(p.firework?166:411);
      p.x+=p.vx*dt;p.y+=p.vy*dt;
      fx.save();fx.translate(p.x,p.y);
      fx.globalAlpha=limit((p.life-p.age)*1.6);
      fx.fillStyle=p.color;
      if(p.firework){
        fx.rotate(Math.atan2(p.vy,p.vx));
        fx.fillRect(-Math.max(2,Math.hypot(p.vx,p.vy)*.065),0,3+Math.hypot(p.vx,p.vy)*.065,p.size*.71);
        fx.fillStyle='#fffbd4';fx.fillRect(0,0,2.7,2.7);
      }else{
        fx.rotate(p.rotation+p.age*4);fx.scale(sin(p.rotation+p.age*6),1);
        fx.fillRect(-p.size,-p.size*2,p.size*2,p.size*4);
      }
      fx.restore();
    }
    particles=particles.filter(p=>p.age<p.life);
  }
  function dust(){
    ctx.save();
    for(const p of points){
      const y=(height+p.y-(time*9)%height)%height;
      ctx.globalAlpha=.11+.49*pow(sin(time+p.drift),2);
      circle(p.x+14*sin(time*.66+p.drift),y,p.size*.68,'#ffefb4');
    }
    ctx.restore();
  }
  function night(){
    for(const p of points){
      const a=.5+.5*sin(time*1.7+p.drift);
      ctx.save();ctx.globalAlpha=.3+.65*a;
      ctx.translate(66+p.x*.8,p.y*.27);
      ctx.scale(.35+a*.78,.35+a*.78);
      path('M0 -6 Q1 -1 4 0 Q1 1 0 6 Q-1 1 -4 0 Q-1 -1 0 -6','#fff8c9');
      ctx.restore();
    }
    const pass=(time+1)%10;
    if(pass<1.2){
      const t=pass/1.2;
      ctx.save();ctx.globalAlpha=sin(PI*t);
      ctx.translate(604-411*t,57+197*t);
      const light=ctx.createLinearGradient(0,0,109,-53);
      light.addColorStop(0,'#fff4be');light.addColorStop(1,'#fff6cc00');
      path('M0 0 L109 -54L1 3Z',light);
      circle(0,0,2.5,'#fffde6');ctx.restore();
    }
  }
  function blink(cat){
    const beat=time%7.6;
    const closing=phase==='pet'?limit(Math.min(progress*4,(1-progress)*5)):
      Math.max(0,1-Math.abs(beat-2.16)*5.6,1-Math.abs(beat-6.34)*6.3);
    if(closing<.01)return;
    const eyes=cat?[[261,459,42,37],[412,459,41,36]]:[[270,564,39,35],[403,561,38,35]];
    for(const [x,y,rx,ry] of eyes){
      ctx.save();ctx.translate(x,y);
      const edge=-ry*1.2+closing*ry*1.48;
      const color=ctx.createLinearGradient(0,-ry*1.35,0,ry*1.3);
      color.addColorStop(0,'#edac61');color.addColorStop(.5,'#ffc979');color.addColorStop(1,'#ffde9f');
      ctx.beginPath();ctx.ellipse(0,0,rx*1.19,ry*1.16,0,0,tau);ctx.clip();
      ctx.fillStyle=color;
      ctx.fillRect(-rx*1.22,-ry*1.25,rx*2.44,ry*1.25+edge);
      ctx.fillRect(-rx*1.22,ry*1.23-.98*ry*closing,rx*2.44,ry*closing);
      ctx.strokeStyle='#5d301b';ctx.lineWidth=5;ctx.lineCap='round';
      ctx.beginPath();ctx.moveTo(-rx,edge+3);
      ctx.quadraticCurveTo(0,edge-17,rx,edge+3);ctx.stroke();ctx.restore();
    }
  }
  function leaf(x,y,angle,size,color){
    ctx.save();ctx.translate(x,y);ctx.rotate(angle);ctx.scale(size,size*(.6+.42*cos(angle)));
    path('M-28 0Q-6 -21 28 0Q3 23 -28 0',color,'#82350966',1.2);
    path('M-34 0Q-10 4 20 0',null,'#99501d',1.4);
    ctx.restore();
  }
  function gust(){
    for(let i=0;i<21;i++){
      const a=i*tau/21+time*.45;
      const drift=((time*84+i*142.9)%857)-96;
      const blend=phase==='hug'?ease(progress*2.2)*ease((1-progress)*6):0;
      const x=(1-blend)*drift+blend*(335+208*pow(sin(a),3));
      const y=(1-blend)*(165+(i*183.5)%927+54*sin(time+i))+
        blend*(557-12*(13*cos(a)-5*cos(a*2)-2*cos(a*3)-cos(a*4)));
      leaf(x,y,a*3.2, .57+(i%5)*.11,['#f2a11d','#c85025','#ffd25b','#ad9f48'][i%4]);
    }
  }
  function flame(x,y,size=1){
    ctx.save();ctx.translate(x,y);ctx.scale(size,size);
    const blow=phase==='blow'?ease(progress):0;
    ctx.scale(1-blow*.56,1-blow*.96);
    ctx.rotate(.053*sin(time*7)-.062*cos(time*4)-.93*blow);
    glow(0,-32,154+sin(time*9)*4,'#ffae37',.72);
    glow(0,-24,60,'#fff18a',.91);
    const top=-72+6*sin(time*8);
    const bend=6*sin(time*4.8);
    ctx.beginPath();ctx.moveTo(0,2);
    ctx.bezierCurveTo(-32,-4,-8,-39,bend,top);
    ctx.bezierCurveTo(6+bend,-46,32,-4,0,2);
    ctx.fillStyle='#ffad16';ctx.fill();
    path('M0 1 Q-23 -9 0 -52 Q24 -9 0 1','#fff998');
    path('M0 1 Q-13 -6 0 -30 Q12 -5 0 1','#fffefa');ctx.restore();
  }
  function cake(){
    if(scene===2){
      const halo=ctx.createRadialGradient(378,365,12,378,365,700);
      halo.addColorStop(0,'#52151500');halo.addColorStop(1,'#140920b5');
      ctx.fillStyle=halo;ctx.fillRect(0,0,width,height);
      flame(378,382);
    }else{
      const age=time-epoch;
      if(age<2.6){
        ctx.save();ctx.globalAlpha=limit(1-age/2.6);
        ctx.strokeStyle='#fff5d8';ctx.lineWidth=4;
        ctx.beginPath();ctx.moveTo(378,376);
        ctx.bezierCurveTo(338+32*sin(age*3),340,436,302,370,265-age*25);ctx.stroke();ctx.restore();
      }
      for(const [x,y] of [[221,68],[286,94],[358,114],[423,104],[480,83],[563,60]])glow(x,y,48,'#fff1a1',.57+.25*sin(time+x));
    }
  }
  function drawWhisker(){
    const p=phase==='pet'?ease((progress-.18)*1.7):scene===5?1:0;
    if(!p)return;
    ctx.save();ctx.translate(324,838-86*p);ctx.scale(p,p);ctx.rotate(-.1*p);
    ctx.shadowColor='#571f0c99';ctx.shadowBlur=6;ctx.shadowOffsetY=3;
    path('M-112 28C-62 -5 52 17 109 -35',null,'#fffbe7',4);
    path('M0 1Q-21 17 -29 32M0 1L24 33M0 1C-55 17 -33 -48 0 1C39 -43 53 16 0 1',null,'#c12518',7);
    circle(0,1,7,'#e74322');ctx.restore();
  }
  function shade(){
    ctx.save();
    ctx.globalAlpha=.06+.047*sin(time*1.2);
    ctx.translate(31*sin(time*.64),12*cos(time*.72));
    ctx.rotate(-.35);
    ctx.fillStyle='#fffdc0';
    for(let i=0;i<12;i++)ctx.fillRect(-465+i*91,0,18+(i%3)*20,1600);
    ctx.restore();
  }
  function windowBreeze(){
    const sway=sin(time*1.12)*15+cos(time*1.87)*6;
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(-3,-1);
    ctx.lineTo(109,-1);
    ctx.bezierCurveTo(34,129,19,235,87+sway,327);
    ctx.bezierCurveTo(151+sway,410,82+sway,459,26,465);
    ctx.lineTo(-3,510);
    const fabric=ctx.createLinearGradient(8,0,91+sway,0);
    fabric.addColorStop(0,'#fff8e515');
    fabric.addColorStop(.46,'#fffff64d');
    fabric.addColorStop(.67,'#eec19922');
    fabric.addColorStop(1,'#fffee762');
    ctx.fillStyle=fabric;ctx.fill();
    ctx.strokeStyle='#fff9d778';ctx.lineWidth=2;ctx.stroke();
    ctx.restore();
    const flight=(time+3)%19;
    if(flight<8){
      for(let i=0;i<3;i++){
        const x=720-108*flight+34*i;
        if(x<108)continue;
        const y=263+18*sin(time*.7)+9*i;
        const wing=sin(time*9+i*1.7)*6;
        ctx.save();ctx.translate(x,y);ctx.scale(1-i*.12,1-i*.12);
        ctx.strokeStyle='#34486caa';ctx.lineWidth=1.9;
        ctx.beginPath();ctx.moveTo(-12,wing);ctx.quadraticCurveTo(-3,-3,0,2);
        ctx.quadraticCurveTo(4,-3,13,wing-3);ctx.stroke();ctx.restore();
      }
    }
    const fall=time%12;
    if(fall<7){
      leaf(596-73*fall+16*cos(fall*2),80+54*fall,fall*1.75,.4,'#adc65d');
    }
  }
  function sleeping(){
    // Steam-like little breaths lift away from the kitten's nose.
    const cycle=(time%4.4)/4.4;
    if(cycle>.68)return;
    ctx.save();ctx.translate(346-cycle*44,690-41*cycle);
    ctx.scale(.55+cycle,.55+cycle);
    ctx.globalAlpha=.76*sin(cycle*PI/.68);
    path('M0 5Q-14 -3 -6 -8Q-2 -10 0 -6Q6 -12 8 -5Q10 -1 0 5','#ffe9b5');
    ctx.restore();
  }
  function curtain(open){
    for(let i=0;i<2;i++){
      ctx.save();
      if(i){ctx.translate(width,0);ctx.scale(-1,1)}
      const span=350*(1-open)+18;
      ctx.beginPath();ctx.moveTo(-10,-4);ctx.lineTo(span,-4);
      for(let y=0;y<=height+13;y+=8)ctx.lineTo(span+sin(time+y*.004)*9-open*54*sin(y/374),y);
      ctx.lineTo(-12,height+20);ctx.closePath();ctx.clip();
      ctx.fillStyle='#edd7ad';ctx.fillRect(0,0,385,height);
      const folds=8;
      for(let j=0;j<folds;j++){
        const w=span/folds, x=j*w;
        const tone=ctx.createLinearGradient(x,0,x+w,0);
        tone.addColorStop(0,'#b68f70');tone.addColorStop(.32,'#ffe7bd');tone.addColorStop(.55,'#fff4db');tone.addColorStop(1,'#b68f70');
        ctx.fillStyle=tone;
        ctx.fillRect(x,0,w+1,height);
      }
      ctx.fillStyle='#fffbed78';ctx.fillRect(0,0,390,height);
      for(let j=0;j<13;j++){
        ctx.save();ctx.translate(span-23,j*98+36);
        for(let k=0;k<6;k++){
          ctx.rotate(PI/3);ctx.beginPath();ctx.ellipse(0,-11,3.8,9,0,0,tau);
          ctx.fillStyle='#fffcddaa';ctx.fill();
        }
        ctx.restore();
      }
      ctx.restore();
    }
    ctx.fillStyle='rgba(52,25,41,'+(.21*(1-open))+')';ctx.fillRect(0,0,width,height);
  }
  function clouds(){
    const p=phase==='cloud'?ease(progress):0;
    if(!cloudLayer){
      cloudLayer=document.createElement('canvas');
      cloudLayer.width=540;cloudLayer.height=460;
      const paint=cloudLayer.getContext('2d');
      for(let k=0;k<43;k++){
        const x=48+(k*127.5)%364,y=220+sin(k*37)*79;
        const puff=paint.createRadialGradient(x,y,0,x,y,125);
        puff.addColorStop(0,'#fffdf6');puff.addColorStop(.38,'#fff6e8ed');
        puff.addColorStop(.73,'#fffaef8a');puff.addColorStop(1,'#fff7ed00');
        paint.fillStyle=puff;paint.fillRect(x-125,y-125,250,250);
      }
    }
    for(let d=0;d<2;d++){
      ctx.save();ctx.translate(d?695+p*466:-35-p*466,270+45*d+sin(time+d)*9);if(d)ctx.scale(-1,1);
      ctx.drawImage(cloudLayer,-44,-220);
      ctx.restore();
    }
  }
  function envelope(open){
    const flapAngle=Math.cos(open*PI);
    ctx.save();
    ctx.translate(344,741);
    path('M-251 0H239L1 171Z','#b88158');
    ctx.save();ctx.scale(1,flapAngle);
    const cardColor=ctx.createLinearGradient(0,0,0,160);
    cardColor.addColorStop(0,'#fff1d2');cardColor.addColorStop(1,'#f4c283');
    path('M-253 0L240 0Q200 117 0 148Q-211 93 -253 0',cardColor,'#c38449',2);
    ctx.restore();
    if(open>.5){
      const rise=(open-.5)*2;
      ctx.save();ctx.translate(0,-rise*267);
      path('M-210 0H210V268H-210Z','#fff4d5','#c89968',2);
      path('M-198 12H198V256H-198Z',null,'#d5a86a',2);
      ctx.translate(0,109);path('M0 29C-91 -22 -21 -52 0 -19C21 -52 91 -22 0 29','#c53925');
      ctx.restore();
      path('M-270 0L0 151 245 0 265 223H-275Z','#ffeac4','#dba56a',2);
      path('M-275 222L0 98L265 222','#fff1d6','#dba56a',2);
    }
    ctx.restore();
  }
  function bag(){
    const p=phase==='bag'?ease(progress):scene>=17?1:0;
    if(p<1){
      ctx.save();ctx.globalAlpha=limit((1-p)*2.7);
      ctx.translate(0,405);ctx.scale(1,cos(p*PI));
      const leather=ctx.createLinearGradient(0,0,0,340);
      leather.addColorStop(0,'#ab5124');leather.addColorStop(.17,'#d78241');leather.addColorStop(1,'#923e1d');
      ctx.shadowBlur=10;ctx.shadowColor='#3d120dbb';ctx.shadowOffsetY=10;
      path('M96 7Q335 -59 568 7L555 205Q547 305 344 330Q135 313 109 214Z',leather,'#57210d',4);
      ctx.shadowBlur=0;ctx.shadowOffsetY=0;
      ctx.setLineDash([5,6]);path('M108 15Q348 -49 556 15L543 201Q534 289 344 318Q147 307 121 209Z',null,'#ffd399',2);
      ctx.setLineDash([]);path('M310 -8H379V326Q344 368 310 326Z','#ae5123','#742709',3);
      circle(345,310,20,'#733619');circle(345,308,17,'#ffc34f');circle(341,303,7,'#fff08a');ctx.restore();
    }
    if(p>.62&&scene<=17)glow(338,599,94,'#ffdc77',.35+.16*sin(time*3));
  }
  function paint(){
    ctx.clearRect(0,0,width,height);
    if(scene<2){
      windowBreeze();
      blink(false);
      if(phase==='open')envelope(ease(progress));
      if(!scene)glow(345,859,106,'#ffca4d',.18+.14*sin(time*2));
    }
    if(scene===2||scene===3)cake();
    if(scene===4||scene===5){blink(true);drawWhisker()}
    if(scene===6)clouds();
    if(scene===9)curtain(phase==='drape'?ease(progress):0);
    if(scene===10||scene===11)glow(117,225,471,'#ffe688',.4+.11*sin(time));
    if(scene===12||scene===13)gust();
    if(scene===14||scene===15||scene===21)night();
    if(scene>=16&&scene<21)bag();
    if(scene===21){
      sleeping();
      glow(152,653,92,'#ffbe23',.58+.15*sin(time*6));
      for(const [x,y] of [[191,461],[240,472],[306,479],[369,482],[443,462],[173,97]])glow(x,y,33,'#ffdb65',.53+.23*sin(time*2+x));
    }
    if(scene<12&&scene!==9){shade();dust()}
  }
  function loop(now){
    requestAnimationFrame(loop);
    if(now-lastFrame<32||document.hidden)return;
    const dt=Math.min(.067,(now-lastFrame)/1000);
    lastFrame=now;
    if(!slow)time+=dt;
    if(!slow||phase)paint();
    if(scene===21&&!slow&&Math.floor((time-epoch)/5.3)!==Math.floor((time-epoch-dt)/5.3)&&time-epoch>1){
      impact(120+Math.random()*420,165+Math.random()*137,55,true);
    }
    if(particles.length||flash)effects(dt);
    else if(dirty){fx.clearRect(0,0,width,height);dirty=false}
    if(particles.length)dirty=true;
  }
  let dirty=false;
  function set(n){
    scene=n;epoch=time;phase='';progress=0;
    paint();
  }
  function move(name,duration){
    phase=name;
    const start=performance.now();
    return new Promise(finish=>{
      function advance(now){
        progress=slow?1:limit((now-start)/duration);
        if(progress<1)requestAnimationFrame(advance);
        else{paint();finish()}
      }
      requestAnimationFrame(advance);
    });
  }
  window.addEventListener('resize',resize);
  resize();
  requestAnimationFrame(loop);
  return {set,move,impact,fireworks,slow};
})();

