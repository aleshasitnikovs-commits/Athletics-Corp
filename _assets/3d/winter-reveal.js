// Capture the last blue frame before the main scene changes its palette.
export function sweepWinterIntro(source) {
  const width = window.innerWidth;
  const height = window.innerHeight;
  if (!width || !height) return;
  const scale = Math.min(1, 1200 / Math.max(width, height));
  const frame = document.createElement('canvas');
  frame.width = Math.round(width * scale);
  frame.height = Math.round(height * scale);
  const ctx = frame.getContext('2d');
  if (!ctx) return;
  const rect = source.getBoundingClientRect();
  ctx.fillStyle = '#080f24';
  ctx.fillRect(0, 0, frame.width, frame.height);
  ctx.drawImage(source, rect.x * scale, rect.y * scale, rect.width * scale, rect.height * scale);

  const layer = document.createElement('div');
  layer.className = 'winter-reveal';
  layer.setAttribute('aria-hidden', 'true');
  layer.append(frame);
  const gust = document.createElement('div');
  gust.className = 'winter-gust';
  for (let i = 0; i < (width < 600 ? 33 : 68); i++) {
    const flake = document.createElement('i');
    flake.style.left = (Math.random() * 100) + '%';
    flake.style.top = (Math.random() * 100) + '%';
    flake.style.setProperty('--flake-size', (2 + Math.random() * 4) + 'px');
    flake.style.setProperty('--flake-angle', (Math.random() * 60) + 'deg');
    gust.append(flake);
  }
  layer.append(gust);
  frame.addEventListener('animationend', () => layer.remove(), {once: true});
  document.body.append(layer);
  setTimeout(() => layer.remove(), 2200);
}
