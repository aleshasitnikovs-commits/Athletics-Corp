// Шапка: вариант, прятанье при прокрутке, полноэкранное меню (задача 14). Подключается в <head>
// синхронно - вариант (data-header на <html>) ставится до отрисовки, без прыжка. Остальное - после разметки.
// Разметка - _assets/_header-template.mjs, стили - _assets/header.css.
(function () {
  var d = document.documentElement, VARIANTS = ['pill', 'line', 'rail'];
  var themeKey = 'ac-site-theme';
  var winterThemeKey = 'ac-site-theme-2027';
  var winterEnds = Date.parse('2027-01-06T00:00:00+03:00');
  var themeLabels = { dark: 'Тёмная', light: 'Светлая', winter: 'Новогодняя' };
  var deadlineTimer;
  var hadWinter = winterAvailable();
  function winterAvailable() { return Date.now() < winterEnds; }
  function themeOptions() { return winterAvailable() ? ['dark', 'light', 'winter'] : ['dark', 'light']; }
  function currentTheme() { return d.dataset.siteTheme || 'dark'; }
  function applyTheme(theme) {
    if (theme === currentTheme()) return;
    if (theme === 'dark') delete d.dataset.siteTheme;
    else d.dataset.siteTheme = theme;
    dispatchEvent(new Event('site:theme'));
  }
  function readTheme(key) {
    try { return localStorage.getItem(key); } catch (_) {
      try { return sessionStorage.getItem(key); } catch (_) { return null; }
    }
  }
  function saveTheme(key, theme) {
    try { localStorage.setItem(key, theme); } catch (_) {
      try { sessionStorage.setItem(key, theme); } catch (_) {}
    }
  }
  function changeTheme(theme) {
    if (!themeOptions().includes(theme) || theme === currentTheme()) return;
    var changedSeason = (theme === 'winter') !== (currentTheme() === 'winter');
    if (winterAvailable()) saveTheme(winterThemeKey, theme);
    if (theme !== 'winter') saveTheme(themeKey, theme);
    if (changedSeason && d.classList.contains('has-season-scene') &&
        (readTheme(winterThemeKey) === theme || !winterAvailable())) {
      var url = new URL(location.href);
      url.searchParams.delete('snow-intro');
      location.replace(url.href);
      return;
    }
    applyTheme(theme);
  }
  function restoreTheme() {
    var available = winterAvailable();
    var theme = available ? readTheme(winterThemeKey) || 'winter' : readTheme(themeKey);
    if (!themeOptions().includes(theme)) theme = 'dark';
    if (d.dataset.seasonReady && (theme === 'winter') !== (currentTheme() === 'winter') &&
        d.classList.contains('has-season-scene')) {
      location.reload();
      return;
    }
    var optionsChanged = hadWinter !== available;
    hadWinter = available;
    if (optionsChanged && theme === currentTheme()) dispatchEvent(new Event('site:theme'));
    else applyTheme(theme);
    clearTimeout(deadlineTimer);
    if (winterAvailable()) deadlineTimer = setTimeout(restoreTheme, Math.min(2147483647, winterEnds - Date.now() + 10));
  }
  restoreTheme();
  addEventListener('storage', function (event) {
    if (event.key === themeKey || event.key === winterThemeKey || event.key === null) restoreTheme();
  });
  document.addEventListener('visibilitychange', function () { if (!document.hidden) restoreTheme(); });
  addEventListener('pageshow', function (event) {
    if (event.persisted) restoreTheme();
  });
  var q = (location.search.match(/[?&]header=(pill|line|rail)\b/) || [])[1];
  if (q) d.setAttribute('data-header', q);
  else if (VARIANTS.indexOf(d.getAttribute('data-header')) < 0) d.setAttribute('data-header', 'pill');
  var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;

  function init() {
    var hdr = document.getElementById('hdr'), btn = document.getElementById('menuBtn'), menu = document.getElementById('siteMenu');
    if (!hdr || !btn || !menu || document.querySelector('.hdr-menu-fab')) return;

    function themePicker(className) {
      var label = document.createElement('label');
      label.className = className;
      var select = document.createElement('select');
      select.setAttribute('aria-label', 'Тема сайта');
      label.append(select);
      function sync() {
        var theme = currentTheme();
        var options = themeOptions();
        if (select.options.length !== options.length) {
          select.replaceChildren.apply(select, options.map(function (value) {
            return new Option(themeLabels[value], value);
          }));
        }
        select.value = theme;
        label.dataset.currentTheme = theme;
        select.title = 'Тема сайта · ' + themeLabels[theme];
      }
      sync();
      addEventListener('site:theme', sync);
      select.addEventListener('change', function () { changeTheme(select.value); });
      return label;
    }
    btn.before(themePicker('hdr-theme'));
    var menuTheme = themePicker('smenu-theme');
    menuTheme.prepend('Тема');
    menu.querySelector('.smenu-foot').append(menuTheme);
    d.dataset.seasonReady = '1';

    function winterOrnament(tone, extraClass) {
      var ornament = document.createElement('span');
      ornament.className = 'winter-ornament winter-ornament--' + tone + (extraClass ? ' ' + extraClass : '');
      ornament.setAttribute('aria-hidden', 'true');
      ornament.innerHTML = '<span class="winter-glass"></span>';
      return ornament;
    }

    // The hanging point stays fixed. Each ball is a damped pendulum, with
    // its period derived from the length of the thread and its radius.
    var ornamentMotions = new WeakMap();
    function swingOrnaments(host, direction) {
      if (reduce || currentTheme() !== 'winter' || !host) return;
      host.querySelectorAll('.winter-ornament').forEach(function (ornament, index) {
        if (ornamentMotions.has(ornament) || typeof ornament.animate !== 'function') return;
        var bounds = ornament.getBoundingClientRect();
        if (!bounds.width || !bounds.height) return;
        var lengthMetres = Math.max(.035,(bounds.height - bounds.width*.43)*.004);
        var period = Math.max(.78,Math.min(1.75,2*Math.PI*Math.sqrt(lengthMetres/9.81)));
        var duration = 2.7, damping = 1.65;
        var amplitude = (bounds.width < 40 ? 3.6 : 5.1)*(index%2 ? -.84 : 1)*(direction || 1);
        var frames = [];
        for (var i=0;i<=60;i++) {
          var t = i/60*duration;
          var angle = i===60 ? 0 : amplitude*Math.exp(-damping*t)*Math.sin(2*Math.PI*t/period);
          frames.push({offset:i/60,transform:'rotate('+angle.toFixed(3)+'deg)'});
        }
        var animation = ornament.animate(frames,{duration:duration*1000,delay:index*80,easing:'linear'});
        ornamentMotions.set(ornament,animation);
        animation.onfinish = animation.oncancel = function(){ornamentMotions.delete(ornament);};
      });
    }

    // A single, short atmospheric gust. Cached crystal sprites give the snow
    // different depths without dozens of animated DOM elements or another WebGL scene.
    function snowCrystal(kind) {
      var tile = document.createElement('canvas');
      tile.width = tile.height = 72;
      var c = tile.getContext('2d');
      c.translate(36,36);
      if (kind < 2) {
        var r = kind === 0 ? 10 : 22;
        var g = c.createRadialGradient(-2,-2,0,0,0,r);
        g.addColorStop(0,'rgba(255,255,255,.98)');
        g.addColorStop(.38,'rgba(235,248,255,.9)');
        g.addColorStop(.66,'rgba(132,172,217,.38)');
        g.addColorStop(1,'rgba(132,172,217,0)');
        c.fillStyle=g;c.fillRect(-r,-r,r*2,r*2);
        return tile;
      }
      function arms() {
        c.beginPath();
        for (var j=0;j<6;j++) {
          c.save();c.rotate(j*Math.PI/3);
          c.moveTo(0,0);c.lineTo(0,-29);
          for (var k=0;k<3;k++) {
            var y=-(10+k*6.8),len=(8-k*1.8)*(kind===2?1:1.24);
            c.moveTo(0,y);c.lineTo(-len,y-len*.72);
            c.moveTo(0,y);c.lineTo(len,y-len*.72);
          }
          c.restore();
        }
        c.stroke();
      }
      c.lineCap='round';c.lineJoin='round';
      c.strokeStyle='#658bbcaa';c.lineWidth=3.1;arms();
      c.strokeStyle='#f5fcff';c.lineWidth=1.55;arms();
      c.fillStyle='#fff';c.beginPath();c.arc(0,0,2.1,0,2*Math.PI);c.fill();
      return tile;
    }
    var snowTiles;
    function revealWinterSection(host, direction, finished) {
      if (currentTheme() !== 'winter') { finished(); return function(){}; }
      var wave = document.createElement('span');
      wave.className='winter-snow-wave';wave.setAttribute('aria-hidden','true');
      var canvas=document.createElement('canvas');wave.append(canvas);
      var positioned=getComputedStyle(host).position==='static';
      if(positioned)host.classList.add('winter-snow-host');
      host.classList.add('winter-section-entering');host.prepend(wave);
      var ctx=canvas.getContext('2d'),w=wave.clientWidth,h=wave.clientHeight;
      var ended=false, raf, timer;
      function stop() {
        if(ended)return;ended=true;cancelAnimationFrame(raf);clearTimeout(timer);
        wave.remove();host.classList.remove('winter-section-entering');
        if(positioned)host.classList.remove('winter-snow-host');
        finished();
      }
      if(!ctx||!w||!h){stop();return stop;}
      var pr=Math.min(devicePixelRatio||1,1.45);
      canvas.width=Math.round(w*pr);canvas.height=Math.round(h*pr);ctx.scale(pr,pr);
      snowTiles=snowTiles||[0,1,2,3].map(snowCrystal);
      var particles=[],n=w<700?66:118,duration=1.62,anchor=h*.51;
      for(var j=0;j<n;j++) {
        var depth=Math.random(),large=depth>.88,crystal=depth>.64;
        particles.push({depth:depth,kind:large&&j%3===0?1:crystal?(j%3===0?3:2):(depth>.37?1:0),
          y:(Math.random()-.5)*h*.68,x:-Math.random()*w*.30,lag:Math.random()*.20,
          size:large?16+Math.random()*15:crystal?7+Math.random()*9:2+Math.random()*6,
          speed:w*(.84+depth*.38+Math.random()*.18),drift:(Math.random()-.58)*h*.17,
          phase:Math.random()*Math.PI*2,spin:(Math.random()-.5)*2.3,rot:Math.random()*Math.PI*2});
      }
      function frame(now) {
        if(!wave.isConnected||currentTheme()!=='winter'||document.hidden||wave.clientWidth!==w){stop();return;}
        var bounds=wave.getBoundingClientRect();if(bounds.bottom<0||bounds.top>innerHeight){stop();return;}
        var t=(now-start)/1000;ctx.clearRect(0,0,w,h);
        if(t>=duration){stop();return;}
        var envelope=Math.sin(Math.PI*Math.min(1,t/duration));
        var crest=-w*.22+w*1.44*(t/duration),cx=direction>0?crest:w-crest,cy=anchor-h*.14*(t/duration);
        var mist=ctx.createRadialGradient(cx,cy,0,cx,cy,w*.34);
        mist.addColorStop(0,'rgba(231,244,255,'+(.12*envelope)+')');mist.addColorStop(.66,'rgba(192,218,249,'+(.045*envelope)+')');mist.addColorStop(1,'rgba(244,250,255,0)');
        ctx.fillStyle=mist;ctx.fillRect(0,0,w,h);
        particles.forEach(function(p,i){
          var age=t-p.lag;if(age<0)return;
          var x=p.x+age*p.speed;if(direction<0)x=w-x;
          var y=anchor+p.y+p.drift*age-h*.085*age+Math.sin(age*3.2+p.phase)*(6+18*p.depth);
          if(x<-40||x>w+40||y<-40||y>h+40)return;
          var fade=Math.min(1,age*5)*Math.min(1,(duration-t)*3);
          ctx.save();ctx.globalAlpha=Math.max(0,fade)*(.36+.57*p.depth);ctx.translate(x,y);ctx.rotate(p.rot+age*p.spin);
          var size=p.size*(p.kind===0?1.75:1);ctx.drawImage(snowTiles[p.kind],-size/2,-size/2,size,size);ctx.restore();
          if(p.kind===0&&p.depth<.32){ctx.save();ctx.globalAlpha=fade*.14;ctx.strokeStyle='#b8d2eb';ctx.lineWidth=.65;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x-direction*(8+p.depth*10),y+1.5);ctx.stroke();ctx.restore();}
        });
        raf=requestAnimationFrame(frame);
      }
      var start=performance.now();raf=requestAnimationFrame(frame);
      timer=setTimeout(stop,Math.ceil(duration*1000)+150);
      swingOrnaments(host,direction);
      return stop;
    }

    function prepareWinterSections() {
      if(!('IntersectionObserver' in window))return;
      var motion=matchMedia('(prefers-reduced-motion: reduce)'),seen=new WeakSet(),active=null;
      var records=new Map();
      d.querySelectorAll('.home-section,main>.scr:not(#s01),main.landing .landing-sections>section,main.landing>.studio-section,.catalog-overview,.catalog-detail,.catalog-infrastructure,.winter-finale').forEach(function(section,index){
        var host=section.querySelector(':scope>.home-wrap,:scope>.wrap')||section;
        records.set(host,index%2===0?1:-1);
      });
      var observer=new IntersectionObserver(function(entries){
        if(currentTheme()!=='winter'||motion.matches||document.hidden)return;
        if(active&&entries.some(function(e){return e.target===active.host&&!e.isIntersecting;}))active.stop();
        var ready=entries.filter(function(e){return e.isIntersecting&&!seen.has(e.target)&&e.boundingClientRect.width>0&&e.boundingClientRect.height>0;});
        if(!ready.length)return;
        // Side-by-side blocks or rapid scrolling should never stack canvases.
        var focusLine=innerHeight*.58;
        ready.sort(function(a,b){return Math.abs(a.boundingClientRect.top-focusLine)-Math.abs(b.boundingClientRect.top-focusLine);});
        ready.forEach(function(e){seen.add(e.target);observer.unobserve(e.target);});
        if(active)active.stop();
        var host=ready[0].target,job={host:host,stop:function(){}};active=job;
        job.stop=revealWinterSection(host,records.get(host),function(){if(active===job)active=null;});
      },{rootMargin:'0px 0px -12% 0px'});
      function sync(){
        observer.disconnect();if(active)active.stop();
        if(currentTheme()!=='winter'||motion.matches)return;
        var visibleLimit=innerHeight*.88;
        records.forEach(function(_,host){
          if(seen.has(host))return;
          var r=host.getBoundingClientRect();
          // Already readable on initial load: don't replay the intro on it.
          if(r.width&&r.height&&r.bottom>0&&r.top<visibleLimit){seen.add(host);return;}
          observer.observe(host);
        });
      }
      addEventListener('site:theme',sync);motion.addEventListener?.('change',sync);sync();
    }

    function winterFinale() {
      var footer = d.querySelector('footer.home-footer, footer.ftr');
      if (!footer || d.querySelector('.winter-finale')) return;
      var home = footer.classList.contains('home-footer');
      if (!home && !d.querySelector('.catalog-intro,.landing-intro,main>#s01')) return;
      var finale = document.createElement('section');
      finale.className = 'winter-finale' + (home ? ' winter-finale--home home-wrap' : ' winter-finale--compact');
      finale.setAttribute('aria-label', 'Новогоднее поздравление Атлетикс Корп');
      var homeURL = new URL('#novyy-god', hdr.querySelector('.hdr-logo').href).href;
      finale.innerHTML = '<div class="winter-finale-copy"><span class="winter-finale-kicker">АТЛЕТИКС КОРП · 2027</span><h2>С Новым годом!</h2><p>Пусть в новом году будет больше движения и времени для себя.</p><div class="winter-finale-actions"><a class="winter-finale-link" href="' + homeURL + '">Выбрать первый шаг <span aria-hidden="true">↗</span></a></div></div><div class="winter-finale-art" aria-hidden="true"><span class="winter-finale-fir"></span><span class="winter-finale-glow"></span></div>';
      var art = finale.querySelector('.winter-finale-art');
      art.append(winterOrnament('blue','winter-finale-main'), winterOrnament('silver','winter-finale-small'), winterOrnament('gold','winter-finale-third'));
      art.addEventListener('pointerenter',function(event){if(event.pointerType==='mouse')swingOrnaments(art,1);});
      art.addEventListener('pointerdown',function(event){if(event.pointerType==='touch')swingOrnaments(art,1);},{passive:true});
      footer.before(finale);
    }

    function decorateWinter() {
      if (currentTheme() !== 'winter' || hdr.querySelector('.hdr-garland')) return;
      var garland = document.createElement('span');
      garland.className = 'hdr-garland is-illuminating';
      garland.setAttribute('aria-hidden', 'true');
      btn.parentElement.prepend(garland);
      var lastWidth = 0, lastHeight = 0;
      var imageRoot = new URL('new-year/', hdr.querySelector('.hdr-logo img').src);
      function layGarland() {
        var w = Math.round(garland.clientWidth), h = Math.round(garland.clientHeight);
        if (w < 130 || !h || (w === lastWidth && h === lastHeight)) return;
        lastWidth = w; lastHeight = h;
        // The conductors and lamps are rendered geometry. Only their light and
        // reflections are animated in CSS, using the same coordinates as Blender.
        var renderWidth = w < 430 ? 350 : w < 630 ? 540 : 720, renderHeight = 52;
        var image = document.createElement('img');
        image.className = 'garland-physical';image.alt = '';image.decoding = 'async';
        image.src = new URL('garland-' + renderWidth + '.webp', imageRoot).href;
        garland.replaceChildren(image);
        var xScale = (w+20)/(renderWidth+20), yScale = (h+30)/(renderHeight+30);
        var segments = Math.max(3, Math.round((renderWidth - 66) / 95));
        var step = (renderWidth - 66) / segments;
        function cubic(a, b, c, d, t) {
          var u = 1 - t;
          return u*u*u*a + 3*u*u*t*b + 3*u*t*t*c + t*t*t*d;
        }
        var lower = [cubic(33,9,-3,3,.66),cubic(renderHeight+1,renderHeight+4,renderHeight-8,27,.66)];
        var upper = [cubic(3,7,16,33,.45),cubic(27,10,3,3,.45)];
        var positions = [[lower[0],lower[1],-120],[upper[0],upper[1],-50]];
        var count = renderWidth === 350 ? 8 : renderWidth === 540 ? 14 : 19;
        for (var j = 0; j <= count; j++) {
          var bx = 39 + (renderWidth - 78) * j / count;
          var phase = ((bx - 33) / step) % 1;
          var by = cubic(3,-1,9,3,phase);
          positions.push([bx,by,(j%2?1:-1)*(4+(j*7%11))]);
        }
        positions.push([renderWidth-upper[0],upper[1],50],[renderWidth-lower[0],lower[1],120]);
        positions.forEach(function (point, i) {
          var bulb = document.createElement('i');
          var angle=point[2]*Math.PI/180, bulbLength=renderWidth===350?5:6;
          var x=(point[0]+10)*xScale-10,y=(point[1]+14)*yScale-14;
          var bx=x+Math.sin(angle)*bulbLength*xScale,by=y-Math.cos(angle)*bulbLength*yScale;
          var reflection = document.createElement('span');
          reflection.className = 'garland-reflection';
          reflection.style.setProperty('--x', x + 'px');
          reflection.style.setProperty('--y', Math.max(7,Math.min(h-8,y+7)) + 'px');
          reflection.style.setProperty('--delay', (-i * .63) + 's');
          garland.append(reflection);
          bulb.style.setProperty('--x', bx + 'px');
          bulb.style.setProperty('--y', by + 'px');
          bulb.style.setProperty('--delay', (-i * .63) + 's');
          bulb.style.setProperty('--pulse-delay', (i * .033) + 's');
          garland.append(bulb);
        });
        for (var side of ['left','right']) {
          var sprig = document.createElement('span');
          sprig.className = 'garland-sprig garland-sprig--' + side;
          garland.append(sprig);
        }
        garland.append(winterOrnament('blue','garland-ornament--left'), winterOrnament('silver','garland-ornament--right'));
      }
      layGarland();
      if ('ResizeObserver' in window) new ResizeObserver(layGarland).observe(garland);
      else addEventListener('resize', layGarland, { passive: true });
      addEventListener('site:theme', layGarland);
      btn.parentElement.addEventListener('pointerenter',function(event){if(event.pointerType==='mouse')swingOrnaments(garland,1);});
      winterFinale();
      prepareWinterSections();
      var branches = [
        ['.home-opening', 'winter-canopy'],
        ['.home-motion', 'winter-canopy-mobile'],
        ['#novyy-god,#today,#collaboration,#contact', 'winter-section-branch'],
        ['body:has(:is(.catalog-intro,.landing-intro,main>#s01))', 'winter-page-branch'],
      ];
      for (var [selector, name] of branches) {
        for (var host of document.querySelectorAll(selector)) {
          var branch = document.createElement('span');
          branch.className = 'winter-branch ' + name;
          branch.setAttribute('aria-hidden', 'true');
          branch.addEventListener('animationend',function(event){
            if(event.target===branch&&event.animationName==='winter-branch-sway') branch.classList.remove('is-swaying');
          });
          if (name === 'winter-canopy' || name === 'winter-canopy-mobile') {
            branch.append(winterOrnament('blue','winter-canopy-ornament--first'),winterOrnament('silver','winter-canopy-ornament--second'));
          }
          host.prepend(branch);
        }
      }
      if (!matchMedia('(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)').matches) return;
      var hovered;
      document.addEventListener('pointermove', function (event) {
        if (currentTheme() !== 'winter' || event.pointerType !== 'mouse') return;
        var hit = Array.from(document.querySelectorAll('.winter-branch')).find(function (branch) {
          return [branch].concat(Array.from(branch.querySelectorAll('.winter-ornament'))).some(function (part) {
            var rect = part.getBoundingClientRect();
            return rect.width && event.clientX >= rect.left && event.clientX <= rect.right &&
              event.clientY >= rect.top && event.clientY <= rect.bottom;
          });
        });
        if (hit === hovered) return;
        hovered = hit;
        hovered?.classList.add('is-swaying');
        if(hovered)swingOrnaments(hovered,1);
      }, {passive: true});
      document.addEventListener('pointerleave', function () {
        hovered = undefined;
      });
    }
    decorateWinter();
    addEventListener('site:theme', decorateWinter);

    var mobile = matchMedia('(max-width: 860px), (pointer: coarse)');
    var quick = btn.cloneNode(true);
    quick.removeAttribute('id');
    quick.className = 'hdr-menu-fab';
    quick.setAttribute('aria-label', 'Открыть меню');
    quick.hidden = true;
    var lines = document.createElement('span');
    lines.setAttribute('aria-hidden', 'true');
    lines.append(...quick.childNodes);
    quick.append(lines);
    var logo = hdr.querySelector('.hdr-logo img');
    if (logo) {
      var icon = logo.cloneNode(false);
      icon.alt = '';
      quick.prepend(icon);
      // Set the real image source as well as the CSS fallback: mobile browsers
      // must not recolor or select the original white high-DPI source in winter.
      var originalSrc = logo.getAttribute('src');
      var originalSrcset = logo.getAttribute('srcset');
      var winterSrc = new URL('logo-ac-winter.svg', logo.src).href;
      function syncLogo() {
        var winter = currentTheme() === 'winter';
        [logo, icon].forEach(function (img) {
          if (winter) {
            img.removeAttribute('srcset');
            img.src = winterSrc;
          } else {
            img.setAttribute('src', originalSrc);
            if (originalSrcset) img.setAttribute('srcset', originalSrcset);
          }
        });
      }
      syncLogo();
      addEventListener('site:theme', syncLogo);
    }
    menu.before(quick);
    // Полоса уведомлений создаётся site.js после разметки и меняет высоту.
    requestAnimationFrame(function () {
      var bar = document.getElementById('acBar');
      if (!bar) return;
      function placeQuick() { quick.style.setProperty('--ac-bar-height', bar.offsetHeight + 'px'); }
      placeQuick();
      if ('ResizeObserver' in window) new ResizeObserver(placeQuick).observe(bar);
    });

    // ---------------------------------------------------------- прятанье при прокрутке
    // Вниз дальше 120 px - уезжает вверх; вверх на 10+ px подряд - возвращается; у верха всегда видна.
    // Положение берётся из событий Lenis (там, где он есть), иначе из обычной прокрутки.
    var lastY = scrollY, upRun = 0, hidden = false, menuOpen = false;
    function syncQuick() {
      var hide = !mobile.matches || !hidden || menuOpen;
      if (quick.hidden !== hide) quick.hidden = hide;
    }
    function setHidden(h) {
      if (h !== hidden) { hidden = h; hdr.classList.toggle('is-hidden', h); hdr.inert = h; }
      syncQuick();
    }
    mobile.addEventListener('change', syncQuick);
    function onY(y) {
      var dy = y - lastY; lastY = y;
      if (reduce || menuOpen || y <= 120) { upRun = 0; setHidden(false); return; }
      if (dy > 0) { upRun = 0; setHidden(true); }
      else if (dy < 0) { upRun -= dy; if (upRun >= 10) setHidden(false); }
    }
    function onNative() { onY(scrollY); }
    var onLenis = false;
    function bindLenis() {
      if (onLenis || !window.__lenis || !window.__lenis.on) return;
      onLenis = true; removeEventListener('scroll', onNative);
      window.__lenis.on('scroll', function (e) { onY(e.scroll); });
    }
    addEventListener('scroll', onNative, { passive: true });
    bindLenis();
    if (!onLenis) addEventListener('load', bindLenis);
    onY(scrollY);

    // ---------------------------------------------------------- меню
    var closeBtn = menu.querySelector('.smenu-close'), back = null, hideT = 0;
    function items() { return [].slice.call(menu.querySelectorAll('a[href], button, select')); }
    function open(e) {
      if (menuOpen) return;
      menuOpen = true; back = e.currentTarget; clearTimeout(hideT);
      menu.hidden = false; void menu.offsetWidth;          // кадр со скрытыми строками, затем выезд
      menu.classList.add('is-open'); setHidden(false);
      btn.setAttribute('aria-expanded', 'true');
      quick.setAttribute('aria-expanded', 'true');
      document.body.style.overflow = 'hidden'; if (window.__lenis) window.__lenis.stop();
      closeBtn.focus({ preventScroll: true });
    }
    function close() {
      if (!menuOpen) return;
      menuOpen = false; menu.classList.remove('is-open');
      btn.setAttribute('aria-expanded', 'false');
      quick.setAttribute('aria-expanded', 'false');
      if (back === quick && mobile.matches && scrollY > 120) setHidden(true);
      else syncQuick();
      document.body.style.overflow = ''; if (window.__lenis) window.__lenis.start();
      hideT = setTimeout(function () { menu.hidden = true; }, reduce ? 0 : 300);
      (back === quick && !quick.hidden ? quick : btn).focus({ preventScroll: true });
    }
    btn.addEventListener('click', open);
    quick.addEventListener('click', open);
    closeBtn.addEventListener('click', close);
    menu.querySelectorAll('a').forEach(function (a) { a.addEventListener('click', close); });
    addEventListener('keydown', function (e) {
      if (!menuOpen) return;
      if (e.key === 'Escape') { e.preventDefault(); close(); return; }
      if (e.key !== 'Tab') return;                         // фокус не уходит из открытого меню
      var f = items(), first = f[0], last = f[f.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    });

    // для автотестов
    window.__header = { hidden: function () { return hidden; }, menuOpen: function () { return menuOpen; }, lenis: function () { return onLenis; } };
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
