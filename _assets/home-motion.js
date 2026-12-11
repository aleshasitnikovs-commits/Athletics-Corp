import {prepareSectionWaves} from './home-waves.js?v=20261130-1';

const root = document.documentElement;
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)');
const desktop = matchMedia('(min-width: 861px)');
const opening = document.querySelector('.home-opening');
const company = document.querySelector('.home-company');
const scene = document.querySelector('.home-scene');
const stage = document.querySelector('.home-stage');
const figure = document.querySelector('.home-motion');
const tagline = figure.querySelector('.home-tagline');
function arrangeScene() {
  opening.classList.toggle('home-panoramic', desktop.matches);
  if (desktop.matches) stage.append(scene);
  else figure.prepend(scene);
}

function prepareSectionMotion() {
  if (!('IntersectionObserver' in window)) return;
  const observer = new IntersectionObserver(entries => {
    for (const {target, isIntersecting} of entries) {
      if (!isIntersecting) continue;
      target.classList.add('has-entered');
      observer.unobserve(target);
    }
  }, {threshold: .18});
  for (const visual of document.querySelectorAll('[data-home-motion]')) observer.observe(visual);
}

function prepareInstituteMarks() {
  if (!('IntersectionObserver' in window)) return;
  const section = document.getElementById('institute');
  if (!section) return;
  let visible = false;
  let requested = false;
  function start() {
    if (!visible || requested || reduceMotion.matches) return;
    requested = true;
    observer.disconnect();
    reduceMotion.removeEventListener('change', start);
    import('./3d/brand-marks.js?v=20261130-1')
      .then(module => module.startBrandMarks(section, reduceMotion))
      .catch(error => console.warn('Логотипы главной: показаны статичные знаки', error));
  }
  const observer = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    start();
  });
  observer.observe(section);
  reduceMotion.addEventListener('change', start);
}

function prepareObservation() {
  const chapter = window.CH = {ch3: 0};
  let pending = false;
  function readPosition() {
    pending = false;
    const viewport = document.documentElement.clientHeight;
    const top = company.getBoundingClientRect().top;
    const progress = Math.max(0, Math.min(1, (viewport * .93 - top) / (viewport * .8)));
    const wide = desktop.matches;
    chapter.ch3 = wide ? progress * progress * (3 - 2 * progress) * .60 : 0;

    // На широком экране подпись уходит с началом смены ракурса.
    // На телефоне она остаётся читаемой, пока фигура и подпись в кадре.
    const edge = wide ? top : tagline.parentElement.getBoundingClientRect().top;
    const end = viewport * (wide ? .73 : .22);
    const range = viewport * (wide ? .21 : .24);
    const opacity = Math.max(0, Math.min(1, (edge - end) / range));
    tagline.style.opacity = opacity * opacity * (3 - 2 * opacity);
  }
  function queuePosition() {
    if (pending) return;
    pending = true;
    requestAnimationFrame(readPosition);
  }
  addEventListener('scroll', queuePosition, {passive: true});
  addEventListener('resize', queuePosition, {passive: true});
  desktop.addEventListener('change', queuePosition);
  readPosition();
}

arrangeScene();
desktop.addEventListener('change', arrangeScene);
prepareInstituteMarks();
if (!reduceMotion.matches) {
  // The winter shell reveals sections with its own snow particles. Other
  // themes keep the original point-field wave unchanged.
  if (root.dataset.siteTheme !== 'winter') prepareSectionWaves(reduceMotion);
  prepareSectionMotion();
  prepareObservation();
  const startScene = () => import('./3d/hero-scene.js?v=20261208-2').catch(() => {
    root.classList.add('no-webgl', 'story-static');
    window.__reveal(true);
  });
  if (root.classList.contains('home-intro-active')) startScene();
  else {
    // Leave the first content paint and initial interaction ahead of WebGL setup.
    let scheduled = false;
    const schedule = () => {
      if (scheduled) return;
      scheduled = true;
      setTimeout(() => {
        if (typeof requestIdleCallback === 'function') requestIdleCallback(startScene, {timeout: 1000});
        else startScene();
      }, 800);
    };
    try {
      const observer = new PerformanceObserver(list => {
        if (list.getEntries().some(entry => entry.name === 'first-contentful-paint')) {
          observer.disconnect();
          schedule();
        }
      });
      observer.observe({type: 'paint', buffered: true});
      // On a slow first paint don't let a short timer start WebGL before the text.
      setTimeout(() => { observer.disconnect(); schedule(); }, 6000);
    } catch (_) { schedule(); }
  }
}
