"use strict";
const AudioStory = (()=>{
  const sound = document.getElementById('sound');
  const musicFile = 'audio/town.mp3';
  let audioContext, track, musicGain, effectsGain;
  let enabled = true, retry = false, pending = false;
  let level = 0, target = 0, fadeId = 0, sceneVolume = .56;

  function update(){
    sound.title=retry?'重新播放音乐':enabled?'关闭声音':'开启声音';
    sound.setAttribute('aria-label',sound.title);
    sound.setAttribute('aria-pressed',String(enabled && !retry));
  }
  function context(){
    if(!enabled)return;
    const Context=window.AudioContext||window.webkitAudioContext;
    if(!Context)return;
    try{
      if(!audioContext){
        audioContext=new Context();
        effectsGain=audioContext.createGain();
        effectsGain.connect(audioContext.destination);
      }
      if(audioContext.state!=='running')audioContext.resume().catch(()=>{});
      return audioContext;
    }catch{return null}
  }
  function setLevel(value){
    level=value;
    if(musicGain)musicGain.gain.value=value;
    else track.volume=value;
  }
  function fade(to,ms){
    if(!track || target===to)return;
    target=to;
    const id=++fadeId, start=performance.now(), from=level;
    function step(now){
      if(id!==fadeId)return;
      const t=Math.min(1,Math.max(0,(now-start)/ms));
      setLevel(from+(to-from)*t*t*(3-2*t));
      if(t<1)requestAnimationFrame(step);
      else if(!enabled)track.pause();
    }
    requestAnimationFrame(step);
  }
  function prepare(ac){
    track=new Audio();
    track.loop=true;
    track.preload='auto';
    track.volume=0;
    // Some phones lock the media element volume to the system volume.
    if(track.volume!==0 && ac && (location.protocol!=='file:' || musicFile.startsWith('data:'))){
      try{
        const node=ac.createGain();
        node.gain.value=0;
        node.connect(ac.destination);
        ac.createMediaElementSource(track).connect(node);
        musicGain=node;
      }catch{ /* Native playback still works without per-track volume. */ }
    }
    track.src=musicFile;
  }
  function failed(){
    pending=false;
    retry=enabled;
    update();
  }
  function started(){
    pending=false;
    if(enabled)fade(sceneVolume,1250);
    else if(!target)track.pause();
  }
  function unlock(){
    if(!enabled)return;
    const ac=context();
    try{
      if(!track)prepare(ac);
      if(pending)return;
      if(retry){
        retry=false;
        update();
        if(track.error)track.load();
      }
      if(!track.paused){fade(sceneVolume,450);return}
      // Keep play() on the original tap, before the first scene awaits artwork.
      pending=true;
      const result=track.play();
      if(result)result.then(started,failed);
      else started();
    }catch{failed()}
  }
  function scene(n){
    sceneVolume=n===2 ? .22 : .56;
    if(enabled && track && !track.paused && !pending)fade(sceneVolume,n===2?580:1000);
  }
  function effect(type){
    const ac=context();
    if(!ac)return;
    const start=ac.currentTime+.005;
    const gain=ac.createGain();
    gain.connect(effectsGain);
    if(type==='star'){
      const strike=ac.createOscillator();
      strike.frequency.value=1350;
      strike.connect(gain);
      gain.gain.setValueAtTime(.032,start);
      gain.gain.exponentialRampToValueAtTime(.0001,start+.48);
      strike.start(start);
      strike.stop(start+.49);
      return;
    }
    const [duration,center,volume]=({
      paper:[.52,2100,.105], wind:[1.8,510,.19], clasp:[.33,1800,.16],
      purr:[1.36,174,.58], camera:[.22,2400,.2], puff:[.53,800,.24]
    })[type];
    const noise=ac.createBuffer(1,Math.round(ac.sampleRate*duration),ac.sampleRate);
    const samples=noise.getChannelData(0);
    for(let i=0;i<samples.length;i++){
      const t=i/ac.sampleRate;
      let envelope=Math.sin(Math.PI*t/duration);
      if(type==='camera'||type==='clasp')envelope*=Math.exp(-65*(t%(duration/2)));
      if(type==='purr')envelope*=.6+.38*Math.sin(t*154);
      if(type==='paper')envelope*=.7+.26*Math.cos(t*30);
      samples[i]=envelope*(2*Math.random()-1);
    }
    const src=ac.createBufferSource();
    src.buffer=noise;
    const filter=ac.createBiquadFilter();
    filter.type='bandpass';filter.frequency.value=center;
    gain.gain.value=volume;
    src.connect(filter).connect(gain);
    src.start(start);
  }
  sound.onclick=()=>{
    enabled=retry || !enabled;
    retry=false;
    if(effectsGain)effectsGain.gain.value=enabled?1:0;
    if(enabled){
      if(track && track.error)track.load();
      unlock();
    }else{
      fade(0,200);
      if(track && !level && !target)track.pause();
    }
    update();
  };
  update();
  return {unlock, effect, scene};
})();

