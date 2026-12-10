/*
  quick-view.js — быстрый просмотр товара.
  Кнопка «Быстрый просмотр» на карточке открывает модальное окно <dialog>
  с фото, описанием, условиями ухода и ценами по размерам горшка.
  Окно создаётся через JavaScript один раз и заполняется данными товара.
  Закрывается кнопкой, клавишей Escape и кликом по затемнённому фону,
  после закрытия фокус возвращается на кнопку, которая его открыла.
*/

const levelNames = {
  easy: 'Лёгкий уход',
  medium: 'Средний уход',
  hard: 'Сложный уход'
};

let quickViewDialog = null;
let quickViewOpener = null;

// Каркас окна: заголовок и кнопка закрытия, остальное заполняется при открытии
function createQuickViewDialog() {
  const dialog = document.createElement('dialog');
  dialog.className = 'quick-view';
  dialog.setAttribute('aria-labelledby', 'quick-view-title');
  dialog.setAttribute('aria-describedby', 'quick-view-summary');

  const closeButton = document.createElement('button');
  closeButton.type = 'button';
  closeButton.className = 'quick-view__close';
  closeButton.setAttribute('aria-label', 'Закрыть быстрый просмотр');
  closeButton.textContent = '×';
  closeButton.addEventListener('click', () => dialog.close());

  const content = document.createElement('div');
  content.className = 'quick-view__content';

  dialog.append(closeButton, content);
  document.body.append(dialog);

  // Клик по затемнённому фону: событие приходит на сам dialog
  dialog.addEventListener('click', (event) => {
    if (event.target === dialog) {
      dialog.close();
    }
  });

  dialog.addEventListener('close', () => {
    if (quickViewOpener && document.body.contains(quickViewOpener)) {
      quickViewOpener.focus();
    }
  });

  return dialog;
}

// Таблица цен по размерам
function createSizeTable(item) {
  const table = document.createElement('table');
  table.className = 'table table--compact quick-view__sizes';

  const caption = document.createElement('caption');
  caption.className = 'table__caption';
  caption.textContent = 'Цена по размеру горшка';

  const body = document.createElement('tbody');
  Object.keys(potSizes).forEach((size) => {
    const row = document.createElement('tr');
    const head = document.createElement('th');
    head.scope = 'row';
    head.textContent = potSizes[size].label;
    const cell = document.createElement('td');
    cell.textContent = formatPrice(getSizePrice(item, size));
    row.append(head, cell);
    body.append(row);
  });

  table.append(caption, body);
  return table;
}

function fillQuickView(item) {
  const content = quickViewDialog.querySelector('.quick-view__content');

  const media = document.createElement('div');
  media.className = 'quick-view__media';
  media.append(createProductImage(item));

  const info = document.createElement('div');
  info.className = 'quick-view__info';

  const category = createNode('p', 'quick-view__category', categories[item.category]);
  const title = createNode('h2', 'quick-view__title', item.title);
  title.id = 'quick-view-title';
  const latin = createNode('p', 'quick-view__latin', item.latin);
  latin.lang = 'la';
  const description = createNode('p', 'quick-view__text', item.description);

  const rating = createNode('p', 'product-card__rating');
  rating.append(createNode('span', 'product-card__stars', '★'), ` ${item.rating.toFixed(1)} из 5`);

  const care = createNode('ul', 'care-list care-list--large');
  care.setAttribute('aria-label', 'Условия содержания');
  care.append(
    createCareItem('sun', item.lightText),
    createCareItem('drop', item.waterText),
    createCareItem('level', levelNames[item.level])
  );
  care.append(createCareItem('paw', item.isPetSafe ? 'Безопасно для животных' : 'Ядовито для кошек и собак'));

  const status = createNode('p', 'quick-view__status', getProductStatus(item));
  status.classList.toggle('quick-view__status--out', !item.isAvailable);

  // Описание окна для экранного диктора: «Монстера деликатесная: 3 490 ₽. Статус: В наличии.»
  const summary = createNode('p', 'visually-hidden', createProductSummary(item));
  summary.id = 'quick-view-summary';

  const price = createPriceBlock(item);
  price.classList.add('quick-view__price');

  const actions = createNode('div', 'quick-view__actions');
  const cartButton = createCartButton(item);
  cartButton.classList.remove('product-card__button');
  const pageLink = createNode('a', 'button button--secondary', 'Страница растения');
  pageLink.href = BASE_PATH + item.url;
  actions.append(cartButton, createFavoriteButton(item), pageLink);

  info.append(summary, category, title, latin, rating, status, description, care, createSizeTable(item), price, actions);
  content.replaceChildren(media, info);
  markCartButtons();
}

function openQuickView(id, opener) {
  const item = findProduct(id);
  if (!item) {
    return;
  }
  if (!quickViewDialog) {
    quickViewDialog = createQuickViewDialog();
  }
  quickViewOpener = opener;
  fillQuickView(item);
  quickViewDialog.showModal();
  quickViewDialog.querySelector('.quick-view__close').focus();
}

function initQuickView() {
  // Делегирование: кнопки есть и у карточек, созданных после фильтрации
  document.addEventListener('click', (event) => {
    const button = event.target.closest('.quick-view-open');
    if (button) {
      openQuickView(button.dataset.id, button);
    }
  });
}
