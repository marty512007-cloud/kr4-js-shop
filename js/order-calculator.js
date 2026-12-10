/*
  order-calculator.js — доработка №4: расчёт суммы заказа на лету.
  На странице order.html блок «Ваш заказ» пересчитывается при каждом изменении:
  корзина, растение из формы с учётом размера горшка и количества,
  дополнительные услуги и доставка (бесплатно от 5 000 ₽ и при самовывозе).
*/

// Строка расчёта: название и сумма
function createTotalLine(text, amount) {
  const line = createNode('li', 'order-total__line');
  line.append(
    createNode('span', 'order-total__name', text),
    createNode('span', 'order-total__value', typeof amount === 'number' ? formatPrice(amount) : amount)
  );
  return line;
}

// Все данные для расчёта: из корзины и формы. Возвращает строки и сумму
function calculateOrder(form) {
  const lines = [];
  let goodsTotal = 0;

  cart.forEach((cartLine) => {
    const item = findProduct(cartLine.id);
    const sum = getSizePrice(item, 'S') * cartLine.quantity;
    goodsTotal += sum;
    lines.push({ text: `${item.title}, S × ${cartLine.quantity} (корзина)`, amount: sum });
  });

  const plantItem = products.find((item) => item.slug === form.elements.plant.value);
  const size = form.elements.size.value || 'S';
  const quantity = Number(form.elements.quantity.value);
  const quantityIsValid = Number.isInteger(quantity) && quantity >= 1 && quantity <= 10;

  if (plantItem && quantityIsValid) {
    const sum = getSizePrice(plantItem, size) * quantity;
    goodsTotal += sum;
    lines.push({ text: `${plantItem.title}, ${size} × ${quantity}`, amount: sum });
  }

  // Услуги считаются, только если есть хотя бы одно растение
  if (goodsTotal > 0) {
    form.querySelectorAll('input[name="extras"]:checked').forEach((checkbox) => {
      const extra = orderExtras[checkbox.value];
      goodsTotal += extra.price;
      lines.push({ text: extra.title, amount: extra.price });
    });
  }

  let delivery = 0;
  let deliveryText = 'Самовывоз из шоурума';
  if (form.elements.delivery.value === 'courier') {
    const isFree = goodsTotal >= FREE_DELIVERY_FROM;
    delivery = isFree ? 0 : DELIVERY_PRICE;
    deliveryText = isFree ? 'Курьер: бесплатно от 5 000 ₽' : 'Курьер по центру';
  }

  return {
    lines,
    goodsTotal,
    delivery,
    deliveryText,
    total: goodsTotal > 0 ? goodsTotal + delivery : 0,
    leftForFree: Math.max(FREE_DELIVERY_FROM - goodsTotal, 0)
  };
}

function renderOrderTotal(form) {
  const list = document.querySelector('#order-total-list');
  const sumElement = document.querySelector('#order-total-sum');
  const noteElement = document.querySelector('#order-total-note');
  const result = calculateOrder(form);
  const fragment = document.createDocumentFragment();

  if (result.goodsTotal === 0) {
    fragment.append(createTotalLine('Выберите растение или добавьте его в корзину', ''));
    noteElement.textContent = '';
  } else {
    result.lines.forEach((line) => fragment.append(createTotalLine(line.text, line.amount)));
    fragment.append(createTotalLine(result.deliveryText, result.delivery === 0 ? 'бесплатно' : result.delivery));

    const needsMore = form.elements.delivery.value === 'courier' && result.leftForFree > 0;
    noteElement.textContent = needsMore
      ? `Добавьте растений ещё на ${formatPrice(result.leftForFree)}, и доставка по Москве будет бесплатной.`
      : '';
  }

  list.replaceChildren(fragment);
  sumElement.textContent = `Итого: ${formatPrice(result.total)}`;
}

function initOrderCalculator() {
  const form = document.querySelector('#order-form');
  if (!form || !document.querySelector('#order-total-list')) {
    return;
  }

  const update = () => renderOrderTotal(form);
  form.addEventListener('input', update);
  form.addEventListener('change', update);
  // После reset поля очищаются уже после события, поэтому пересчёт на следующем шаге
  form.addEventListener('reset', () => setTimeout(update));
  document.addEventListener('cart:change', update);
  update();
}
