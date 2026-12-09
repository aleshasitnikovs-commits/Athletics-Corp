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

    function decorateWinter() {
      if (currentTheme() !== 'winter' || hdr.querySelector('.hdr-garland')) return;
      var garland = document.createElement('span');
      garland.className = 'hdr-garland';
      garland.setAttribute('aria-hidden', 'true');
      btn.parentElement.prepend(garland);
      var svgNS = 'http://www.w3.org/2000/svg';
      var lastWidth = 0, lastHeight = 0;
      function layGarland() {
        var w = Math.round(garland.clientWidth), h = Math.round(garland.clientHeight);
        if (w < 130 || !h || (w === lastWidth && h === lastHeight)) return;
        lastWidth = w; lastHeight = h;
        var svg = document.createElementNS(svgNS, 'svg');
        svg.setAttribute('viewBox', '0 0 ' + w + ' ' + h);
        svg.setAttribute('focusable', 'false');
        var segments = Math.max(3, Math.round((w - 66) / 95));
        var step = (w - 66) / segments;
        var cord = 'M 33 ' + (h + 1) + ' C 9 ' + (h + 4) + ' -3 ' + (h - 8) + ' 3 27 C 7 10 16 3 33 3';
        for (var n = 0; n < segments; n++) {
          var x = 33 + n * step;
          cord += ' C ' + (x + step * .33) + ' -1 ' + (x + step * .66) + ' 9 ' + (x + step) + ' 3';
        }
        cord += ' C ' + (w - 16) + ' 3 ' + (w - 7) + ' 10 ' + (w - 3) + ' 27 C ' + (w + 3) + ' ' + (h - 8) + ' ' + (w - 9) + ' ' + (h + 4) + ' ' + (w - 33) + ' ' + (h + 1);
        for (var layer of ['garland-wire-shadow', 'garland-wire', 'garland-wire-highlight']) {
          var path = document.createElementNS(svgNS, 'path');
          path.setAttribute('d', cord);
          path.setAttribute('class', layer);
          svg.append(path);
        }
        garland.replaceChildren(svg);
        var colors = [
          ['#d34653','#8d1829','#ffb6a7'],
          ['#f3be57','#a26618','#fff2b0'],
          ['#719ded','#2d54ac','#d3e8ff'],
          ['#62b28c','#246646','#c6f5cf']
        ];
        // The glass hangs radially out from the capsule, including its rounded ends.
        function cubic(a, b, c, d, t) {
          var u = 1 - t;
          return u*u*u*a + 3*u*u*t*b + 3*u*t*t*c + t*t*t*d;
        }
        var lower = [cubic(33,9,-3,3,.66),cubic(h+1,h+4,h-8,27,.66)];
        var upper = [cubic(3,7,16,33,.45),cubic(27,10,3,3,.45)];
        var positions = [[lower[0],lower[1],-120],[upper[0],upper[1],-45]];
        var count = Math.max(3, Math.round((w - 78) / 55));
        for (var j = 0; j <= count; j++) {
          var bx = 39 + (w - 78) * j / count;
          var phase = ((bx - 33) / step) % 1;
          var by = cubic(3,-1,9,3,phase);
          positions.push([bx,by,j % 2 ? 12 : -12]);
        }
        positions.push([w-upper[0],upper[1],45],[w-lower[0],lower[1],120]);
        positions.forEach(function (point, i) {
          var bulb = document.createElement('i');
          var color = colors[i % colors.length];
          bulb.style.setProperty('--x', point[0] + 'px');
          bulb.style.setProperty('--y', point[1] + 'px');
          bulb.style.setProperty('--angle', point[2] + 'deg');
          bulb.style.setProperty('--glass', color[0]);
          bulb.style.setProperty('--glass-shadow', color[1]);
          bulb.style.setProperty('--glass-highlight', color[2]);
          bulb.style.setProperty('--delay', (-i * 1.37) + 's');
          garland.append(bulb);
        });
      }
      layGarland();
      if ('ResizeObserver' in window) new ResizeObserver(layGarland).observe(garland);
      else addEventListener('resize', layGarland, { passive: true });
      addEventListener('site:theme', layGarland);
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
          host.prepend(branch);
        }
      }
      if (!matchMedia('(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)').matches) return;
      var hovered;
      document.addEventListener('pointermove', function (event) {
        if (currentTheme() !== 'winter' || event.pointerType !== 'mouse') return;
        var hit = Array.from(document.querySelectorAll('.winter-branch')).find(function (branch) {
          var rect = branch.getBoundingClientRect();
          return rect.width && event.clientX >= rect.left && event.clientX <= rect.right &&
            event.clientY >= rect.top && event.clientY <= rect.bottom;
        });
        if (hit === hovered) return;
        hovered?.classList.remove('is-swaying');
        hovered = hit;
        hovered?.classList.add('is-swaying');
      }, {passive: true});
      document.addEventListener('pointerleave', function () {
        hovered?.classList.remove('is-swaying');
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
