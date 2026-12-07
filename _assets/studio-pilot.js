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

form.addEventListener('input', ({target}) => {
  target.removeAttribute('aria-invalid');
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
  const invalid = invalidField();
  if (invalid) {
    const [field, error] = invalid;
    status.textContent = error;
    field.setAttribute('aria-invalid', 'true');
    field.focus();
    return;
  }

  const lines = fields.map(([key, label]) => [label, inputs.namedItem(key).value.trim()])
    .filter(([, value]) => value)
    .map(([label, value]) => label + ': ' + value);
  lines.push('', 'Согласие на обработку персональных данных для ответа на запрос: подтверждено.');
  draftText.value = lines.join('\r\n');
  copy.hidden = false;
  try {
    const uri = contact.href + '&body=' + encodeURIComponent(lines.join('\r\n').toWellFormed());
    if (uri.length > 1800) {
      draft.hidden = false;
      status.textContent = 'Письмо получилось длинным. Скопируйте текст и вставьте его в письмо на ac@athleticscorp.ru.';
      return;
    }
    status.textContent = 'Отправьте письмо в почтовом приложении. Если оно не открылось, скопируйте текст и напишите на ac@athleticscorp.ru.';
    window.location.href = uri;
  } catch {
    draft.hidden = false;
    status.textContent = 'Не удалось открыть почту. Скопируйте текст и напишите на ac@athleticscorp.ru.';
  }
});

copy.addEventListener('click', async () => {
  try {
    await navigator.clipboard.writeText(draftText.value);
    status.textContent = 'Текст скопирован. Вставьте его в письмо на ac@athleticscorp.ru с темой «Пилот для студии».';
  } catch {
    draft.hidden = false;
    draftText.focus();
    draftText.select();
    status.textContent = 'Скопируйте выделенный текст и вставьте его в письмо на ac@athleticscorp.ru.';
  }
});

form.hidden = false;
