const offer = document.getElementById('ac2027');
const options = {
  analysis: {
    online: ['Онлайн-анализ осанки', '2 000 ₽', 'analiz-osanki/?format=online#zapis', 'Записаться онлайн'],
    local: ['Очный анализ осанки', '5 000 ₽', 'analiz-osanki/?format=ochno#zapis', 'Записаться очно'],
    copy: 'Специалист объяснит измерения и обсудит, с чего начать.',
  },
  sessions: {
    online: ['Персональное занятие онлайн', '6 000 ₽ за занятие'],
    local: ['Персональное занятие очно', '7 500 ₽ за занятие'],
    copy: 'Обсудите со специалистом цели и подходящую нагрузку.',
    link: 'produkty/#p-spec',
    action: 'Посмотреть условия занятия',
  },
};

const title = offer.querySelector('[data-ny-title]');
const copy = offer.querySelector('[data-ny-copy]');
const price = offer.querySelector('[data-ny-price]');
const link = offer.querySelector('[data-ny-link]');
const save = offer.querySelector('[data-ny-save]');
const status = offer.querySelector('[data-ny-status]');

offer.addEventListener('change', () => {
  const goal = offer.querySelector('[name="ac2027-goal"]:checked').value;
  const format = offer.querySelector('[name="ac2027-format"]:checked').value;
  const choice = options[goal];
  const [name, cost, destination = choice.link, action = choice.action] = choice[format];
  title.textContent = name;
  price.textContent = cost;
  copy.textContent = choice.copy;
  link.href = destination;
  link.textContent = action + ' ↗';
  status.hidden = true;
});

function drawLines(ctx, text, x, y, width, lineHeight) {
  let line = '';
  for (const word of text.split(/\s+/)) {
    const next = line ? line + ' ' + word : word;
    if (line && ctx.measureText(next).width > width) {
      ctx.fillText(line, x, y);
      y += lineHeight;
      line = word;
    } else {
      line = next;
    }
  }
  ctx.fillText(line, x, y);
  return y + lineHeight;
}

if (HTMLCanvasElement.prototype.toBlob && 'download' in document.createElement('a')) {
  save.hidden = false;
  save.addEventListener('click', () => {
    const canvas = document.createElement('canvas');
    canvas.width = 1080;
    canvas.height = 680;
    const ctx = canvas.getContext('2d');
    status.hidden = true;
    if (!ctx) {
      status.textContent = 'Не удалось подготовить открытку.';
      status.hidden = false;
      return;
    }

    ctx.fillStyle = '#edf2ff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    const ink = ctx.createLinearGradient(775, 0, 1080, 680);
    ink.addColorStop(0, '#314ad0');
    ink.addColorStop(1, '#101e48');
    ctx.fillStyle = ink;
    ctx.fillRect(775, 0, 305, 680);
    ctx.strokeStyle = '#b7c8f480';
    for (const radius of [108, 146, 190, 239]) {
      ctx.beginPath();
      ctx.arc(1080, 82, radius, 0, Math.PI * 2);
      ctx.stroke();
    }

    ctx.fillStyle = '#e9efff';
    ctx.font = '44px system-ui, sans-serif';
    ctx.fillText('2027', 842, 574);
    ctx.fillStyle = '#3048c7';
    ctx.font = '600 23px system-ui, sans-serif';
    ctx.fillText('АТЛЕТИКС КОРП', 68, 87);
    ctx.fillStyle = '#344565';
    ctx.font = '26px system-ui, sans-serif';
    ctx.fillText('Ваш первый шаг', 68, 171);
    ctx.fillStyle = '#151d38';
    ctx.font = '600 56px system-ui, sans-serif';
    const body = drawLines(ctx, title.textContent, 68, 250, 646, 64) + 22;
    ctx.font = '29px system-ui, sans-serif';
    ctx.fillStyle = '#344565';
    const total = drawLines(ctx, copy.textContent, 68, body, 646, 40) + 28;
    ctx.fillStyle = '#3048c7';
    ctx.font = '600 33px system-ui, sans-serif';
    ctx.fillText(price.textContent, 68, total);
    ctx.fillStyle = '#344565';
    ctx.font = '23px system-ui, sans-serif';
    ctx.fillText('athleticscorp.ru', 68, 620);

    save.disabled = true;
    canvas.toBlob(blob => {
      save.disabled = false;
      if (!blob) {
        status.textContent = 'Не удалось подготовить открытку.';
        status.hidden = false;
        return;
      }
      const url = URL.createObjectURL(blob);
      const download = document.createElement('a');
      download.href = url;
      download.download = 'athleticscorp-2027.png';
      download.click();
      setTimeout(() => URL.revokeObjectURL(url), 30000);
    }, 'image/png');
  });
}

const gift = document.querySelector('#ny-gift');
const panel = document.querySelector('#novyy-god');
if (gift && panel?.showModal) {
  gift.hidden = false;
  function positionGift() {
    const notice = document.querySelector('#acBar');
    function place() {
      const bottom = (notice?.offsetHeight || 0) + 12;
      const size = gift.offsetWidth;
      const left = gift.getBoundingClientRect().left;
      let edge = innerHeight - bottom;
      const targets = [...document.querySelectorAll('main a,main button,footer a,.home-motion figcaption')].map(e=>e.getBoundingClientRect()).filter(r=>r.right>left && r.width).sort((a,b)=>b.bottom-a.bottom);
      for (const r of targets) {
        if (r.bottom > edge-size && r.top < edge) edge = r.top - 6;
      }
      gift.style.bottom = 'calc('+Math.max(bottom,innerHeight-edge)+'px + env(safe-area-inset-bottom))';
      gift.style.visibility = edge < innerHeight*.52 ? 'hidden' : '';
    }
    let pending = false;
    function schedule(){
      if (pending) return;
      pending = true;
      requestAnimationFrame(()=>{pending=false;place()});
    }
    if (notice) new ResizeObserver(schedule).observe(notice);
    addEventListener('scroll',schedule,{passive:true});
    addEventListener('resize',schedule);
    addEventListener('site:theme',schedule);
    place();
  }
  if (document.querySelector('#acBar')) positionGift();
  else document.addEventListener('DOMContentLoaded',positionGift,{once:true});
  const close = () => panel.close();
  function openGift() {
    if (panel.open || document.documentElement.dataset.siteTheme !== 'winter') return;
    panel.showModal();
    panel.scrollTop = 0;
    window.acGoal?.('ny_gift_open');
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    for (let i=0;i<36;i++) {
      const flake = document.createElement('i');
      const sign = i%2 ? 1 : -1;
      const x = sign*(20+Math.random()*panel.clientWidth*.44);
      const y = 110+Math.random()*150;
      flake.style.cssText = 'position:absolute;pointer-events:none;z-index:5;left:50%;top:40%;width:5px;height:10px;border-radius:2px;background:'+['#314ae3','#85b6ff','#d7ad58','#8494fc'][i%4];
      panel.append(flake);
      flake.animate([{transform:'scale(.3)'},{transform:'translate('+x*.68+'px,-'+y+'px) rotate(250deg)',offset:.42},{transform:'translate('+x+'px,130px) rotate(640deg)',opacity:0}],{duration:850+Math.random()*480,easing:'ease-out'}).onfinish=()=>flake.remove();
    }
  }
  gift.addEventListener('click',openGift);
  panel.querySelector('.gift-close').addEventListener('click',close);
  panel.addEventListener('click',e=>{
    const r=panel.getBoundingClientRect();
    if(e.target===panel && (e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)) close();
  });
  document.addEventListener('click', e=>{
    if(e.target.closest('.winter-finale-link[href$="#novyy-god"]')){e.preventDefault();openGift();}
  });
  if(location.hash==='#novyy-god') openGift();
  panel.addEventListener('close',()=>{if(location.hash==='#novyy-god') history.replaceState(null,'',location.pathname+location.search);});
}
