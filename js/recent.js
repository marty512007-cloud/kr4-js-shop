/*
  recent.js — доработка №3: «Вы недавно смотрели».
  Страница растения запоминает, что её открыли (localStorage, до 4 растений,
  последнее — первым). На главной и на страницах растений выводится блок
  с карточками недавно просмотренных растений. Текущее растение в блок не попадает.
*/

const RECENT_KEY = 'podokonnik-recent';
const RECENT_LIMIT = 4;

function loadRecent() {
  try {
    const saved = JSON.parse(localStorage.getItem(RECENT_KEY));
    return Array.isArray(saved) ? saved.filter((id) => findProduct(id)).slice(0, RECENT_LIMIT + 1) : [];
  } catch (error) {
    return [];
  }
}

function saveRecent(list) {
  try {
    localStorage.setItem(RECENT_KEY, JSON.stringify(list));
  } catch (error) {
    // Хранилище недоступно — блок просто не покажется
  }
}

// Какое растение открыто: сравниваем конец адреса с полем url товара
function getCurrentProduct() {
  const path = decodeURIComponent(window.location.pathname);
  return products.find((item) => path.endsWith(`/${item.url}`)) || null;
}

// Запомнить просмотр: убираем повтор и ставим в начало списка.
// Храним на одно больше лимита, потому что текущее растение в блоке не показывается
function rememberView(item) {
  const list = loadRecent().filter((id) => id !== item.id);
  list.unshift(item.id);
  saveRecent(list.slice(0, RECENT_LIMIT + 1));
}

// Секция для страниц растений создаётся через JavaScript
function createRecentSection() {
  const section = createNode('section', 'section recent');
  section.id = 'recent';
  section.setAttribute('aria-labelledby', 'recent-title');
  section.hidden = true;

  const container = createNode('div', 'container');
  const title = createNode('h2', 'section__title', 'Вы недавно смотрели');
  title.id = 'recent-title';
  const grid = createNode('div', 'products-grid products-grid--home recent__grid');

  container.append(title, grid);
  section.append(container);
  document.querySelector('main').append(section);
  return section;
}

function initRecent() {
  const current = getCurrentProduct();
  let section = document.querySelector('#recent');

  if (current && !section) {
    section = createRecentSection();
  }
  if (!section) {
    if (current) {
      rememberView(current);
    }
    return;
  }

  const ids = loadRecent().filter((id) => !current || id !== current.id).slice(0, RECENT_LIMIT);
  const items = ids.map(findProduct);

  if (items.length > 0) {
    renderProducts(section.querySelector('.recent__grid'), items);
    section.hidden = false;
  }

  // Текущий просмотр запоминаем после вывода, чтобы он появился на следующей странице
  if (current) {
    rememberView(current);
  }
}
