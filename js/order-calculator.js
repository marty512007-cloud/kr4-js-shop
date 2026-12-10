/*
  order-calculator.js — расчёт суммы заказа на лету.
  Считает заказ из корзины: растения с учётом размера горшка и количества,
  промокод, дополнительные услуги и доставку по зонам (в пределах МКАД бесплатно от 5 000 ₽, самовывоз бесплатно).
  Результат выводится в корзине и пересчитывается при каждом изменении.
*/

// Расчёт. form — форма оформления в корзине (доставка и услуги), может быть null
function calculateOrder(form) {
  const lines = [];
  let goodsTotal = 0;

  cart.forEach((cartLine) => {
    const item = findProduct(cartLine.id);
    const sum = getSizePrice(item, cartLine.size) * cartLine.quantity;
    goodsTotal += sum;
    lines.push({ text: `${item.title}, ${cartLine.size} × ${cartLine.quantity}`, amount: sum });
  });

  const promo = getPromoDiscount(goodsTotal);
  if (promo.amount > 0) {
    lines.push({ text: `Промокод ${activePromo}`, amount: -promo.amount });
  }
  const goodsAfterPromo = goodsTotal - promo.amount;

  let extrasTotal = 0;
  if (form && goodsTotal > 0) {
    form.querySelectorAll('input[name="extras"]:checked').forEach((checkbox) => {
      const extra = orderExtras[checkbox.value];
      extrasTotal += extra.price;
      lines.push({ text: extra.title, amount: extra.price });
    });
  }

  const isCourier = !form || form.elements.delivery.value === 'courier';
  const zoneKey = form && form.elements.zone ? form.elements.zone.value : 'center';
  const zone = deliveryZones[zoneKey] || deliveryZones.center;
  const isFreeDelivery = zone.freeAllowed && goodsAfterPromo >= FREE_DELIVERY_FROM;
  let delivery = 0;
  let deliveryText = 'Самовывоз из шоурума';
  if (isCourier) {
    delivery = isFreeDelivery ? 0 : zone.price;
    deliveryText = `Курьер (${zone.title}), ${zone.time}`;
  }

  return {
    lines,
    goodsTotal,
    promoMissing: promo.missing,
    delivery,
    deliveryText,
    total: goodsTotal > 0 ? goodsAfterPromo + extrasTotal + delivery : 0,
    leftForFree: isCourier && zone.freeAllowed ? Math.max(FREE_DELIVERY_FROM - goodsAfterPromo, 0) : 0
  };
}

function createTotalLine(text, amount) {
  const line = createNode('li', 'order-total__line');
  let value = amount;
  if (typeof amount === 'number') {
    value = amount < 0 ? `−${formatPrice(-amount)}` : formatPrice(amount);
  }
  line.append(createNode('span', 'order-total__name', text), createNode('span', 'order-total__value', value));
  if (typeof amount === 'number' && amount < 0) {
    line.classList.add('order-total__line--discount');
  }
  return line;
}

// Вывод расчёта в блок «Итого» корзины
function renderOrderTotal(form) {
  const list = document.querySelector('#order-total-list');
  const sumElement = document.querySelector('#order-total-sum');
  const noteElement = document.querySelector('#order-total-note');
  if (!list) {
    return;
  }

  const result = calculateOrder(form);
  const fragment = document.createDocumentFragment();
  result.lines.forEach((line) => fragment.append(createTotalLine(line.text, line.amount)));
  fragment.append(createTotalLine(result.deliveryText, result.delivery === 0 ? 'бесплатно' : result.delivery));
  list.replaceChildren(fragment);

  sumElement.textContent = `Итого: ${formatPrice(result.total)}`;

  const notes = [];
  if (result.promoMissing > 0) {
    notes.push(`Промокод ${activePromo} сработает, если добавить растений ещё на ${formatPrice(result.promoMissing)}.`);
  }
  if (result.leftForFree > 0) {
    notes.push(`Ещё ${formatPrice(result.leftForFree)} — и доставка в пределах МКАД будет бесплатной.`);
  }
  noteElement.textContent = notes.join(' ');
}
