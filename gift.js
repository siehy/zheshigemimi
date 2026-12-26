"use strict";
const BirthdayGift=(()=>{
  const get=id=>document.getElementById(id);
  const coupon=get('coupon'), tail=get('tail'), manual=get('manual');
  const copyButton=get('copy'), openButton=get('openPay'), guide=get('guide');
  const receipt=get('receipt'), hint=get('tailHint');
  const isPrefix=value=>/^HBD[0-9]{6}$/.test(value);
  // A public page has no birthday digits unless opened with its invitation.
  function invitation(){
    const value=coupon.dataset.prefix || new URLSearchParams(location.hash.slice(1)).get('gift');
    return isPrefix(value)?value:'';
  }
  let prefix='';
  let revision=0;

  function digits(value){
    return value.replace(/[０-９]/g,c=>String(c.charCodeAt(0)-0xff10)).replace(/[^0-9]/g,'');
  }
  function refresh(){
    ++revision;
    const count=tail.value.length;
    hint.textContent=count===0?'点星星，填入滢滢告诉你的 6 位数字':
      count<6?'还差 '+(6-count)+' 位数字':'填好啦，点「复制完整口令」吧';
    copyButton.disabled=count!==6;
    copyButton.textContent='复制完整口令';
    openButton.disabled=true;
    get('catNote').hidden=false;
    get('peek').hidden=true;
    get('manualBox').hidden=true;
    manual.value='';
    receipt.textContent='';
  }
  function clear(){
    tail.value='';
    guide.open=false;
    coupon.scrollTop=0;
    refresh();
  }
  function show(active,art){
    if(active || !coupon.hidden)clear();
    prefix=active?invitation():'';
    coupon.hidden=!active;
    get('code').textContent=active?prefix:'';
    if(active)get('peekArt').setAttribute('href',art);
  }
  window.addEventListener('pagehide',clear);
  window.addEventListener('pageshow',e=>{if(e.persisted)clear()});
  tail.oninput=()=>{
    const value=digits(tail.value).slice(0,6);
    if(tail.value!==value)tail.value=value;
    refresh();
  };
  tail.onpaste=e=>{
    const text=e.clipboardData?.getData('text')?.trim();
    if(!text)return;
    const value=digits(text.startsWith(prefix)?text.slice(prefix.length):text);
    if(value.length<6)return;
    e.preventDefault();
    if(value.length===6){
      tail.value=value;
      refresh();
    }else{
      tail.value='';
      refresh();
      hint.textContent='只需要滢滢告诉你的 6 位数字哦';
    }
  };
  tail.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();tail.blur()}};
  guide.ontoggle=()=>{
    if(guide.open && !coupon.hidden)guide.scrollIntoView?.({block:'nearest'});
  };

  async function writeClipboard(value){
    try{
      await navigator.clipboard.writeText(value);
      return true;
    }catch{return false}
  }
  function selectAndCopy(field){
    try{
      field.focus({preventScroll:true});
      field.select();
      field.setSelectionRange(0,field.value.length);
      return document.execCommand('copy')===true;
    }catch{return false}
  }
  copyButton.onclick=async()=>{
    if(!prefix || coupon.hidden || copyButton.disabled || !/^[0-9]{6}$/.test(tail.value))return;
    const turn=++revision;
    copyButton.disabled=true;
    const value=prefix+tail.value;
    let copied=await writeClipboard(value);
    // A slow permission prompt may finish after editing or leaving the card.
    if(turn!==revision)return;
    if(!copied){
      manual.value=value;
      get('manualBox').hidden=false;
      copied=selectAndCopy(manual);
    }
    copyButton.disabled=false;
    openButton.disabled=false;
    if(!copied){
      copyButton.textContent='再试一次';
      hint.textContent='没有自动复制成功，试试长按复制吧';
      get('peek').hidden=true;
      get('catNote').hidden=false;
      receipt.textContent='手动复制后，打开支付宝搜索「口令红包」。';
      manual.scrollIntoView?.({block:'nearest'});
      return;
    }
    manual.value='';
    get('manualBox').hidden=true;
    get('catNote').hidden=true;
    get('peek').hidden=false;
    copyButton.textContent='再复制一次';
    hint.textContent='下一步，点「打开支付宝」';
    receipt.textContent='已复制！请在支付宝首页搜索「口令红包」。';
    receipt.scrollIntoView?.({block:'nearest'});
    AudioStory.effect('purr');
  };
  openButton.onclick=()=>{
    if(coupon.hidden || openButton.disabled)return;
    // No token, URL, order or payment details are passed to the external app.
    receipt.textContent='若没有跳转，请手动打开支付宝，在首页搜索「口令红包」。';
    try{window.location.assign('alipays://platformapi/startapp')}catch{
      receipt.textContent='请手动打开支付宝，在首页搜索「口令红包」。';
    }
  };

  // The preparation page only builds prefix links, never a full redemption code.
  const token=get('token'), link=get('link'), copyLink=get('copylink');
  function makeInvitation(url){
    const qr=InvitationQR(url);
    const modules=qr.getModuleCount(), border=4;
    const pixel=Math.ceil(1080/(modules+2*border));
    const canvas=document.createElement('canvas');
    canvas.width=canvas.height=pixel*(modules+2*border);
    const ctx=canvas.getContext('2d');
    ctx.fillStyle='#fff';
    ctx.fillRect(0,0,canvas.width,canvas.height);
    ctx.fillStyle='#151619';
    for(let row=0;row<modules;row++){
      for(let col=0;col<modules;col++){
        if(qr.isDark(row,col))ctx.fillRect((col+border)*pixel,(row+border)*pixel,pixel,pixel);
      }
    }
    return canvas.toDataURL('image/png');
  }
  function resetLink(){
    link.hidden=copyLink.hidden=true;
    link.value='';
    get('invitation').hidden=true;
    get('inviteQR').removeAttribute('src');
    get('saveQR').removeAttribute('href');
    get('prefixError').textContent='';
  }
  token.oninput=resetLink;
  get('prepare').onsubmit=e=>{
    e.preventDefault();
    resetLink();
    const value=token.value.trim().toUpperCase();
    if(!isPrefix(value)){
      get('prefixError').textContent='请只填 HBD 和六位生日数字，后半段不要填。';
      return;
    }
    const url=new URL(location.href);
    url.search='';
    url.hash=new URLSearchParams({gift:value}).toString();
    link.value=url.toString();
    link.hidden=copyLink.hidden=false;
    copyLink.textContent='复制链接';
    try{
      const png=makeInvitation(link.value);
      get('inviteQR').src=png;
      get('saveQR').href=png;
      get('invitation').hidden=false;
      token.blur?.();
      get('invitation').scrollIntoView?.({block:'nearest'});
    }catch{
      get('prefixError').textContent='二维码暂时没生成，可以先复制专属链接。';
    }
  };
  copyLink.onclick=async()=>{
    if(!link.value)return;
    const ok=await writeClipboard(link.value)||selectAndCopy(link);
    copyLink.textContent=ok?'专属链接已复制':'请长按链接手动复制';
  };
  return {get available(){return !!invitation()},show};
})();

