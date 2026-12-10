/*
  cart.js — корзина: данные и операции.
  Корзина хранится в localStorage как массив [{ id, size, quantity }].
  Данные из localStorage считаются ненадёжными: их проверяем при чтении
  и выводим на страницу только через textContent.
  Внешний вид корзины (выезжающая панель) — в cart-drawer.js.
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
    return saved
      .filter((line) => findProduct(line.id) && Number.isInteger(line.quantity) && line.quantity > 0)
      .map((line) => ({
        id: line.id,
        size: Object.hasOwn(potSizes, line.size) ? line.size : 'S',
        quantity: Math.min(line.quantity, MAX_QUANTITY)
      }));
  } catch (error) {
    return [];
  }
}

function saveCart() {
  try {
    localStorage.setItem(CART_KEY, JSON.stringify(cart));
  } catch (error) {
    // Хранилище недоступно (например, приватный режим) — корзина живёт до перезагрузки
  }
}

let cart = loadCart();

// Цена растения в выбранном размере горшка, округление до 10 ₽
function getSizePrice(item, size) {
  const basePrice = calculateFinalPrice(item.price, item.discountPercent);
  return Math.round(basePrice * potSizes[size].multiplier / 10) * 10;
}

function getCartCount() {
  return cart.reduce((sum, line) => sum + line.quantity, 0);
}

// Сколько штук товара в корзине во всех размерах
function getCartQuantity(id) {
  return cart
    .filter((line) => line.id === Number(id))
    .reduce((sum, line) => sum + line.quantity, 0);
}

function findCartLine(id, size) {
  return cart.find((line) => line.id === Number(id) && line.size === size);
}

// Добавить товар (по умолчанию размер S). Возвращает текст сообщения
function addToCart(id, size = 'S') {
  const item = findProduct(id);
  if (!item || !item.isAvailable) {
    return 'Этого растения сейчас нет в наличии';
  }

  const line = findCartLine(item.id, size);
  if (line && line.quantity >= MAX_QUANTITY) {
    return `Можно заказать не больше ${MAX_QUANTITY} штук одного растения`;
  }

  if (line) {
    line.quantity += 1;
  } else {
    cart.push({ id: item.id, size, quantity: 1 });
  }

  saveCart();
  updateCartView();
  return `«${item.title}» добавлено в корзину`;
}

// Изменить количество. 0 и меньше — удалить строку
function setCartQuantity(id, size, quantity) {
  const line = findCartLine(id, size);
  if (!line) {
    return;
  }
  if (quantity <= 0) {
    cart = cart.filter((entry) => entry !== line);
  } else {
    line.quantity = Math.min(quantity, MAX_QUANTITY);
  }
  saveCart();
  updateCartView();
}

// Сменить размер горшка. Если такой размер уже есть, строки складываются
function setCartSize(id, oldSize, newSize) {
  const line = findCartLine(id, oldSize);
  if (!line || oldSize === newSize || !Object.hasOwn(potSizes, newSize)) {
    return;
  }
  const sameSize = findCartLine(id, newSize);
  if (sameSize) {
    sameSize.quantity = Math.min(sameSize.quantity + line.quantity, MAX_QUANTITY);
    cart = cart.filter((entry) => entry !== line);
  } else {
    line.size = newSize;
  }
  saveCart();
  updateCartView();
}

function clearCart() {
  cart = [];
  saveCart();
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
    let label = button.querySelector('.add-to-cart__count');
    if (quantity > 0) {
      if (!label) {
        label = document.createElement('span');
        label.className = 'add-to-cart__count';
        button.append(label);
      }
      label.textContent = ` · ${quantity}`;
    } else if (label) {
      label.remove();
    }
  });
}

// Всё, что зависит от корзины, слушает событие cart:change
function updateCartView() {
  updateCartCounter();
  markCartButtons();
  document.dispatchEvent(new CustomEvent('cart:change'));
}

function initCart() {
  updateCartCounter();
  markCartButtons();

  // Делегирование: один обработчик на все кнопки «В корзину»,
  // в том числе на карточки, которые появятся после фильтрации
  document.addEventListener('click', (event) => {
    const button = event.target.closest('.add-to-cart');
    if (!button || button.disabled) {
      return;
    }
    showToast(addToCart(button.dataset.id));
  });

  // Корзина изменилась в другой вкладке
  window.addEventListener('storage', (event) => {
    if (event.key === CART_KEY) {
      cart = loadCart();
      updateCartView();
    }
  });
}
