/*
  form.js — валидация форм и сообщения на странице.
  Формы: быстрая заявка (#quick-form), заказ (#order-form), обратная связь (#feedback-form).
  Ошибки выводятся текстом под полем, итог — в блоке .form-message.
  alert() не используется, данные пользователя выводятся только через textContent.
*/

const NAME_PATTERN = /^[A-Za-zА-Яа-яЁё][A-Za-zА-Яа-яЁё\s-]*$/;
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[A-Za-zА-Яа-яЁё]{2,}$/;

// Сегодняшняя дата в формате поля date: ГГГГ-ММ-ДД
function getTodayString() {
  const today = new Date();
  const pad = (number) => String(number).padStart(2, '0');
  return `${today.getFullYear()}-${pad(today.getMonth() + 1)}-${pad(today.getDate())}`;
}

// Телефон из любых цифр → +7 (900) 000-00-00
function formatPhone(value) {
  let digits = value.replace(/\D/g, '');
  if (digits === '') {
    return '';
  }
  if (digits.startsWith('8')) {
    digits = `7${digits.slice(1)}`;
  }
  if (!digits.startsWith('7')) {
    digits = `7${digits}`;
  }
  digits = digits.slice(0, 11);

  const code = digits.slice(1, 4);
  const first = digits.slice(4, 7);
  const second = digits.slice(7, 9);
  const third = digits.slice(9, 11);

  let result = '+7';
  if (code) {
    result += ` (${code}`;
  }
  if (code.length === 3) {
    result += ')';
  }
  if (first) {
    result += ` ${first}`;
  }
  if (second) {
    result += `-${second}`;
  }
  if (third) {
    result += `-${third}`;
  }
  return result;
}

// Правила проверки по имени поля (атрибут name).
// Функция возвращает текст ошибки или пустую строку, если всё верно.
const fieldValidators = {
  name(field) {
    const value = field.value.trim();
    if (value === '') {
      return 'Введите имя';
    }
    if (value.length < 2) {
      return 'Имя должно содержать минимум 2 буквы';
    }
    if (value.length > 50) {
      return 'Имя слишком длинное: не больше 50 символов';
    }
    if (!NAME_PATTERN.test(value)) {
      return 'Имя может содержать только буквы, пробел и дефис';
    }
    return '';
  },

  phone(field) {
    const digits = field.value.replace(/\D/g, '');
    if (digits === '') {
      return field.required ? 'Введите телефон' : '';
    }
    if (digits.length !== 11 || !digits.startsWith('7')) {
      return 'Введите телефон полностью: +7 (900) 000-00-00';
    }
    return '';
  },

  email(field) {
    const value = field.value.trim();
    if (value === '') {
      return field.required ? 'Введите e-mail' : '';
    }
    if (!EMAIL_PATTERN.test(value)) {
      return 'Пожалуйста, введите корректный email, например example@mail.ru';
    }
    return '';
  },

  plant(field) {
    if (field.required && field.value === '') {
      return 'Выберите растение из списка';
    }
    return '';
  },

  topic(field) {
    if (field.required && field.value === '') {
      return 'Выберите тему обращения';
    }
    return '';
  },

  message(field) {
    const length = field.value.trim().length;
    if (length === 0) {
      return 'Напишите сообщение';
    }
    if (length < 10) {
      return `Слишком коротко: ещё ${10 - length} ${pluralize(10 - length, 'символ', 'символа', 'символов')}`;
    }
    return '';
  },

  quantity(field) {
    const raw = field.value.trim();
    const value = Number(raw);
    if (raw === '') {
      return 'Укажите количество';
    }
    if (!Number.isInteger(value) || value < 1 || value > 10) {
      return 'Количество — целое число от 1 до 10';
    }
    return '';
  },

  date(field) {
    if (field.value === '') {
      return 'Выберите дату доставки';
    }
    if (field.value < getTodayString()) {
      return 'Дата уже прошла, выберите сегодняшнюю или более позднюю';
    }
    return '';
  },

  address(field) {
    if (field.disabled) {
      return '';
    }
    const value = field.value.trim();
    if (value === '') {
      return 'Укажите адрес доставки или выберите самовывоз';
    }
    if (value.length < 5) {
      return 'Адрес слишком короткий: укажите улицу и дом';
    }
    return '';
  },

  agreement(field) {
    return field.checked ? '' : 'Нужно согласие, чтобы отправить форму';
  }
};

function validateField(field) {
  const validator = fieldValidators[field.name];
  return validator ? validator(field) : '';
}

// Показать или убрать ошибку у поля
function showFieldState(field, message) {
  const error = document.querySelector(`#${field.id}-error`);
  const isValid = message === '';

  field.classList.toggle('order-form__input--invalid', !isValid);
  field.classList.toggle('order-form__input--valid', isValid && field.type !== 'checkbox' && field.value !== '');

  if (isValid) {
    field.removeAttribute('aria-invalid');
  } else {
    field.setAttribute('aria-invalid', 'true');
  }
  if (error) {
    error.textContent = message;
  }
  return isValid;
}

function checkField(field) {
  return showFieldState(field, validateField(field));
}

function clearFieldState(field) {
  field.classList.remove('order-form__input--invalid', 'order-form__input--valid');
  field.removeAttribute('aria-invalid');
  const error = document.querySelector(`#${field.id}-error`);
  if (error) {
    error.textContent = '';
  }
}

// Общее сообщение формы: успех или список проблем
function getFormMessage(form) {
  let message = form.querySelector('.form-message');
  if (!message) {
    message = document.createElement('div');
    message.className = 'form-message';
    message.setAttribute('role', 'status');
    message.hidden = true;
    const actions = form.querySelector('.order-form__actions');
    form.insertBefore(message, actions);
  }
  return message;
}

function showFormMessage(form, text, type) {
  const message = getFormMessage(form);
  message.textContent = text;
  message.classList.toggle('form-message--success', type === 'success');
  message.classList.toggle('form-message--error', type === 'error');
  message.hidden = false;
}

function hideFormMessage(form) {
  const message = form.querySelector('.form-message');
  if (message) {
    message.hidden = true;
  }
}

// Текст после успешной отправки. Имя пользователя выводится через textContent
function getSuccessText(form) {
  const nameField = form.elements.name;
  const name = nameField ? nameField.value.trim() : '';
  const greeting = name ? `Спасибо, ${name}!` : 'Спасибо!';
  const texts = {
    'quick-form': 'Ваша заявка отправлена, перезвоним в течение 15 минут.',
    'order-form': 'Заказ оформлен, менеджер перезвонит для подтверждения.',
    'feedback-form': 'Сообщение отправлено, ответим в течение рабочего дня.'
  };
  return `${greeting} ${texts[form.id] || 'Форма отправлена.'}`;
}

function initForm(form) {
  const fields = Array.from(form.elements).filter((element) => fieldValidators[element.name] && element.id);

  // Пока нажата кнопка отправки, проверку по blur пропускаем:
  // иначе текст ошибки сдвинет кнопку и клик «промахнётся».
  // Поля всё равно проверятся при отправке.
  let isPressingSubmit = false;
  form.querySelectorAll('[type="submit"]').forEach((button) => {
    button.addEventListener('pointerdown', () => {
      isPressingSubmit = true;
    });
  });
  document.addEventListener('pointerup', () => {
    setTimeout(() => {
      isPressingSubmit = false;
    });
  });

  fields.forEach((field) => {
    const isChoice = field.type === 'checkbox' || field.tagName === 'SELECT' || field.type === 'date';
    const eventName = isChoice ? 'change' : 'input';

    // Пока поле с ошибкой, проверяем при каждом изменении — ошибка исчезает сразу
    field.addEventListener(eventName, () => {
      hideFormMessage(form);
      if (field.getAttribute('aria-invalid') === 'true' || isChoice) {
        checkField(field);
      }
    });

    // После ухода с заполненного поля
    field.addEventListener('blur', () => {
      if (!isPressingSubmit && field.value !== '' && field.type !== 'checkbox') {
        checkField(field);
      }
    });
  });

  // Маска телефона: при вводе цифры сразу раскладываются по формату
  const phone = form.elements.phone;
  if (phone) {
    phone.addEventListener('input', (event) => {
      if (event.inputType && event.inputType.startsWith('delete')) {
        return;
      }
      phone.value = formatPhone(phone.value);
    });
  }

  form.addEventListener('submit', (event) => {
    // Сервер пока не подключён, поэтому отправку отменяем
    event.preventDefault();

    const invalidFields = fields.filter((field) => !checkField(field));

    if (invalidFields.length > 0) {
      const count = invalidFields.length;
      showFormMessage(
        form,
        `Форма не отправлена: проверьте ${count} ${pluralize(count, 'поле', 'поля', 'полей')}.`,
        'error'
      );
      invalidFields[0].focus();
      return;
    }

    const successText = getSuccessText(form);
    form.reset();

    if (form.id === 'order-form' && typeof clearCart === 'function') {
      clearCart();
    }

    const dialog = form.closest('dialog');
    if (dialog) {
      dialog.close();
      showToast(successText);
      return;
    }
    showFormMessage(form, successText, 'success');
  });

  form.addEventListener('reset', () => {
    // reset срабатывает до очистки полей, поэтому ждём следующий шаг
    setTimeout(() => {
      fields.forEach(clearFieldState);
      hideFormMessage(form);
      updateAddressField();
    });
  });
}

// ---------- Страница заказа ----------

// При самовывозе адрес не нужен: поле отключается
function updateAddressField() {
  const address = document.querySelector('#order-address');
  const pickup = document.querySelector('#delivery-pickup');
  if (!address || !pickup) {
    return;
  }
  address.disabled = pickup.checked;
  if (address.disabled) {
    clearFieldState(address);
  }
}

function initOrderPage() {
  const orderPlant = document.querySelector('#order-plant');
  const orderDate = document.querySelector('#order-date');

  // Растение из ссылки order.html?plant=monstera выбирается автоматически
  if (orderPlant) {
    const plant = new URLSearchParams(window.location.search).get('plant');
    const option = Array.from(orderPlant.options).find((item) => item.value === plant);
    if (option) {
      orderPlant.value = plant;
    }
  }

  // Нельзя выбрать прошедшую дату доставки
  if (orderDate) {
    orderDate.min = getTodayString();
  }

  document.querySelectorAll('input[name="delivery"]').forEach((radio) => {
    radio.addEventListener('change', updateAddressField);
  });
  updateAddressField();
}

function initForms() {
  document.querySelectorAll('form.order-form').forEach(initForm);
  initOrderPage();
}
