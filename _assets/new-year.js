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
