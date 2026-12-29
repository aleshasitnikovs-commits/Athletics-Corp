(() => {
 const root=document.querySelector('.edition');
 const reduce=matchMedia('(prefers-reduced-motion: reduce)');
 const control=root.querySelector('.motion-option');
 let running=!reduce.matches;
 const group=root.querySelector('.situations');
 const answer=root.querySelector('#answer');
 const replies=[answer.textContent,
 '«Давно не бегаю. Хочу вернуться к пробежкам». Обсудим, какие нагрузки привычны сейчас, что изменилось за время перерыва и с какого шага вам комфортно начать.',
 '«Занимаюсь уже полгода. Что изменилось?» Если есть прошлые снимки, сделанные в тех же условиях, можно сравнить их и обсудить, какие движения стали для вас легче.'];
 group.hidden=false;
 [...group.children].forEach((b,i)=>b.onclick=()=>{
  for(const key of group.children) key.setAttribute('aria-pressed',String(key===b));
  answer.textContent=replies[i];
 });
 const visible=new Set(),drawers=new Map();
 let frame=0,last=0;
 function render(t){
  frame=0;
  if(document.hidden)return;
  if(!running||t-last>=40){
   last=t;
   for(const [el,paint] of drawers) if(visible.has(el))paint(running?t/1000:10);
  }
  if(running&&[...drawers.keys()].some(e=>visible.has(e)))frame=requestAnimationFrame(render);
 }
 function update(){
  control.textContent=running?'Остановить анимацию':'Включить анимацию';
  root.classList.toggle('animating',running);
  for(const video of root.querySelectorAll('video')){
   if(running&&visible.has(video)&&!document.hidden)video.play().catch(()=>{});
   else video.pause();
  }
  cancelAnimationFrame(frame);last=-100;frame=requestAnimationFrame(render);
 }
 control.hidden=false;
 control.onclick=()=>{running=!running;update()};
 reduce.addEventListener('change',()=>{running=!reduce.matches;update()});
 document.addEventListener('visibilitychange',update);
 const observer=new IntersectionObserver(entries=>{
   for(const {target,isIntersecting} of entries){
    if(isIntersecting){visible.add(target);target.classList.add('arrive')}
    else visible.delete(target);
   }
   update();
 });
 root.querySelectorAll('video,.ac-signal,.essay').forEach(el=>observer.observe(el));
 new MutationObserver(update).observe(document.documentElement,{attributes:true,attributeFilter:['data-site-theme']});
 // Sample the original AC paths, retaining the counters inside the mark.
 async function prepare(){
  const url=root.querySelector('.ac-signal img').src;
  const svg=new DOMParser().parseFromString(await (await fetch(url)).text(),'image/svg+xml');
  const path=new Path2D(svg.querySelector('path').getAttribute('d'));
  const test=document.createElement('canvas').getContext('2d');
  const pts=[];
  for(let y=259;y<742;y+=10)for(let x=0;x<1000;x+=10){
    if(test.isPointInPath(path,x,y,'evenodd'))pts.push([x,y-258]);
  }
  if(!pts.length)return;
  for(const el of root.querySelectorAll('.ac-signal')){
   const canvas=el.querySelector('canvas'),ctx=canvas.getContext('2d');
   const final=!!el.closest('#creation');
   const start=performance.now()/1000;
   drawers.set(el,t=>{
    const rect=el.getBoundingClientRect();
    const w=1000,h=w*rect.height/rect.width;
    if(!Number.isFinite(h))return;
    if(canvas.width!==1400||canvas.height!==Math.round(h*1.4)){canvas.width=1400;canvas.height=Math.round(h*1.4)}
    ctx.setTransform(1.4,0,0,1.4,0,0);ctx.clearRect(0,0,w,h);
    const accent=getComputedStyle(el).getPropertyValue('--tone').trim();
    const shift=running?Math.max(-1,Math.min(1,(rect.top+rect.height/2-innerHeight/2)/innerHeight)):0;
    ctx.fillStyle=accent;
    for(let i=0;i<16;i++){
     for(let k=0;k<132;k++){
      const x=k*7.7;
      const y=h*.53+Math.sin(k*.043+t*.56+i*.095)*86+(i-7)*11+shift*160;
      ctx.globalAlpha=.32*Math.sin(k/132*Math.PI)**.5;
      ctx.fillRect(x,y,2.4,2.4);
     }
    }
    const progress=running?Math.max(0,1-(t-start)/1.3)**3:0;
    const sweep=running?(t*.29%1)*1500-220:500;
    const scale=.79;
    ctx.save();ctx.translate(105,h*.5-241*scale+shift*55);ctx.scale(scale,scale);
    if(final||!running){
     ctx.globalAlpha=.95;ctx.shadowColor=accent;ctx.shadowBlur=final?23:9;ctx.translate(0,-258);ctx.fill(path,'evenodd');
     ctx.translate(0,258);ctx.shadowBlur=0;
    }
    if(running){
     for(const [x,y] of pts){
      const light=Math.max(0,1-Math.abs(x+y*.25-sweep)/132);
      const r=final?2+light*3:3.85+light*1.9;
      ctx.globalAlpha=final?light*.88:.9+.1*light;
      ctx.fillStyle=final?'#fff5ce':accent;
      ctx.beginPath();ctx.arc(x+progress*130*Math.sin(y),y+progress*150*Math.cos(x),r,0,6.284);ctx.fill();
     }
    }
    ctx.restore();ctx.globalAlpha=1;el.classList.add('ready');
   });
  }
  update();
 }
 prepare().catch(()=>{});
})();
