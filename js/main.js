/*
  main.js — основа JavaScript интернет-магазина.
  Практическое занятие №15: объект товара, функции и безопасный вывод.
*/

console.log('Файл main.js подключён');
console.log(product);
console.table(product);

// Форматирование цены: 3490 → «3 490 ₽»
function formatPrice(price) {
  return `${price.toLocaleString('ru-RU')} ₽`;
}

// Размер скидки в рублях
function calculateDiscount(price, discountPercent) {
  return price * discountPercent / 100;
}

// Итоговая цена со скидкой, округлённая до рубля
function calculateFinalPrice(price, discountPercent) {
  const discountValue = calculateDiscount(price, discountPercent);
  return Math.round(price - discountValue);
}

// Статус товара: наличие и скидка
function getProductStatus(product) {
  if (!product.isAvailable) {
    return 'Нет в наличии';
  }
  if (product.discountPercent > 0) {
    return 'В наличии, со скидкой';
  }
  return 'В наличии';
}

// Краткое описание товара одной строкой
function createProductSummary(product) {
  const finalPrice = calculateFinalPrice(product.price, product.discountPercent);
  const status = getProductStatus(product);
  return `${product.title}: ${formatPrice(finalPrice)}. Статус: ${status}.`;
}

// Результаты функций в консоли
const discountValue = calculateDiscount(product.price, product.discountPercent);
const finalPrice = calculateFinalPrice(product.price, product.discountPercent);
const productSummary = createProductSummary(product);

console.log('formatPrice:', formatPrice(product.price));
console.log('calculateDiscount:', discountValue);
console.log('calculateFinalPrice:', finalPrice);
console.log('getProductStatus:', getProductStatus(product));
console.log('createProductSummary:', productSummary);

// Операторы сравнения и логические операторы
const isCheap = finalPrice < 2000;
const isGoodChoice = product.isAvailable && product.rating >= 4.5;
console.log('Дешевле 2000 ₽:', isCheap);
console.log('Хороший выбор (в наличии и рейтинг от 4.5):', isGoodChoice);

// Безопасный вывод на страницу через textContent
const messageElement = document.querySelector('.js-message');
const productOutputElement = document.querySelector('.product-output');

if (messageElement) {
  messageElement.textContent = 'JavaScript подключён корректно.';
}

if (productOutputElement) {
  productOutputElement.textContent = productSummary;
}

// Демонстрация: строка с HTML выводится как текст и не выполняется.
// productOutputElement.innerHTML = '<img src=x onerror=alert(1)>'; // так делать нельзя
// productOutputElement.textContent = '<img src=x onerror=alert(1)>'; // безопасно

// =====================================================================
// Контрольная работа №4: каталог, поиск, фильтры, сортировка, корзина
// =====================================================================

// Каталог: состояние → отфильтрованный список → карточки
function initCatalog() {
  const grid = document.querySelector('#catalog-grid');
  if (!grid) {
    return;
  }

  const searchInput = document.querySelector('#search');
  const categorySelect = document.querySelector('#category');
  const sortSelect = document.querySelector('#sort');
  const countElement = document.querySelector('#catalog-count');
  const emptyElement = document.querySelector('#catalog-empty');
  const resetButton = document.querySelector('#catalog-reset');
  const filtersForm = document.querySelector('#filters-form');
  const categoryLinks = document.querySelectorAll('.category-nav__link[data-category]');

  const state = { ...defaultCatalogState, levels: [] };

  // Начальные значения из адреса: catalog.html?category=easy&q=фикус&sort=price-asc
  const params = new URLSearchParams(window.location.search);
  const categoryParam = params.get('category');
  const sortParam = params.get('sort');
  if (categoryParam && Object.hasOwn(categories, categoryParam)) {
    state.category = categoryParam;
  }
  if (sortParam && Object.hasOwn(sortOptions, sortParam)) {
    state.sort = sortParam;
  }
  if (params.has('q')) {
    state.query = params.get('q');
  }

  // Значения боковых фильтров → состояние
  function readFilters() {
    if (!filtersForm) {
      return;
    }
    const formData = new FormData(filtersForm);
    state.light = formData.get('light') || 'any';
    state.levels = formData.getAll('level');
    state.priceFrom = parsePriceInput(formData.get('price-from') || '');
    state.priceTo = parsePriceInput(formData.get('price-to') || '');
    state.petSafe = formData.has('pets');
    state.onSale = formData.has('sale');
    state.onlyFavorites = formData.has('favorites');
  }

  // Состояние → поля на странице
  function syncControls() {
    searchInput.value = state.query;
    categorySelect.value = state.category;
    sortSelect.value = state.sort;
    categoryLinks.forEach((link) => {
      const isActive = link.dataset.category === state.category;
      link.classList.toggle('category-nav__link--active', isActive);
      if (isActive) {
        link.setAttribute('aria-current', 'true');
      } else {
        link.removeAttribute('aria-current');
      }
    });
  }

  // Адрес страницы повторяет выбор, чтобы ссылкой можно было поделиться
  function updateUrl() {
    const url = new URL(window.location.href);
    url.search = '';
    if (state.query.trim() !== '') {
      url.searchParams.set('q', state.query.trim());
    }
    if (state.category !== 'all') {
      url.searchParams.set('category', state.category);
    }
    if (state.sort !== 'popular') {
      url.searchParams.set('sort', state.sort);
    }
    window.history.replaceState(null, '', url);
  }

  function update() {
    const visible = getVisibleProducts(products, state);
    renderProducts(grid, visible, { query: state.query });
    markCartButtons();

    const count = visible.length;
    countElement.textContent = `Найдено: ${count} ${pluralize(count, 'растение', 'растения', 'растений')}`;
    grid.hidden = count === 0;
    emptyElement.hidden = count > 0;
    updateUrl();
  }

  searchInput.addEventListener('input', () => {
    state.query = searchInput.value;
    update();
  });

  // Enter в поле поиска не перезагружает страницу
  searchInput.addEventListener('keydown', (event) => {
    if (event.key === 'Enter') {
      event.preventDefault();
    }
  });

  categorySelect.addEventListener('change', () => {
    state.category = categorySelect.value;
    syncControls();
    update();
  });

  sortSelect.addEventListener('change', () => {
    state.sort = sortSelect.value;
    update();
  });

  categoryLinks.forEach((link) => {
    link.addEventListener('click', (event) => {
      event.preventDefault();
      state.category = link.dataset.category;
      syncControls();
      update();
    });
  });

  if (filtersForm) {
    filtersForm.addEventListener('change', () => {
      readFilters();
      update();
    });
    filtersForm.addEventListener('input', (event) => {
      if (event.target.type === 'number') {
        readFilters();
        update();
      }
    });
    filtersForm.addEventListener('submit', (event) => {
      event.preventDefault();
      readFilters();
      update();
      countElement.focus();
    });
    filtersForm.addEventListener('reset', () => {
      setTimeout(() => {
        readFilters();
        update();
      });
    });
  }

  resetButton.addEventListener('click', () => {
    Object.assign(state, defaultCatalogState, { levels: [] });
    if (filtersForm) {
      filtersForm.reset();
    }
    syncControls();
    update();
    searchInput.focus();
  });

  // Сердечко сняли при включённом фильтре «Только избранное» — карточка должна исчезнуть
  document.addEventListener('favorites:change', () => {
    if (state.onlyFavorites) {
      update();
      countElement.focus();
    }
  });

  countElement.tabIndex = -1;
  readFilters();
  syncControls();
  update();
}

// Главная: «Популярные растения» собираются из того же массива
function initPopular() {
  const grid = document.querySelector('.products-grid--home');
  if (!grid) {
    return;
  }
  const popular = sortProducts(products, 'popular').slice(0, 4);
  renderProducts(grid, popular);
}

function initApp() {
  initUi();
  initFavorites();
  initPopular();
  initCatalog();
  initRecent();
  initCart();
  initCartDrawer();
  initQuickView();
  initPicker();
  initForms();
  console.log(`Каталог: ${products.length} товаров, в корзине: ${getCartCount()}`);
}

initApp();
