/*
  render.js — отрисовка карточек товаров.
  Карточки собираются через createElement, classList и append.
  Все данные попадают на страницу через textContent и атрибуты,
  innerHTML для данных не используется.
*/

const SVG_NS = 'http://www.w3.org/2000/svg';

// Путь до корня сайта: '' на главной, '../' на страницах plants/.
// Берём его из адреса подключённого data.js, чтобы картинки и ссылки
// в карточках работали на любой странице
const dataScript = document.querySelector('script[src$="js/data.js"]');
const BASE_PATH = dataScript ? dataScript.getAttribute('src').replace('js/data.js', '') : '';

// Пути для иконок условий ухода (те же, что в HTML-версии КР №3)
const iconShapes = {
  sun: [
    ['circle', { cx: 12, cy: 12, r: 4.5, fill: 'currentColor' }],
    ['path', {
      d: 'M12 2v2.5M12 19.5V22M2 12h2.5M19.5 12H22M4.9 4.9l1.8 1.8M17.3 17.3l1.8 1.8M4.9 19.1l1.8-1.8M17.3 6.7l1.8-1.8',
      stroke: 'currentColor', 'stroke-width': 2, 'stroke-linecap': 'round', fill: 'none'
    }]
  ],
  heart: [
    ['path', {
      d: 'M12 20.5s-7.5-4.6-7.5-10.2A4.3 4.3 0 0 1 12 7.6a4.3 4.3 0 0 1 7.5 2.7c0 5.6-7.5 10.2-7.5 10.2Z',
      fill: 'currentColor', stroke: 'currentColor', 'stroke-width': 2, 'stroke-linejoin': 'round'
    }]
  ],
  eye: [
    ['path', {
      d: 'M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12Z',
      fill: 'none', stroke: 'currentColor', 'stroke-width': 2, 'stroke-linejoin': 'round'
    }],
    ['circle', { cx: 12, cy: 12, r: 3, fill: 'currentColor' }]
  ],
  level: [
    ['path', { d: 'M5 19v-5M12 19V9M19 19V5', stroke: 'currentColor', 'stroke-width': 3, 'stroke-linecap': 'round', fill: 'none' }]
  ],
  drop: [
    ['path', { d: 'M12 2.5C9 7 6 10.4 6 14.2a6 6 0 0 0 12 0C18 10.4 15 7 12 2.5Z', fill: 'currentColor' }]
  ],
  paw: [
    ['ellipse', { cx: 6, cy: 10, rx: 2.2, ry: 2.8, fill: 'currentColor' }],
    ['ellipse', { cx: 10, cy: 6, rx: 2.2, ry: 2.8, fill: 'currentColor' }],
    ['ellipse', { cx: 14.5, cy: 6, rx: 2.2, ry: 2.8, fill: 'currentColor' }],
    ['ellipse', { cx: 18.5, cy: 10, rx: 2.2, ry: 2.8, fill: 'currentColor' }],
    ['path', {
      d: 'M12 11c-3 0-6 4.5-6 7 0 2 2 2.5 3 2.5s2-.7 3-.7 2 .7 3 .7 3-.5 3-2.5c0-2.5-3-7-6-7Z',
      fill: 'currentColor'
    }]
  ]
};

// Небольшой помощник: создать элемент с классами и текстом
function createNode(tagName, className, text) {
  const element = document.createElement(tagName);
  if (className) {
    element.className = className;
  }
  if (text !== undefined) {
    element.textContent = text;
  }
  return element;
}

// Декоративная SVG-иконка, скрытая от экранных дикторов
function createIcon(name) {
  const svg = document.createElementNS(SVG_NS, 'svg');
  svg.setAttribute('class', 'icon');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('aria-hidden', 'true');
  svg.setAttribute('focusable', 'false');

  iconShapes[name].forEach(([tag, attributes]) => {
    const shape = document.createElementNS(SVG_NS, tag);
    Object.entries(attributes).forEach(([key, value]) => {
      shape.setAttribute(key, value);
    });
    svg.append(shape);
  });

  return svg;
}

// Пункт списка условий ухода
function createCareItem(iconName, text) {
  const item = createNode('li', 'care-list__item');
  item.append(createIcon(iconName), createNode('span', '', text));
  return item;
}

// Какую метку показать: «Хит», «Новинка» или «Скидка»
function getBadge(item) {
  if (item.discountPercent > 0) {
    return 'sale';
  }
  return item.badge;
}

// Картинка карточки с srcset и sizes, как в КР №3
function createProductImage(item) {
  const image = createNode('img', 'product-card__image');
  image.src = `${BASE_PATH}images/${item.image}-800.webp`;
  image.srcset = `${BASE_PATH}images/${item.image}-400.webp 400w, ${BASE_PATH}images/${item.image}-800.webp 800w`;
  image.sizes = '(min-width: 1280px) 280px, (min-width: 1024px) 23vw, (min-width: 768px) 31vw, (min-width: 480px) 46vw, calc(100vw - 32px)';
  image.width = 800;
  image.height = 1000;
  image.alt = item.alt;
  image.loading = 'lazy';
  image.decoding = 'async';
  return image;
}

// Блок цены: итоговая цена и зачёркнутая старая, если есть скидка
function createPriceBlock(item) {
  const priceElement = createNode('p', 'product-card__price');
  const finalPriceValue = calculateFinalPrice(item.price, item.discountPercent);

  priceElement.append(
    createNode('span', 'visually-hidden', 'Цена: '),
    formatPrice(finalPriceValue)
  );

  if (item.discountPercent > 0) {
    const oldPrice = createNode('s', 'product-card__old-price');
    oldPrice.append(
      createNode('span', 'visually-hidden', 'Старая цена: '),
      formatPrice(item.price)
    );
    priceElement.append(' ', oldPrice);
  }

  return priceElement;
}

// Кнопка «В корзину»
function createCartButton(item) {
  const button = createNode('button', 'button button--primary product-card__button add-to-cart');
  button.type = 'button';
  button.dataset.id = item.id;

  if (!item.isAvailable) {
    button.disabled = true;
    button.textContent = 'Нет в наличии';
    return button;
  }

  button.append('В корзину', createNode('span', 'visually-hidden', `: ${item.title}`));
  return button;
}

// Доработка №4 (часть поиска): найденная часть названия выделяется <mark>.
// Текст разбивается на куски и выводится через textContent, без innerHTML
function appendHighlighted(element, text, query) {
  const normalizedQuery = normalizeText(query);
  const start = normalizedQuery ? text.toLowerCase().replaceAll('ё', 'е').indexOf(normalizedQuery) : -1;

  if (start === -1) {
    element.textContent = text;
    return;
  }

  const end = start + normalizedQuery.length;
  element.append(
    text.slice(0, start),
    createNode('mark', 'search-mark', text.slice(start, end)),
    text.slice(end)
  );
}

// Сердечко «В избранное» (доработка №1)
function createFavoriteButton(item) {
  const button = createNode('button', 'favorite-toggle');
  button.type = 'button';
  button.dataset.id = item.id;
  button.append(createIcon('heart'));
  updateFavoriteButton(button);
  return button;
}

// Кнопка быстрого просмотра (доработка №2)
function createQuickViewButton(item) {
  const button = createNode('button', 'quick-view-open');
  button.type = 'button';
  button.dataset.id = item.id;
  button.append(createIcon('eye'), createNode('span', 'quick-view-open__text', 'Быстрый просмотр'));
  button.setAttribute('aria-label', `Быстрый просмотр: ${item.title}`);
  return button;
}

// Одна карточка товара. options.query — строка поиска для подсветки
function createProductCard(item, options = {}) {
  const card = createNode('article', 'product-card');
  card.dataset.id = item.id;

  const badge = getBadge(item);
  if (badge) {
    card.classList.add(badge === 'sale' ? 'product-card--discount' : `product-card--${badge}`);
    const badgeText = badge === 'sale' ? `−${item.discountPercent}%` : badgeNames[badge];
    card.append(createNode('span', 'product-card__badge', badgeText));
  }

  if (!item.isAvailable) {
    card.classList.add('product-card--unavailable');
  }

  const media = createNode('div', 'product-card__media');
  media.append(createProductImage(item), createFavoriteButton(item), createQuickViewButton(item));

  const body = createNode('div', 'product-card__body');
  const category = createNode('p', 'product-card__category', categories[item.category]);

  const title = createNode('h3', 'product-card__title');
  const link = createNode('a', 'product-card__link');
  appendHighlighted(link, item.title, options.query || '');
  link.href = BASE_PATH + item.url;
  title.append(link);

  const careList = createNode('ul', 'care-list product-card__care');
  careList.setAttribute('aria-label', 'Условия содержания');
  careList.append(
    createCareItem('sun', item.lightText),
    createCareItem('drop', item.waterText)
  );
  if (item.isPetSafe) {
    careList.append(createCareItem('paw', 'Безопасно для животных'));
  }

  const rating = createNode('p', 'product-card__rating');
  rating.append(
    createNode('span', 'product-card__stars', '★'),
    ` ${item.rating.toFixed(1)}`,
    createNode('span', 'visually-hidden', ' из 5')
  );

  const footer = createNode('div', 'product-card__footer');
  footer.append(createPriceBlock(item), createCartButton(item));

  body.append(category, title, rating, careList, footer);
  card.append(media, body);
  return card;
}

// Вывод списка карточек в контейнер
function renderProducts(container, list, options = {}) {
  const fragment = document.createDocumentFragment();
  list.forEach((item) => {
    fragment.append(createProductCard(item, options));
  });
  container.replaceChildren(fragment);
}
