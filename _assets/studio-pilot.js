const form = document.querySelector('#studio-pilot-form');
const contact = document.querySelector('[data-pilot-email]');
const status = form.querySelector('[data-pilot-status]');
const draft = form.querySelector('[data-pilot-draft]');
const draftText = draft.querySelector('textarea');
const copy = form.querySelector('[data-copy-pilot]');
const inputs = form.elements;
const fields = [
  ['name', 'Имя'], ['studio', 'Студия или компания'], ['contact', 'Телефон или Telegram'],
  ['branches', 'Число филиалов'], ['comment', 'Комментарий'],
];
function goal(name, params) {
  window.acGoal?.(name, undefined, params);
}

document.querySelectorAll('a[href="#pilot"]').forEach((link) => {
  link.addEventListener('click', () => goal('pilot_cta_click', {placement: link.closest('#case') ? 'case' : 'intro'}));
});
contact.addEventListener('click', () => goal('pilot_email_click'));

let started = false;
function markStarted() {
  if (started) return;
  started = true;
  goal('pilot_form_start');
}

form.addEventListener('input', ({target}) => {
  if (target !== draftText) markStarted();
  target.removeAttribute('aria-invalid');
  if (target.getAttribute('aria-describedby') === status.id) target.removeAttribute('aria-describedby');
  draft.hidden = true;
  copy.hidden = true;
  draftText.value = '';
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

form.addEventListener('submit', event => {
  event.preventDefault();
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

  const lines = fields.map(([key, label]) => [label, inputs.namedItem(key).value.trim()])
    .filter(([, value]) => value)
    .map(([label, value]) => label + ': ' + value);
  lines.push('', 'Согласие на обработку персональных данных для ответа на запрос: подтверждено.');
  const entry = window.acEntry;
  if (entry) {
    lines.push('', 'Страница: /biznes/', 'Страница входа: ' + entry.page);
    for (const [key, value] of Object.entries(entry.tags || {})) lines.push(key + ': ' + value);
  }
  draftText.value = lines.join('\r\n');
  draft.hidden = false;
  copy.hidden = false;
  goal('pilot_mail_prepared');
  try {
    const body = draftText.value;
    const uri = contact.href + '&body=' + encodeURIComponent(body.toWellFormed ? body.toWellFormed() : body);
    if (uri.length > 1800) {
      draft.hidden = false;
      status.textContent = 'Письмо получилось длинным. Скопируйте текст и вставьте его в письмо на ac@athleticscorp.ru.';
      return;
    }
    status.textContent = 'Отправьте письмо в почтовом приложении. Если оно не открылось, скопируйте текст и напишите на ac@athleticscorp.ru.';
    window.location.href = uri;
  } catch {
    goal('pilot_form_error', {kind: 'mail_link'});
    draft.hidden = false;
    status.textContent = 'Не удалось открыть почту. Скопируйте текст и напишите на ac@athleticscorp.ru.';
  }
});

copy.addEventListener('click', async () => {
  try {
    await navigator.clipboard.writeText(draftText.value);
    goal('pilot_mail_copy');
    status.textContent = 'Текст скопирован. Вставьте его в письмо на ac@athleticscorp.ru с темой «Пилот для студии».';
  } catch {
    draft.hidden = false;
    draftText.focus();
    draftText.select();
    status.textContent = 'Скопируйте выделенный текст и вставьте его в письмо на ac@athleticscorp.ru.';
  }
});

form.hidden = false;
