/*
  search.js — поиск товара по названию.
*/

// Приводим строку к виду для сравнения: без пробелов по краям,
// строчные буквы, «ё» считается как «е»
function normalizeText(text) {
  return String(text).trim().toLowerCase().replaceAll('ё', 'е');
}

// Возвращает товары, в названии которых есть строка запроса.
// Пустой запрос ничего не отсекает.
function searchProducts(list, query) {
  const normalizedQuery = normalizeText(query);

  if (normalizedQuery === '') {
    return list;
  }

  return list.filter((item) => normalizeText(item.title).includes(normalizedQuery));
}
