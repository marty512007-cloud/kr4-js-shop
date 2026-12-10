/*
  cart-drawer.js — корзина в выезжающей панели.
  Отдельной страницы заказа нет: кнопка «Корзина» в шапке на любой странице
  открывает панель <dialog>. В ней список растений с выбором размера горшка,
  промокод, расчёт суммы и форма оформления заказа.
  Панель собирается через JavaScript один раз; списки перерисовываются
  при событии cart:change.
*/

let cartDrawer = null;
let cartDrawerOpener = null;

// Короткий помощник для создания элементов:
// h('p', { className: 'text' }, 'Текст', дочерний элемент...)
function h(tag, attributes = {}, ...children) {
  const element = document.createElement(tag);
  Object.entries(attributes).forEach(([key, value]) => {
    if (key === 'className') {
      element.className = value;
    } else if (key === 'dataset') {
      Object.assign(element.dataset, value);
    } else if (value === true) {
      element.setAttribute(key, '');
    } else if (value !== false) {
      element.setAttribute(key, value);
    }
  });
  element.append(...children);
  return element;
}

// Поле формы с подписью и местом для ошибки
function createField(id, label, input, isRequired, hint) {
  const labelElement = h('label', { className: 'order-form__label', for: id }, label);
  if (isRequired) {
    labelElement.append(' ', h('span', { className: 'order-form__required', 'aria-hidden': 'true' }, '*'));
  }
  input.id = id;
  const describedBy = [`${id}-error`];
  const field = h('div', { className: 'order-form__field' }, labelElement, input);
  if (hint) {
    field.append(h('p', { className: 'order-form__hint', id: `${id}-hint` }, hint));
    describedBy.unshift(`${id}-hint`);
  }
  input.setAttribute('aria-describedby', describedBy.join(' '));
  field.append(h('p', { className: 'order-form__error', id: `${id}-error` }));
  return field;
}

function createSelect(name, options, selected) {
  const select = h('select', { className: 'order-form__input order-form__select', name });
  Object.entries(options).forEach(([value, text]) => {
    select.append(h('option', { value, selected: value === selected }, text));
  });
  return select;
}

function createCheckbox(id, name, value, label, isRequired) {
  const input = h('input', { className: 'order-form__checkbox', type: 'checkbox', id, name, value, required: isRequired });
  const labelElement = h('label', { className: 'order-form__label order-form__label--inline', for: id }, label);
  const field = h('div', { className: 'order-form__field order-form__field--checkbox' }, input, labelElement);
  if (isRequired) {
    labelElement.append(' ', h('span', { className: 'order-form__required', 'aria-hidden': 'true' }, '*'));
    input.setAttribute('aria-describedby', `${id}-error`);
    field.append(h('p', { className: 'order-form__error', id: `${id}-error` }));
  }
  return field;
}

// Форма оформления: те же поля, что были на странице «Оформить заказ»
function createCheckoutForm() {
  // Контакты
  const contacts = h('fieldset', { className: 'order-form__group' },
    h('legend', { className: 'order-form__legend' }, 'Контакты'),
    createField('checkout-name', 'Имя',
      h('input', { className: 'order-form__input', name: 'name', type: 'text', autocomplete: 'name', required: true }), true),
    createField('checkout-phone', 'Телефон',
      h('input', { className: 'order-form__input', name: 'phone', type: 'tel', inputmode: 'tel', autocomplete: 'tel', placeholder: '+7 (900) 000-00-00', required: true }),
      true, 'Формат: +7 (900) 000-00-00'),
    createField('checkout-email', 'E-mail',
      h('input', { className: 'order-form__input', name: 'email', type: 'email', autocomplete: 'email', placeholder: 'example@mail.ru' }),
      false, 'Пришлём на почту памятку по уходу')
  );

  // Получение
  const deliveryChoice = h('fieldset', { className: 'order-form__field order-form__choice' },
    h('legend', { className: 'order-form__label' }, 'Способ получения'),
    h('div', { className: 'segmented' },
      h('input', { className: 'segmented__input', type: 'radio', id: 'checkout-courier', name: 'delivery', value: 'courier', checked: true }),
      h('label', { className: 'segmented__label', for: 'checkout-courier' }, 'Курьер ', h('span', { className: 'segmented__note' }, 'от 390 ₽')),
      h('input', { className: 'segmented__input', type: 'radio', id: 'checkout-pickup', name: 'delivery', value: 'pickup' }),
      h('label', { className: 'segmented__label', for: 'checkout-pickup' }, 'Самовывоз ', h('span', { className: 'segmented__note' }, 'бесплатно'))
    )
  );

  const zoneOptions = {};
  Object.entries(deliveryZones).forEach(([key, zone]) => {
    zoneOptions[key] = `${zone.title} — ${formatPrice(zone.price)}, ${zone.time}`;
  });
  const zone = createField('checkout-zone', 'Зона доставки', createSelect('zone', zoneOptions, 'center'), false,
    `В пределах МКАД бесплатно при заказе от ${formatPrice(FREE_DELIVERY_FROM)}`);
  zone.classList.add('checkout__courier-only');

  const address = createField('checkout-address', 'Адрес доставки',
    h('input', { className: 'order-form__input', name: 'address', type: 'text', autocomplete: 'street-address', placeholder: 'Улица, дом, квартира', required: true }),
    true, 'При самовывозе не нужен');
  address.classList.add('checkout__courier-only');

  const dateInput = h('input', { className: 'order-form__input', name: 'date', type: 'date', required: true, min: getTodayString() });
  const date = createField('checkout-date', 'Дата', dateInput, true);
  const time = createField('checkout-time', 'Интервал', createSelect('time', deliveryTimes, '12-15'), false);

  const comment = createField('checkout-comment', 'Комментарий',
    h('textarea', { className: 'order-form__input order-form__textarea', name: 'comment', rows: '3', maxlength: '500', placeholder: 'Например: код домофона или куда поставить растение' }),
    false);

  const receiving = h('fieldset', { className: 'order-form__group' },
    h('legend', { className: 'order-form__legend' }, 'Получение'),
    deliveryChoice, zone, address,
    h('div', { className: 'order-form__row checkout__row' }, date, time),
    comment
  );

  // Дополнительные услуги
  const extras = h('ul', { className: 'order-form__extras' });
  Object.entries(orderExtras).forEach(([key, extra]) => {
    const item = createCheckbox(`checkout-${key}`, 'extras', key, `${extra.title} (+${formatPrice(extra.price)})`, false);
    extras.append(h('li', {}, item));
  });
  const services = h('fieldset', { className: 'order-form__group' },
    h('legend', { className: 'order-form__legend' }, 'Услуги'),
    extras
  );

  const agreement = createCheckbox('checkout-agreement', 'agreement', 'yes', 'Согласен на обработку персональных данных', true);

  return h('form', { className: 'order-form cart-drawer__form', id: 'checkout-form', action: '#', method: 'post', novalidate: true },
    h('h3', { className: 'cart-drawer__subtitle' }, 'Оформление заказа'),
    h('p', { className: 'order-form__hint' }, 'Поля со звёздочкой (*) обязательны. Оплата при получении: картой, наличными или по QR-коду.'),
    contacts, receiving, services, agreement,
    h('div', { className: 'order-form__actions' },
      h('button', { className: 'button button--primary button--large', type: 'submit' }, 'Оформить заказ'))
  );
}

// Пустая корзина: можно сразу выбрать растение, как в старой форме заказа
function createEmptyCart() {
  const options = { '': 'Выберите растение' };
  products.filter((item) => item.isAvailable).forEach((item) => {
    options[item.id] = `${item.title} — от ${formatPrice(calculateFinalPrice(item.price, item.discountPercent))}`;
  });
  const select = createSelect('plant', options, '');
  select.id = 'cart-quick-plant';

  return h('div', { className: 'cart__empty', id: 'cart-empty' },
    h('p', {}, 'Корзина пуста. Выберите растения в ', h('a', { href: `${BASE_PATH}catalog.html` }, 'каталоге'), ' или прямо здесь:'),
    h('form', { className: 'cart__quick-add', id: 'cart-quick-add', novalidate: true },
      h('label', { className: 'order-form__label', for: 'cart-quick-plant' }, 'Что заказываете'),
      h('div', { className: 'promo__row' }, select, h('button', { className: 'button button--primary', type: 'submit' }, 'Добавить')),
      h('p', { className: 'order-form__error', id: 'cart-quick-error', role: 'alert' })
    )
  );
}

// Экран после оформления: номер, состав, сумма, когда и куда привезут
function createConfirmation() {
  return h('div', { className: 'checkout-done', id: 'checkout-done', hidden: true, tabindex: '-1' },
    h('p', { className: 'checkout-done__title', id: 'checkout-done-title' }),
    h('p', { className: 'checkout-done__text', id: 'checkout-done-text' }),
    h('ul', { className: 'order-total__list', id: 'checkout-done-list' }),
    h('p', { className: 'order-total__sum', id: 'checkout-done-sum' }),
    h('p', { className: 'checkout-done__text', id: 'checkout-done-delivery' }),
    h('button', { className: 'button button--primary', type: 'button', id: 'checkout-done-close' }, 'Продолжить покупки')
  );
}

// Вызывается из form.js после успешной проверки формы, до очистки корзины
function showOrderConfirmation(form) {
  const result = calculateOrder(form);
  const orderNumber = String(Date.now()).slice(-6);
  const name = form.elements.name.value.trim();
  const isPickup = form.elements.delivery.value === 'pickup';
  const dateText = new Date(`${form.elements.date.value}T12:00`).toLocaleDateString('ru-RU', { day: 'numeric', month: 'long', weekday: 'long' });
  const timeText = deliveryTimes[form.elements.time.value];

  document.querySelector('#checkout-done-title').textContent = `Заказ №${orderNumber} оформлен`;
  document.querySelector('#checkout-done-text').textContent =
    `Спасибо, ${name}! Менеджер перезвонит в течение 15 минут, чтобы подтвердить заказ.`;

  const list = document.querySelector('#checkout-done-list');
  const fragment = document.createDocumentFragment();
  result.lines.forEach((line) => fragment.append(createTotalLine(line.text, line.amount)));
  fragment.append(createTotalLine(result.deliveryText, result.delivery === 0 ? 'бесплатно' : result.delivery));
  list.replaceChildren(fragment);

  document.querySelector('#checkout-done-sum').textContent = `Итого к оплате: ${formatPrice(result.total)}`;
  document.querySelector('#checkout-done-delivery').textContent = isPickup
    ? `Самовывоз из шоурума: ${dateText}, ${timeText}.`
    : `Доставка ${dateText}, ${timeText}, по адресу: ${form.elements.address.value.trim()}.`;

  cartDrawer.querySelector('#checkout-done').hidden = false;
  cartDrawer.classList.add('cart-drawer--done');
}

function hideOrderConfirmation() {
  if (cartDrawer) {
    cartDrawer.querySelector('#checkout-done').hidden = true;
    cartDrawer.classList.remove('cart-drawer--done');
  }
}

function createPromoForm() {
  const input = h('input', { className: 'order-form__input', id: 'promo-input', name: 'promo', type: 'text', autocomplete: 'off', placeholder: 'ПОДОКОННИК10', 'aria-describedby': 'promo-message' });
  return h('form', { className: 'promo', id: 'promo-form', novalidate: true },
    h('label', { className: 'order-form__label', for: 'promo-input' }, 'Промокод'),
    h('div', { className: 'promo__row' }, input, h('button', { className: 'button button--secondary', type: 'submit' }, 'Применить')),
    h('div', { className: 'promo__applied', id: 'promo-applied', hidden: true },
      h('span', { id: 'promo-applied-text' }),
      h('button', { className: 'cart__remove', type: 'button', id: 'promo-remove' }, 'Убрать')),
    h('p', { className: 'promo__message', id: 'promo-message', role: 'status' })
  );
}

function createCartDrawer() {
  const dialog = h('dialog', { className: 'cart-drawer', id: 'cart-drawer', 'aria-labelledby': 'cart-drawer-title' },
    h('div', { className: 'cart-drawer__head' },
      h('h2', { className: 'cart-drawer__title', id: 'cart-drawer-title', tabindex: '-1' }, 'Корзина'),
      h('button', { className: 'quick-view__close cart-drawer__close', type: 'button', 'aria-label': 'Закрыть корзину' }, '×')
    ),
    h('div', { className: 'cart-drawer__body' },
      createConfirmation(),
      createEmptyCart(),
      h('ul', { className: 'cart__list', id: 'cart-list' }),
      h('div', { className: 'cart-drawer__filled', id: 'cart-filled' },
        h('button', { className: 'cart__clear', type: 'button', id: 'cart-clear' }, 'Очистить корзину'),
        createPromoForm(),
        h('section', { className: 'order-total', 'aria-labelledby': 'order-total-title' },
          h('h3', { className: 'cart-drawer__subtitle', id: 'order-total-title' }, 'Ваш заказ'),
          h('ul', { className: 'order-total__list', id: 'order-total-list' }),
          h('p', { className: 'order-total__sum', id: 'order-total-sum', role: 'status' }),
          h('p', { className: 'order-total__note', id: 'order-total-note' })
        ),
        createCheckoutForm()
      )
    )
  );

  document.body.append(dialog);

  dialog.querySelector('.cart-drawer__close').addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', (event) => {
    if (event.target === dialog) {
      dialog.close();
    }
  });
  dialog.addEventListener('close', () => {
    if (cartDrawerOpener && document.body.contains(cartDrawerOpener)) {
      cartDrawerOpener.focus();
    }
  });

  return dialog;
}

// Одна строка корзины: название, размер, количество, сумма
function createCartLine(line) {
  const item = findProduct(line.id);
  const sizePrice = getSizePrice(item, line.size);
  const data = { id: item.id, size: line.size };

  const sizeSelect = h('select', { className: 'cart__size', dataset: data, 'aria-label': `Размер горшка: ${item.title}` });
  Object.entries(potSizes).forEach(([size, info]) => {
    sizeSelect.append(h('option', { value: size, selected: size === line.size }, info.label));
  });

  return h('li', { className: 'cart__item' },
    h('a', { className: 'cart__title', href: BASE_PATH + item.url }, item.title),
    sizeSelect,
    h('p', { className: 'cart__price' }, `${formatPrice(sizePrice)} × ${line.quantity} = ${formatPrice(sizePrice * line.quantity)}`),
    h('div', { className: 'cart__controls' },
      h('button', { className: 'cart__button', type: 'button', dataset: { ...data, action: 'decrease' }, 'aria-label': `Уменьшить количество: ${item.title}, ${line.size}` }, '−'),
      h('span', { className: 'cart__quantity' }, String(line.quantity)),
      h('button', { className: 'cart__button', type: 'button', dataset: { ...data, action: 'increase' }, disabled: line.quantity >= MAX_QUANTITY, 'aria-label': `Увеличить количество: ${item.title}, ${line.size}` }, '+'),
      h('button', { className: 'cart__remove', type: 'button', dataset: { ...data, action: 'remove' }, 'aria-label': `Удалить из корзины: ${item.title}, ${line.size}` }, 'Удалить')
    )
  );
}

function renderPromo() {
  const applied = document.querySelector('#promo-applied');
  const row = document.querySelector('.promo__row');
  applied.hidden = !activePromo;
  row.hidden = Boolean(activePromo);
  document.querySelector('#promo-applied-text').textContent = activePromo
    ? `${activePromo}: ${promoCodes[activePromo].title}`
    : '';
}

function renderCartDrawer() {
  if (!cartDrawer) {
    return;
  }
  const list = cartDrawer.querySelector('#cart-list');
  const isEmpty = cart.length === 0;

  const fragment = document.createDocumentFragment();
  cart.forEach((line) => fragment.append(createCartLine(line)));
  list.replaceChildren(fragment);

  const isDone = cartDrawer.classList.contains('cart-drawer--done');
  list.hidden = isEmpty || isDone;
  cartDrawer.querySelector('#cart-empty').hidden = !isEmpty || isDone;
  cartDrawer.querySelector('#cart-filled').hidden = isEmpty || isDone;

  renderPromo();
  renderOrderTotal(cartDrawer.querySelector('#checkout-form'));
}

function openCartDrawer(opener) {
  cartDrawerOpener = opener;
  hideOrderConfirmation();
  renderCartDrawer();
  cartDrawer.showModal();
  cartDrawer.querySelector('#cart-drawer-title').focus();
}

function initCartDrawer() {
  cartDrawer = createCartDrawer();
  const list = cartDrawer.querySelector('#cart-list');
  const checkoutForm = cartDrawer.querySelector('#checkout-form');
  const promoForm = cartDrawer.querySelector('#promo-form');
  const promoInput = cartDrawer.querySelector('#promo-input');
  const promoMessage = cartDrawer.querySelector('#promo-message');

  document.querySelectorAll('.cart-link').forEach((button) => {
    button.addEventListener('click', () => openCartDrawer(button));
  });

  // Кнопки «−», «+», «Удалить» — один обработчик на весь список
  list.addEventListener('click', (event) => {
    const button = event.target.closest('[data-action]');
    if (!button) {
      return;
    }
    const { id, size, action } = button.dataset;
    const line = findCartLine(id, size);
    const changes = { increase: line.quantity + 1, decrease: line.quantity - 1, remove: 0 };
    setCartQuantity(id, size, changes[action]);

    // Список перерисован — возвращаем фокус на ту же кнопку или на заголовок
    const sameButton = list.querySelector(`[data-action="${action}"][data-id="${id}"][data-size="${size}"]`);
    const target = sameButton && !sameButton.disabled ? sameButton : cartDrawer.querySelector('#cart-drawer-title');
    target.focus();
  });

  list.addEventListener('change', (event) => {
    const select = event.target.closest('.cart__size');
    if (select) {
      setCartSize(select.dataset.id, select.dataset.size, select.value);
      const moved = list.querySelector(`.cart__size[data-id="${select.dataset.id}"][data-size="${select.value}"]`);
      if (moved) {
        moved.focus();
      }
    }
  });

  cartDrawer.querySelector('#cart-clear').addEventListener('click', () => {
    clearCart();
    cartDrawer.querySelector('#cart-drawer-title').focus();
  });

  promoForm.addEventListener('submit', (event) => {
    event.preventDefault();
    const result = applyPromo(promoInput.value);
    promoMessage.textContent = result.message;
    promoMessage.classList.toggle('promo__message--error', !result.ok);
    promoInput.setAttribute('aria-invalid', String(!result.ok));
    if (result.ok) {
      promoInput.value = '';
      renderCartDrawer();
      cartDrawer.querySelector('#promo-remove').focus();
    } else {
      promoInput.focus();
    }
  });

  cartDrawer.querySelector('#promo-remove').addEventListener('click', () => {
    removePromo();
    promoMessage.textContent = 'Промокод убран';
    promoMessage.classList.remove('promo__message--error');
    renderCartDrawer();
    promoInput.focus();
  });

  // Быстрое добавление растения в пустую корзину
  const quickAdd = cartDrawer.querySelector('#cart-quick-add');
  const quickPlant = cartDrawer.querySelector('#cart-quick-plant');
  const quickError = cartDrawer.querySelector('#cart-quick-error');
  quickAdd.addEventListener('submit', (event) => {
    event.preventDefault();
    if (quickPlant.value === '') {
      quickError.textContent = 'Выберите растение из списка';
      quickPlant.setAttribute('aria-invalid', 'true');
      quickPlant.focus();
      return;
    }
    quickError.textContent = '';
    quickPlant.removeAttribute('aria-invalid');
    addToCart(quickPlant.value);
    quickPlant.value = '';
    cartDrawer.querySelector('.cart__size').focus();
  });

  cartDrawer.querySelector('#checkout-done-close').addEventListener('click', () => cartDrawer.close());

  // Поля зоны и адреса нужны только для курьера
  const updateCourierFields = () => {
    const isCourier = checkoutForm.elements.delivery.value === 'courier';
    checkoutForm.querySelectorAll('.checkout__courier-only').forEach((field) => {
      field.hidden = !isCourier;
    });
  };
  checkoutForm.addEventListener('change', updateCourierFields);
  checkoutForm.addEventListener('reset', () => setTimeout(updateCourierFields));
  updateCourierFields();

  // Доставка, зона и услуги меняют сумму
  checkoutForm.addEventListener('change', () => renderOrderTotal(checkoutForm));
  checkoutForm.addEventListener('reset', () => setTimeout(() => renderOrderTotal(checkoutForm)));

  document.addEventListener('cart:change', renderCartDrawer);
  renderCartDrawer();
}
