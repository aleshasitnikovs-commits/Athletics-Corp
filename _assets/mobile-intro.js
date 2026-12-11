(function () {
  const root = document.documentElement;
  if (!root.classList.contains('mobile-intro-active')) return;
  const overlay = document.querySelector('.mobile-intro');
  const logo = overlay.querySelector('img');
  const canvas = overlay.querySelector('canvas');
  const skip = overlay.querySelector('.mobile-intro-skip');
  const theme = root.dataset.siteTheme || 'dark';
  const winter = theme === 'winter';
  const finish = immediate => window.__finishMobileIntro?.(immediate);
  skip.addEventListener('click', () => finish(true));
  const onKey = e => { if (e.key === 'Escape') finish(true); };
  const onHide = () => { if (document.hidden) finish(true); };
  addEventListener('keydown', onKey);
  document.addEventListener('visibilitychange', onHide);
  addEventListener('mobile-intro:done', () => {
    removeEventListener('keydown', onKey);
    document.removeEventListener('visibilitychange', onHide);
  }, {once:true});
  if (theme === 'light') logo.src = '_assets/img/logo-ac-brass@3x.png';
  else if (winter) logo.src = '_assets/img/logo-ac-winter.svg';
  const start = performance.now();
  // The page is never waiting for the 3D scene or for the image request.
  setTimeout(() => finish(false), 1990);
  const context = canvas.getContext('2d');
  if (!context) return;
  function ready() {
    if (!root.classList.contains('mobile-intro-active') || !logo.naturalWidth || performance.now()-start > 700) return;
    const w = overlay.clientWidth, h = overlay.clientHeight, pr = Math.min(devicePixelRatio||1,1.4);
    if (!w || !h) return;
    canvas.width=Math.round(w*pr);canvas.height=Math.round(h*pr);context.scale(pr,pr);
    const sample=document.createElement('canvas');sample.width=160;sample.height=80;
    const mask=sample.getContext('2d',{willReadFrequently:true});if(!mask)return;
    mask.clearRect(0,0,160,80);mask.drawImage(logo,0,0,160,80);
    let data;try{data=mask.getImageData(0,0,160,80).data;}catch(_){return;}
    const mark=logo.getBoundingClientRect(),rect=overlay.getBoundingClientRect(),particles=[];
    for(let y=1;y<80;y+=3)for(let x=1;x<160;x+=3){
      if(data[(y*160+x)*4+3]<140)continue;
      const seed=(x*17+y*53)%101/100;
      const side=(x+y)%2===0?-1:1;
      particles.push({tx:mark.left-rect.left+x/160*mark.width,ty:mark.top-rect.top+y/80*mark.height,
        sx:w*.5+side*w*(.52+seed*.45),sy:h*(.32+((x*29+y*13)%127)/127*.37),seed,phase:seed*Math.PI*2});
    }
    if(!particles.length)return;
    overlay.classList.add('has-particles');
    const ink=winter?'#8ea7ff':theme==='light'?'#b98a3c':'#f2f0eb';
    function draw(now){
      if(!root.classList.contains('mobile-intro-active'))return;
      const t=(now-start)/1000;context.clearRect(0,0,w,h);
      for(const p of particles){
        const k=Math.max(0,Math.min(1,(t-.06-p.seed*.16)/1.05));const e=1-Math.pow(1-k,3);
        const tail=Math.max(0,Math.min(1,(t-1.4)/.65));
        const x=p.sx+(p.tx-p.sx)*e+Math.sin(p.phase+k*5)*(1-e)*36+tail*(w*.32+p.seed*35);
        const y=p.sy+(p.ty-p.sy)*e+Math.sin(p.phase+k*6)*(1-e)*48-tail*(32+p.seed*22);
        context.globalAlpha=Math.max(0,Math.min(1,k*2.3))*(1-tail)*(.48+p.seed*.52);
        context.fillStyle=ink;const size=1+p.seed*1.1;
        if(winter&&p.seed>.81){context.strokeStyle=ink;context.lineWidth=.6;context.beginPath();for(let j=0;j<3;j++){let a=j*Math.PI/3;context.moveTo(x+Math.cos(a)*size,y+Math.sin(a)*size);context.lineTo(x-Math.cos(a)*size,y-Math.sin(a)*size);}context.stroke();}
        else {context.beginPath();context.arc(x,y,size*.65,0,Math.PI*2);context.fill();}
      }
      if(t<2.15)requestAnimationFrame(draw);
    }
    requestAnimationFrame(draw);
  }
  if(logo.complete&&logo.naturalWidth)ready();else logo.addEventListener('load',ready,{once:true});
})();
