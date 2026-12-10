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

function createCheckoutForm() {
  const delivery = h('fieldset', { className: 'order-form__field order-form__choice' },
    h('legend', { className: 'order-form__label' }, 'Способ получения'),
    h('div', { className: 'segmented' },
      h('input', { className: 'segmented__input', type: 'radio', id: 'checkout-courier', name: 'delivery', value: 'courier', checked: true }),
      h('label', { className: 'segmented__label', for: 'checkout-courier' }, 'Курьер ', h('span', { className: 'segmented__note' }, 'от 390 ₽')),
      h('input', { className: 'segmented__input', type: 'radio', id: 'checkout-pickup', name: 'delivery', value: 'pickup' }),
      h('label', { className: 'segmented__label', for: 'checkout-pickup' }, 'Самовывоз ', h('span', { className: 'segmented__note' }, 'бесплатно'))
    )
  );

  const extras = h('ul', { className: 'order-form__extras' });
  Object.entries(orderExtras).forEach(([key, extra]) => {
    extras.append(h('li', { className: 'order-form__field order-form__field--checkbox' },
      h('input', { className: 'order-form__checkbox', type: 'checkbox', id: `checkout-${key}`, name: 'extras', value: key }),
      h('label', { className: 'order-form__label order-form__label--inline', for: `checkout-${key}` }, `${extra.title} (+${formatPrice(extra.price)})`)
    ));
  });

  const name = createField('checkout-name', 'Имя',
    h('input', { className: 'order-form__input', name: 'name', type: 'text', autocomplete: 'name', required: true }), true);
  const phone = createField('checkout-phone', 'Телефон',
    h('input', { className: 'order-form__input', name: 'phone', type: 'tel', inputmode: 'tel', autocomplete: 'tel', placeholder: '+7 (900) 000-00-00', required: true }),
    true, 'Формат: +7 (900) 000-00-00');
  const address = createField('checkout-address', 'Адрес доставки',
    h('input', { className: 'order-form__input', name: 'address', type: 'text', autocomplete: 'street-address', placeholder: 'Улица, дом, квартира', required: true }),
    true, 'При самовывозе не нужен');

  const agreementInput = h('input', { className: 'order-form__checkbox', type: 'checkbox', id: 'checkout-agreement', name: 'agreement', required: true, 'aria-describedby': 'checkout-agreement-error' });
  const agreement = h('div', { className: 'order-form__field order-form__field--checkbox' },
    agreementInput,
    h('label', { className: 'order-form__label order-form__label--inline', for: 'checkout-agreement' }, 'Согласен на обработку персональных данных ',
      h('span', { className: 'order-form__required', 'aria-hidden': 'true' }, '*')),
    h('p', { className: 'order-form__error', id: 'checkout-agreement-error' })
  );

  return h('form', { className: 'order-form cart-drawer__form', id: 'checkout-form', action: '#', method: 'post', novalidate: true },
    h('h3', { className: 'cart-drawer__subtitle' }, 'Оформление'),
    delivery, extras, name, phone, address, agreement,
    h('div', { className: 'order-form__actions' },
      h('button', { className: 'button button--primary button--large', type: 'submit' }, 'Оформить заказ'))
  );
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
      h('p', { className: 'cart__empty', id: 'cart-empty' }, 'Корзина пуста. Выберите растения в ',
        h('a', { href: `${BASE_PATH}catalog.html` }, 'каталоге'), '.'),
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

  list.hidden = isEmpty;
  cartDrawer.querySelector('#cart-empty').hidden = !isEmpty;
  cartDrawer.querySelector('#cart-filled').hidden = isEmpty;

  renderPromo();
  renderOrderTotal(cartDrawer.querySelector('#checkout-form'));
}

function openCartDrawer(opener) {
  cartDrawerOpener = opener;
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

  // Доставка и услуги меняют сумму
  checkoutForm.addEventListener('change', () => renderOrderTotal(checkoutForm));
  checkoutForm.addEventListener('reset', () => setTimeout(() => renderOrderTotal(checkoutForm)));

  document.addEventListener('cart:change', renderCartDrawer);
  renderCartDrawer();
}
