/*
  cart.js — корзина.
  Корзина хранится в localStorage как массив [{ id, quantity }].
  Данные из localStorage считаются ненадёжными: их проверяем
  и выводим на страницу только через textContent.
*/

const CART_KEY = 'podokonnik-cart';
const MAX_QUANTITY = 10;

// Найти товар по id
function findProduct(id) {
  return products.find((item) => item.id === Number(id));
}

// Прочитать корзину. Испорченные или чужие данные отбрасываются
function loadCart() {
  try {
    const saved = JSON.parse(localStorage.getItem(CART_KEY));
    if (!Array.isArray(saved)) {
      return [];
    }
    return saved.filter((line) => findProduct(line.id) && Number.isInteger(line.quantity) && line.quantity > 0)
      .map((line) => ({ id: line.id, quantity: Math.min(line.quantity, MAX_QUANTITY) }));
  } catch (error) {
    return [];
  }
}

function saveCart(cart) {
  try {
    localStorage.setItem(CART_KEY, JSON.stringify(cart));
  } catch (error) {
    // Хранилище недоступно (например, приватный режим) — корзина живёт до перезагрузки
  }
}

let cart = loadCart();

function getCartCount() {
  return cart.reduce((sum, line) => sum + line.quantity, 0);
}

function getCartTotal() {
  return cart.reduce((sum, line) => {
    const item = findProduct(line.id);
    return sum + calculateFinalPrice(item.price, item.discountPercent) * line.quantity;
  }, 0);
}

function getCartQuantity(id) {
  const line = cart.find((entry) => entry.id === Number(id));
  return line ? line.quantity : 0;
}

// Добавить товар. Возвращает текст сообщения для пользователя
function addToCart(id) {
  const item = findProduct(id);
  if (!item || !item.isAvailable) {
    return 'Этого растения сейчас нет в наличии';
  }

  const line = cart.find((entry) => entry.id === item.id);
  if (line && line.quantity >= MAX_QUANTITY) {
    return `Можно заказать не больше ${MAX_QUANTITY} штук одного растения`;
  }

  if (line) {
    line.quantity += 1;
  } else {
    cart.push({ id: item.id, quantity: 1 });
  }

  saveCart(cart);
  updateCartView();
  return `«${item.title}» добавлено в корзину`;
}

function setCartQuantity(id, quantity) {
  const line = cart.find((entry) => entry.id === Number(id));
  if (!line) {
    return;
  }
  if (quantity <= 0) {
    cart = cart.filter((entry) => entry !== line);
  } else {
    line.quantity = Math.min(quantity, MAX_QUANTITY);
  }
  saveCart(cart);
  updateCartView();
}

function clearCart() {
  cart = [];
  saveCart(cart);
  updateCartView();
}

// Счётчик в шапке
function updateCartCounter() {
  const count = getCartCount();
  document.querySelectorAll('.cart-link__count').forEach((element) => {
    element.textContent = count;
  });
  document.querySelectorAll('.cart-link').forEach((link) => {
    link.classList.toggle('cart-link--filled', count > 0);
    link.setAttribute('aria-label', `Корзина: ${count} ${pluralize(count, 'товар', 'товара', 'товаров')}`);
  });
}

// Кнопки «В корзину» показывают, сколько штук уже добавлено
function markCartButtons() {
  document.querySelectorAll('.add-to-cart').forEach((button) => {
    const quantity = getCartQuantity(button.dataset.id);
    button.classList.toggle('add-to-cart--added', quantity > 0);
    const label = button.querySelector('.add-to-cart__count');
    if (quantity > 0) {
      const countElement = label || document.createElement('span');
      countElement.className = 'add-to-cart__count';
      countElement.textContent = ` · ${quantity}`;
      if (!label) {
        button.append(countElement);
      }
    } else if (label) {
      label.remove();
    }
  });
}

// Одна строка корзины на странице заказа
function createCartLine(line) {
  const item = findProduct(line.id);
  const itemPrice = calculateFinalPrice(item.price, item.discountPercent);

  const row = document.createElement('li');
  row.className = 'cart__item';

  const title = document.createElement('a');
  title.className = 'cart__title';
  title.href = BASE_PATH + item.url;
  title.textContent = item.title;

  const price = document.createElement('p');
  price.className = 'cart__price';
  price.textContent = `${formatPrice(itemPrice)} × ${line.quantity} = ${formatPrice(itemPrice * line.quantity)}`;

  const controls = document.createElement('div');
  controls.className = 'cart__controls';

  const minus = document.createElement('button');
  minus.type = 'button';
  minus.className = 'cart__button';
  minus.dataset.action = 'decrease';
  minus.dataset.id = item.id;
  minus.textContent = '−';
  minus.setAttribute('aria-label', `Уменьшить количество: ${item.title}`);

  const quantity = document.createElement('span');
  quantity.className = 'cart__quantity';
  quantity.textContent = line.quantity;

  const plus = document.createElement('button');
  plus.type = 'button';
  plus.className = 'cart__button';
  plus.dataset.action = 'increase';
  plus.dataset.id = item.id;
  plus.textContent = '+';
  plus.disabled = line.quantity >= MAX_QUANTITY;
  plus.setAttribute('aria-label', `Увеличить количество: ${item.title}`);

  const remove = document.createElement('button');
  remove.type = 'button';
  remove.className = 'cart__remove';
  remove.dataset.action = 'remove';
  remove.dataset.id = item.id;
  remove.textContent = 'Удалить';
  remove.setAttribute('aria-label', `Удалить из корзины: ${item.title}`);

  controls.append(minus, quantity, plus, remove);
  row.append(title, price, controls);
  return row;
}

// Блок корзины на странице заказа
function renderCart() {
  const list = document.querySelector('#cart-list');
  if (!list) {
    return;
  }

  const emptyText = document.querySelector('#cart-empty');
  const totalElement = document.querySelector('#cart-total');
  const clearButton = document.querySelector('#cart-clear');
  const plantSelect = document.querySelector('#order-plant');
  const plantHint = document.querySelector('#order-plant-hint');
  const isEmpty = cart.length === 0;

  const fragment = document.createDocumentFragment();
  cart.forEach((line) => fragment.append(createCartLine(line)));
  list.replaceChildren(fragment);

  list.hidden = isEmpty;
  emptyText.hidden = !isEmpty;
  totalElement.hidden = isEmpty;
  clearButton.hidden = isEmpty;
  totalElement.textContent = `Итого: ${formatPrice(getCartTotal())}`;

  // Если в корзине есть товары, растение в форме выбирать не обязательно
  if (plantSelect) {
    plantSelect.required = isEmpty;
    plantSelect.closest('.order-form__field').classList.toggle('order-form__field--optional', !isEmpty);
  }
  if (plantHint) {
    plantHint.hidden = isEmpty;
  }
}

function updateCartView() {
  updateCartCounter();
  markCartButtons();
  renderCart();
  document.dispatchEvent(new CustomEvent('cart:change'));
}

function initCart() {
  updateCartView();

  // Делегирование: один обработчик на все кнопки «В корзину»,
  // в том числе на карточки, которые появятся после фильтрации
  document.addEventListener('click', (event) => {
    const button = event.target.closest('.add-to-cart');
    if (!button || button.disabled) {
      return;
    }
    showToast(addToCart(button.dataset.id));
  });

  const list = document.querySelector('#cart-list');
  if (list) {
    list.addEventListener('click', (event) => {
      const button = event.target.closest('[data-action]');
      if (!button) {
        return;
      }
      const current = getCartQuantity(button.dataset.id);
      const changes = { increase: current + 1, decrease: current - 1, remove: 0 };
      setCartQuantity(button.dataset.id, changes[button.dataset.action]);

      // Список перерисован — возвращаем фокус на ту же кнопку или на заголовок
      const sameButton = list.querySelector(`[data-action="${button.dataset.action}"][data-id="${button.dataset.id}"]`);
      const focusTarget = sameButton && !sameButton.disabled ? sameButton : document.querySelector('#cart-title');
      if (focusTarget) {
        focusTarget.focus();
      }
    });
  }

  const clearButton = document.querySelector('#cart-clear');
  if (clearButton) {
    clearButton.addEventListener('click', clearCart);
  }

  // Корзина изменилась в другой вкладке
  window.addEventListener('storage', (event) => {
    if (event.key === CART_KEY) {
      cart = loadCart();
      updateCartView();
    }
  });
}
