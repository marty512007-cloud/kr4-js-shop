/*
  filters.js — фильтрация и сортировка каталога.
  Каждая функция получает массив и возвращает новый массив,
  исходный массив products не изменяется.
*/

// Состояние каталога по умолчанию
const defaultCatalogState = {
  query: '',
  category: 'all',
  sort: 'popular',
  light: 'any',
  levels: [],
  priceFrom: null,
  priceTo: null,
  petSafe: false,
  onSale: false,
  onlyFavorites: false
};

// Варианты сортировки
const sortOptions = {
  popular: 'Сначала популярные',
  'price-asc': 'Сначала дешевле',
  'price-desc': 'Сначала дороже',
  'name-asc': 'По названию: А → Я',
  'name-desc': 'По названию: Я → А',
  rating: 'По рейтингу'
};

// Фильтр по категории: 'all' — все категории
function filterByCategory(list, category) {
  if (category === 'all') {
    return list;
  }
  return list.filter((item) => item.category === category);
}

// Фильтр по освещению: 'any' — любое
function filterByLight(list, light) {
  if (light === 'any') {
    return list;
  }
  return list.filter((item) => item.light.includes(light));
}

// Фильтр по сложности ухода: пустой массив — все уровни
function filterByLevel(list, levels) {
  if (levels.length === 0) {
    return list;
  }
  return list.filter((item) => levels.includes(item.level));
}

// Фильтр по цене со скидкой. null — граница не задана
function filterByPrice(list, priceFrom, priceTo) {
  return list.filter((item) => {
    const itemPrice = calculateFinalPrice(item.price, item.discountPercent);
    const fitsFrom = priceFrom === null || itemPrice >= priceFrom;
    const fitsTo = priceTo === null || itemPrice <= priceTo;
    return fitsFrom && fitsTo;
  });
}

// Дополнительные флажки: безопасно для животных, со скидкой, только избранное
function filterByOptions(list, petSafe, onSale, onlyFavorites) {
  return list.filter((item) => {
    const petOk = !petSafe || item.isPetSafe;
    const saleOk = !onSale || item.discountPercent > 0;
    const favoriteOk = !onlyFavorites || isFavorite(item.id);
    return petOk && saleOk && favoriteOk;
  });
}

// Сортировка. Копируем массив через slice(), чтобы не менять products
function sortProducts(list, sort) {
  const sorted = list.slice();
  const finalOf = (item) => calculateFinalPrice(item.price, item.discountPercent);

  switch (sort) {
    case 'price-asc':
      return sorted.sort((a, b) => finalOf(a) - finalOf(b));
    case 'price-desc':
      return sorted.sort((a, b) => finalOf(b) - finalOf(a));
    case 'name-asc':
      return sorted.sort((a, b) => a.title.localeCompare(b.title, 'ru'));
    case 'name-desc':
      return sorted.sort((a, b) => b.title.localeCompare(a.title, 'ru'));
    case 'rating':
      return sorted.sort((a, b) => b.rating - a.rating || b.popularity - a.popularity);
    default:
      return sorted.sort((a, b) => b.popularity - a.popularity);
  }
}

// Весь путь данных: поиск → фильтры → сортировка
function getVisibleProducts(list, state) {
  let result = searchProducts(list, state.query);
  result = filterByCategory(result, state.category);
  result = filterByLight(result, state.light);
  result = filterByLevel(result, state.levels);
  result = filterByPrice(result, state.priceFrom, state.priceTo);
  result = filterByOptions(result, state.petSafe, state.onSale, state.onlyFavorites);
  return sortProducts(result, state.sort);
}

// Число и правильная форма слова: 1 растение, 2 растения, 5 растений
function pluralize(count, one, few, many) {
  const lastTwo = count % 100;
  const last = count % 10;

  if (lastTwo >= 11 && lastTwo <= 14) {
    return many;
  }
  if (last === 1) {
    return one;
  }
  if (last >= 2 && last <= 4) {
    return few;
  }
  return many;
}

// Чтение числа из поля. Пустая строка и не число → null
function parsePriceInput(raw) {
  const value = Number(raw);
  if (raw.trim() === '' || !Number.isFinite(value) || value < 0) {
    return null;
  }
  return value;
}
