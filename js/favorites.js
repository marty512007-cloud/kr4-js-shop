/*
  favorites.js — доработка №1: избранное.
  Сердечко на карточке добавляет растение в избранное.
  Список хранится в localStorage, в каталоге есть фильтр «Только избранное».
  При изменении отправляется событие favorites:change, на него подписан каталог.
*/

const FAVORITES_KEY = 'podokonnik-favorites';

function loadFavorites() {
  try {
    const saved = JSON.parse(localStorage.getItem(FAVORITES_KEY));
    if (!Array.isArray(saved)) {
      return [];
    }
    // Оставляем только id существующих товаров без повторов
    return saved.filter((id, index) => findProduct(id) && saved.indexOf(id) === index);
  } catch (error) {
    return [];
  }
}

let favorites = loadFavorites();

function saveFavorites() {
  try {
    localStorage.setItem(FAVORITES_KEY, JSON.stringify(favorites));
  } catch (error) {
    // Хранилище недоступно — избранное живёт до перезагрузки страницы
  }
}

function isFavorite(id) {
  return favorites.includes(Number(id));
}

// Добавить или убрать. Возвращает true, если товар теперь в избранном
function toggleFavorite(id) {
  const productId = Number(id);
  if (isFavorite(productId)) {
    favorites = favorites.filter((favoriteId) => favoriteId !== productId);
  } else {
    favorites.push(productId);
  }
  saveFavorites();
  updateFavoritesView();
  document.dispatchEvent(new CustomEvent('favorites:change'));
  return isFavorite(productId);
}

// Подпись кнопки зависит от состояния: экранный диктор слышит, что произойдёт
function updateFavoriteButton(button) {
  const item = findProduct(button.dataset.id);
  const active = isFavorite(button.dataset.id);
  button.setAttribute('aria-pressed', String(active));
  button.setAttribute('aria-label', `${item.title}: ${active ? 'в избранном' : 'добавить в избранное'}`);
  button.title = active ? 'Убрать из избранного' : 'Добавить в избранное';
}

function updateFavoritesView() {
  document.querySelectorAll('.favorite-toggle').forEach(updateFavoriteButton);
  document.querySelectorAll('.favorites-count').forEach((element) => {
    element.textContent = favorites.length;
  });
}

function initFavorites() {
  updateFavoritesView();

  document.addEventListener('click', (event) => {
    const button = event.target.closest('.favorite-toggle');
    if (!button) {
      return;
    }
    const item = findProduct(button.dataset.id);
    const added = toggleFavorite(button.dataset.id);
    showToast(added ? `«${item.title}» в избранном` : `«${item.title}» убрано из избранного`);
  });

  window.addEventListener('storage', (event) => {
    if (event.key === FAVORITES_KEY) {
      favorites = loadFavorites();
      updateFavoritesView();
      document.dispatchEvent(new CustomEvent('favorites:change'));
    }
  });
}
