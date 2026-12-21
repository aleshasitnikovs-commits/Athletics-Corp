const form = document.querySelector('#studio-pilot-form');
const contact = document.querySelector('[data-pilot-email]');
const status = form.querySelector('[data-pilot-status]');
const manual = form.dataset.delivery === 'email';
const draft = form.querySelector('[data-pilot-draft]');
if (manual) {
  form.querySelector('[type=submit]').textContent = 'Скопировать запрос и открыть почту';
  form.querySelector('#studio-pilot-help').textContent = 'Заполните поля. Вставьте скопированный текст в письмо и отправьте его из почтового приложения. Фото клиентов не нужны.';
}
let key = manual ? null : crypto.randomUUID();
let busy = false;
const inputs = form.elements;
const fields = [
  ['name', 'Имя'], ['studio', 'Студия или компания'], ['contact', 'Телефон или Telegram'],
  ['branches', 'Число филиалов'], ['comment', 'Комментарий'],
];
function goal(name, params) {
  try { window.acGoal?.(name, undefined, params); } catch {}
}

document.querySelectorAll('a[href="#pilot"]').forEach((link) => {
  link.addEventListener('click', () => goal('pilot_cta_click', {placement: link.closest('#case') ? 'case' : link.closest('#hdr') ? 'header' : 'intro'}));
});
contact.addEventListener('click', () => goal('pilot_email_click'));

let started = false;
function markStarted() {
  if (started) return;
  started = true;
  goal('pilot_form_start');
}

form.addEventListener('input', ({target}) => {
  markStarted();
  draft.hidden = true;
  if (!manual) key = crypto.randomUUID();
  target.removeAttribute('aria-invalid');
  if (target.getAttribute('aria-describedby') === status.id) target.removeAttribute('aria-describedby');
  status.textContent = '';
});

function invalidField() {
  for (const [key, label] of fields) {
    const field = inputs.namedItem(key);
    if (field.required && !field.value.trim()) return [field, 'Заполните поле «' + label + '».'];
    if (!field.validity.valid) return [field, 'Проверьте поле «' + label + '».'];
  }
  if (!inputs.consent.checked) return [inputs.consent, 'Подтвердите согласие на обработку данных.'];
  return null;
}

form.addEventListener('submit', async event => {
  event.preventDefault();
  if (busy) return;
  markStarted();
  goal('pilot_form_attempt');
  const invalid = invalidField();
  if (invalid) {
    const [field, error] = invalid;
    status.textContent = error;
    field.setAttribute('aria-invalid', 'true');
    if (!field.hasAttribute('aria-describedby')) field.setAttribute('aria-describedby', status.id);
    goal('pilot_form_error', {kind: 'validation'});
    field.focus();
    return;
  }

  const values = Object.fromEntries(fields.map(([key]) => [key, inputs.namedItem(key).value.trim()]));
  if (manual) {
    const lines = fields.filter(([key]) => values[key]).map(([key,label]) => label + ': ' + values[key]);
    lines.push('Согласие на обработку данных для ответа на запрос подтверждено.', 'Страница: /biznes/');
    for (const [tag,value] of Object.entries(window.acEntry?.tags || {})) {
      if (/^utm_(source|medium|campaign|content|term)$/.test(tag) && /^[a-z0-9._-]{1,80}$/i.test(value) && !/[0-9]{7}/.test(value)) lines.push(tag + ': ' + value);
    }
    const area = draft.querySelector('textarea');
    area.value = lines.join('\n');
    draft.hidden = false;
    goal('pilot_mail_prepared');
    try {
      await navigator.clipboard.writeText(area.value);
      goal('pilot_mail_copy');
      status.textContent = 'Текст скопирован. Вставьте его в письмо и отправьте на ac@athleticscorp.ru.';
      window.location.href = contact.href;
    } catch {
      area.focus();
      area.select();
      status.textContent = 'Скопируйте выделенный текст и отправьте его на ac@athleticscorp.ru с темой «Пилот для студии».';
    }
    return;
  }
  const payload = JSON.stringify({ ...values, key, consent: true, tags: window.acEntry?.tags || {} });
  const button = form.querySelector('[type=submit]');
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 12000);
  busy = true;
  button.disabled = true;
  for (const field of inputs) field.disabled = true;
  status.textContent = 'Отправляем запрос…';
  let accepted = false;
  try {
    const response = await fetch(form.action, {
      method: 'POST', headers: {'Content-Type': 'application/json'}, body: payload,
      signal: controller.signal, credentials: 'omit', referrerPolicy: 'no-referrer', redirect: 'error',
    });
    if (response.status === 400) {
      status.textContent = 'Проверьте поля и число филиалов. Можно написать на ac@athleticscorp.ru.';
      goal('pilot_form_error', {kind: 'validation'});
      return;
    }
    if (![200, 201].includes(response.status) || (await response.json()).accepted !== true) throw new Error();
    accepted = true;
    form.reset();
    status.textContent = 'Заявка принята. Команда свяжется с вами по указанному контакту.';
    button.textContent = 'Запрос принят';
    if (response.status === 201) goal('pilot_request_accepted');
  } catch {
    status.textContent = 'Не удалось подтвердить приём. Повторите попытку или напишите на ac@athleticscorp.ru.';
    goal('pilot_form_error', {kind: 'network'});
  } finally {
    clearTimeout(timeout);
    if (!accepted) {
      busy = false;
      for (const field of inputs) field.disabled = false;
    }
  }
});

form.hidden = false;
