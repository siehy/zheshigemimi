"use strict";
(() => {
  const get=id=>document.getElementById(id);
  const stage=get('stage'), art=get('art'), title=get('title'), note=get('letter');
  const go=get('go'), touch=get('touch'), veil=get('wipe');
  const text={
    1:'今天，有人偷偷为你准备了一场生日惊喜。\n\n先收下一个愿望，再慢慢拆开礼物吧。',
    5:'今天趁你不在家的时候，\n我偷偷掉了一根胡须。\n听说猫咪的胡须可以带来好运，\n所以我特地挑了一根最长的送给你。\n本来还想送你一根猫条的。\n但是我没忍住，吃掉了。',
    8:'今天早上，我起了个大早。\n从好多好多朵云里面，挑了一朵最漂亮的，放在了你出门就能看见的地方。\n后来风把它吹散了。\n还好，我提前给你拍了张照片。',
    11:'今天下午，我从你家的窗户偷偷溜了进去。\n在你的被子上躺了好久好久，\n还顺便给枕头也晒了个太阳。\n等你晚上钻进被窝的时候，\n就能收到我的礼物啦。',
    13:'今天在路上遇见你的时候，\n我偷偷抱了你一下。\n好像还把你的头发弄乱了。\n对不起呀。\n因为实在是太喜欢你了。',
    15:'今天轮到我值夜班。\n听说今天是你的生日，\n我特地把自己擦得亮了一点。\n还拜托附近的几颗星星，\n今晚一起给你亮灯。',
    18:'元宝送了胡须，我也准备了一份。\n她的那份可以收藏，我的这份快去花掉。\n生日快乐呀！',
    20:'元宝还有一句话想说……\n买好吃的记得分我一口。'
  };
  const pages=[
    ['morning','致今天的寿星','拆开信封'],
    ['morning','亲爱的寿星','收下愿望'],
    ['cake','许个愿吧','吹灭蜡烛','闭上眼睛，许一个只属于自己的愿望。'],
    ['cake','生日快乐','去拆礼物','愿望已经被好好收起来了。'],
    ['cat','谁在等你呀？','摸摸元宝'],
    ['cat','一根幸运的胡须','收下胡须','','元宝'],
    ['sky','云朵藏在哪儿？','拨开云朵'],
    ['sky','','按下快门'],
    ['sky','一朵云的照片','收下拍立得','','天空'],
    ['sun','窗帘后面是谁','拉开窗帘'],
    ['sun','','看看礼物'],
    ['sun','一床暖被子','收下这份暖意','','太阳'],
    ['wind','听，树叶在响','碰一碰树叶'],
    ['wind','一个偷偷的拥抱','回一个拥抱','','风'],
    ['moon','今晚谁值夜班？','点亮星星'],
    ['moon','一盏夜灯','回家看看','','月亮'],
    ['bag','还有一份秘密','打开包包'],
    ['bag','一封给你的信','取出小信封','咦？今天包里好像多了一样东西。'],
    ['bag','','看看礼物','','滢滢'],
    ['bag','这一次，送给你','拆开红包'],
    ['bag','','收好礼物'],
    ['goodnight','生日快乐','保存纪念海报','—— 滢滢和元宝']
  ];
  const endings=[5,8,11,13,15,18];
  const scenes={
    morning:'窗前的元宝用两只爪子按住了一封信',
    cake:'桌上放着一个草莓鲜奶油蛋糕',
    cat:'戴向日葵头套的元宝守着紫色小盒子',
    sky:'一朵爱心形状的云飘过山坡小镇',
    sun:'一束金色阳光照在柔软的格子被上',
    wind:'金色树叶掠过黄昏的面包店',
    moon:'弯月下的小镇亮起了灯',
    bag:'木椅上一只棕色的包包',
    goodnight:'熟睡的元宝身边有生日蛋糕、云朵照片和打蝴蝶结的胡须'
  };
  const source=key=>window.embeddedPictures?.[key]||'images/'+key+'.jpg';
  const loaded=new Map();
  function load(key){
    if(loaded.has(key))return loaded.get(key);
    const job=new Promise((resolve,reject)=>{
      const image=new Image();
      image.onload=()=>resolve(image);
      image.onerror=()=>{loaded.delete(key);reject(new Error(key))};
      image.src=source(key);
    });
    loaded.set(key,job);
    return job;
  }
  function preload(n){
    const next=pages.slice(n+1).find(entry=>entry[0]!==pages[n][0]);
    if(next)load(next[0]).catch(()=>{});
  }
  const wait=ms=>new Promise(resolve=>setTimeout(resolve,Painter.slow?0:ms));
  async function animate(element,frames,ms,options={}){
    if(Painter.slow||!element.animate)return;
    const animation=element.animate(frames,{duration:ms,easing:'cubic-bezier(.3,.09,.16,1)',...options});
    await animation.finished.catch(()=>{});
  }
  const lit=new Set();
  const positions=[[33,14],[70,23],[47,30]];
  let index=0, busy=false, revisiting=false, lastControl=null;
  function heading(label){
    title.hidden=!label;
    title.setAttribute('aria-label',label);
    title.textContent=label;
    if(!label||![...label].every(c=>window.brush[c]))return;
    const strokes=[...label].map((c,i)=>{
      const degrees=[-4,2,-1,4,-2,2,3,-3][i%8];
      return '<path transform="translate('+(i*249+14)+' '+(i%2?11:17)+') rotate('+degrees+' 128 128)" d="'+window.brush[c]+'"/>';
    });
    const span=Math.min(85,label.length*11.55);
    title.style.setProperty('--span',span+'%');
    title.innerHTML='<svg aria-hidden="true" viewBox="0 0 '+(249*label.length+35)+' 286" fill="currentColor" stroke="currentColor" stroke-width="6" stroke-linejoin="round">'+strokes.join('')+'</svg>';
  }
  function buildStars(){
    const holder=get('stars');
    holder.replaceChildren();lit.clear();
    if(index!==14)return;
    positions.forEach(([x,y],i)=>{
      const star=document.createElement('button');
      star.style.left=x+'%';star.style.top=y+'%';
      star.setAttribute('aria-label','点亮第'+(i+1)+'颗星星');
      star.textContent='✧';
      star.onclick=()=>advance(i);
      holder.append(star);
    });
  }
  function display(n){
    index=n;
    const [key,label,action,caption='',sign='']=pages[n];
    if(n===21)revisiting=false;
    stage.dataset.scene=key;
    stage.dataset.step=n;
    if(art.getAttribute('src')!==source(key)){
      art.src=source(key);
      get('ambient').style.backgroundImage='url("'+source(key)+'")';
    }
    art.alt=scenes[key];
    get('heading').classList.toggle('notice',n===1);
    get('date').hidden=n!==0;
    heading(label);
    get('sub').textContent=caption;
    const giving=n===20 && BirthdayGift.available;
    note.hidden=giving||!text[n];
    note.classList.toggle('special',n===18||n===20);
    get('message').textContent=text[n]||'';
    get('signature').textContent=sign?'—— '+sign:'';
    BirthdayGift.show(giving,source('cat'));
    note.scrollTop=0;
    get('photo').hidden=n!==8;
    if(n===8)get('photo').firstElementChild.src=source('sky');
    get('packet').hidden=n!==19;
    get('lavender').hidden=n!==17;
    get('back').hidden=n===0;
    get('back').setAttribute('aria-label',revisiting?'回到夜晚':'上一幕');
    get('again').hidden=n!==21;
    go.textContent=revisiting?'回到夜晚':action;
    touch.disabled=n===21||n===20||!!text[n];
    touch.setAttribute('aria-label',action);
    get('announce').textContent=giving?'滢滢送来的零花钱。请填入口令的后六位数字。':
      [label,caption,text[n],go.textContent].filter(Boolean).join('。');
    Painter.set(n);
    buildStars();
    preload(n);
    AudioStory.scene(n);
    if(!note.hidden)animate(note,[{opacity:0,transform:'translateY(38%) rotate(8deg)'},{opacity:1,transform:'translateY(0) rotate(-1deg)'}],620);
    if(n===8)animate(get('photo'),[{opacity:0,transform:'translateY(-50%) rotate(9deg)'},{opacity:1,transform:'rotate(-7deg)'}],820);
    if(n===19)animate(get('packet'),[{opacity:0,transform:'translateY(65%) scale(.4)'},{opacity:1,transform:'rotate(-6deg)'}],600);
    if(n===21||n===3)Painter.fireworks();
    animate(get('heading'),[{opacity:0,transform:'translateY(-11px)'},{opacity:1,transform:'translateY(0)'}],n===21?1500:620);
    animate(go,[{opacity:0,transform:'translateY(9px)'},{opacity:1,transform:'translateY(0)'}],440);
  }
  async function transition(n){
    const [key]=pages[n];
    const different=key!==pages[index][0];
    await load(key);
    if(different&&index===13&&n===14&&!Painter.slow){
      const day=art.cloneNode(false);
      day.removeAttribute('id');
      day.className='sunset';
      get('world').insertBefore(day,get('life'));
      display(n);
      await animate(day,[{opacity:1},{opacity:.76,filter:'saturate(1.24) brightness(.84)'},{opacity:0}],2150);
      day.remove();
    }else if(different){
      veil.style.background=n>=14?'#172548':'radial-gradient(#fffce7,#ffd087)';
      veil.hidden=false;
      await animate(veil,[{opacity:0},{opacity:1}],325);
      display(n);
      await animate(veil,[{opacity:1},{opacity:0}],505);
      veil.hidden=true;
    }else{
      if(!note.hidden)await animate(note,[{opacity:1},{opacity:0,transform:'translateY(10%)'}],195);
      display(n);
    }
  }
  async function light(which){
    const i=which??positions.findIndex((_,i)=>!lit.has(i));
    if(i<0||lit.has(i))return;
    lit.add(i);
    const star=get('stars').children[i];
    star.textContent='★';star.classList.add('lit');star.disabled=true;
    AudioStory.effect('star');
    Painter.impact(positions[i][0]*6.7,positions[i][1]*11.73,18,true);
    go.textContent='点亮星星  '+lit.size+' / 3';
    if(lit.size===3){
      await wait(760);
      await transition(15);
    }
  }
  async function action(star){
    if(revisiting)return transition(21);
    switch(index){
      case 0:
        AudioStory.effect('paper');
        await Painter.move('open',930);
        await wait(170);break;
      case 2:
        AudioStory.effect('puff');
        await Painter.move('blow',510);
        Painter.set(3);
        await wait(570);
        break;
      case 4:
        AudioStory.effect('purr');
        await Painter.move('pet',1340);
        Painter.impact(322,736,18);
        await wait(620);break;
      case 6:
        AudioStory.effect('wind');await Painter.move('cloud',1240);break;
      case 7:
        AudioStory.effect('camera');
        veil.style.background='#fff';veil.hidden=false;
        await animate(veil,[{opacity:0},{opacity:.95,offset:.19},{opacity:0}],390);
        veil.hidden=true;break;
      case 9:
        AudioStory.effect('wind');await Painter.move('drape',1450);break;
      case 12:
        AudioStory.effect('wind');await Painter.move('hug',2570);break;
      case 14:return light(star);
      case 16:
        AudioStory.effect('clasp');await Painter.move('bag',1040);break;
      case 17:
        AudioStory.effect('paper');
        await animate(get('lavender'),[{transform:'rotate(-5deg)'},{transform:'rotate(2deg) translateY(-10%) scale(1.23)',opacity:0}],530);break;
      case 19:
        AudioStory.effect('paper');
        Painter.impact(335,526,33);
        await animate(get('packet'),[{transform:'rotate(-6deg)'},{transform:'translateY(28%) rotate(2deg)',opacity:0}],520);break;
      case 21:return savePoster();
    }
    await transition(index+1);
  }
  async function run(task){
    if(busy)return;
    busy=true;
    try{
      AudioStory.unlock();
      await task();
    }catch(error){
      console.error(error);
      veil.hidden=true;
      Painter.set(index);
      go.textContent=index===21?'重新生成海报':'重新加载这一幕';
      get('announce').textContent=go.textContent;
    }finally{busy=false}
  }
  function advance(star){return run(()=>action(star))}
  go.onclick=touch.onclick=()=>advance();
  get('back').onclick=()=>run(()=>transition(revisiting?21:Math.max(0,index-1)));
  get('replay').onclick=()=>run(()=>transition(0));
  function dialog(id){
    lastControl=document.activeElement;
    for(const name of ['album','poster','prepare'])get(name).hidden=id!==name;
    get('dialog').hidden=false;stage.inert=true;get('close').focus();
  }
  function close(){
    get('dialog').hidden=true;stage.inert=false;
    if(location.hash==='#prepare')location.hash='';
    lastControl?.focus?.({preventScroll:true});
  }
  get('close').onclick=close;
  get('dialog').onclick=e=>{if(e.target===get('dialog'))close()};
  document.addEventListener('keydown',e=>{
    if(!get('dialog').hidden){
      if(e.key==='Escape')close();
      return;
    }
    if(e.repeat||e.target===get('tail')||e.target===get('manual'))return;
    if(e.key==='ArrowRight')advance();
    if(e.key==='ArrowLeft'&&index>0)get('back').click();
  });
  get('review').onclick=()=>{
    const gallery=get('memories');
    gallery.replaceChildren();
    const chapters=BirthdayGift.available?[...endings,20]:endings;
    for(const n of chapters){
      const button=document.createElement('button');
      const thumb=new Image();
      thumb.src=source(pages[n][0]);thumb.alt='';
      button.append(thumb,n===20?'再看口令':n===18?'滢滢的卡片':pages[n][1]);
      button.onclick=()=>{
        close();revisiting=true;
        run(()=>transition(n));
      };
      gallery.append(button);
    }
    dialog('album');
  };
  let posterURL;
  async function savePoster(){
    if(!posterURL){
      const picture=await load('goodnight');
      const canvas=document.createElement('canvas');
      canvas.width=1080;canvas.height=1920;
      const g=canvas.getContext('2d');
      g.drawImage(picture,0,0,1080,1920);
      g.save();g.fillStyle='#fff2c2';g.strokeStyle='#fff2c2';
      g.lineJoin='round';g.lineWidth=7;
      g.translate(195,193);g.scale(.68,.68);
      for(const c of '生日快乐'){
        const glyph=new Path2D(window.brush[c]);g.fill(glyph);g.stroke(glyph);g.translate(254,0);
      }
      g.restore();
      g.fillStyle='#fff2ca';g.textAlign='center';
      g.font='bold 53px KaiTi, "Kaiti SC", serif';
      g.fillText('—— 滢滢和元宝',537,431);
      g.font='bold 36px serif';g.fillText('1 月 8 日',540,1818);
      posterURL=canvas.toDataURL('image/jpeg',.95);
    }
    get('print').src=posterURL;get('download').href=posterURL;
    dialog('poster');
  }
  function invitationChanged(){
    if(location.hash==='#prepare'&&/^https?:$/.test(location.protocol))dialog('prepare');
    else if(!get('dialog').hidden && !get('prepare').hidden)close();
    if(index===20)display(20);
  }
  window.addEventListener('hashchange',invitationChanged);
  invitationChanged();
  display(0);
})();
