/*
  ui.js — интерфейс из КР №3: мобильное меню, фильтры на телефоне,
  кнопка «Наверх», модальное окно быстрой заявки и уведомления.
  Перенесено из старого js/main.js, чтобы main.js занимался логикой КР №4.
  Валидация форм вынесена в js/form.js.
*/

// ---------- Уведомление внизу экрана (вместо alert) ----------
let toastTimer;

function showToast(message) {
  const toast = document.querySelector('#toast');
  const toastText = document.querySelector('#toast-text');
  if (!toast || !toastText) {
    return;
  }
  toastText.textContent = message;
  toast.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    toast.hidden = true;
  }, 5000);
}

// ---------- Мобильное меню ----------
function initMenu() {
  const menuToggle = document.querySelector('.menu-toggle');
  const siteNav = document.querySelector('#site-nav');
  if (!menuToggle || !siteNav) {
    return;
  }

  const desktopQuery = window.matchMedia('(min-width: 768px)');

  const setMenu = (isOpen) => {
    menuToggle.setAttribute('aria-expanded', String(isOpen));
    siteNav.classList.toggle('site-nav--open', isOpen);
  };

  menuToggle.addEventListener('click', () => {
    const isOpen = menuToggle.getAttribute('aria-expanded') === 'true';
    setMenu(!isOpen);
  });

  // Escape закрывает меню и возвращает фокус на кнопку
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && siteNav.classList.contains('site-nav--open')) {
      setMenu(false);
      menuToggle.focus();
    }
  });

  // Клик по пункту меню закрывает меню
  siteNav.addEventListener('click', (event) => {
    if (event.target.closest('a')) {
      setMenu(false);
    }
  });

  // При переходе на планшетную ширину меню сбрасывается
  desktopQuery.addEventListener('change', () => setMenu(false));
}

// ---------- Фильтры каталога на телефоне ----------
function initFiltersToggle() {
  const filters = document.querySelector('.filters');
  const filtersToggle = document.querySelector('.filters__toggle');
  if (!filters || !filtersToggle) {
    return;
  }

  filtersToggle.addEventListener('click', () => {
    const isOpen = filtersToggle.getAttribute('aria-expanded') === 'true';
    filtersToggle.setAttribute('aria-expanded', String(!isOpen));
    filtersToggle.textContent = isOpen ? 'Показать фильтры' : 'Скрыть фильтры';
    filters.classList.toggle('filters--open', !isOpen);
  });
}

// ---------- Кнопка «Наверх» ----------
function initToTop() {
  const toTop = document.querySelector('.to-top');
  if (!toTop) {
    return;
  }

  const updateToTop = () => {
    toTop.classList.toggle('to-top--visible', window.scrollY > 600);
  };
  window.addEventListener('scroll', updateToTop, { passive: true });
  updateToTop();
}

// ---------- Модальное окно быстрой заявки ----------
function initDialog() {
  const orderDialog = document.querySelector('#order-dialog');
  const quickPlant = document.querySelector('#quick-plant');
  if (!orderDialog || typeof orderDialog.showModal !== 'function') {
    return;
  }

  // Ссылки «Заказать» с data-product открывают окно вместо перехода
  document.querySelectorAll('[data-product]').forEach((link) => {
    link.addEventListener('click', (event) => {
      event.preventDefault();
      if (quickPlant) {
        quickPlant.value = link.dataset.product;
      }
      orderDialog.showModal();
      const firstField = orderDialog.querySelector('input:not([type="checkbox"])');
      if (firstField) {
        firstField.focus();
      }
    });
  });

  orderDialog.querySelectorAll('[data-close-dialog]').forEach((button) => {
    button.addEventListener('click', () => orderDialog.close());
  });

  // Клик по затемнённому фону закрывает окно
  orderDialog.addEventListener('click', (event) => {
    if (event.target === orderDialog) {
      orderDialog.close();
    }
  });
}

function initUi() {
  initMenu();
  initFiltersToggle();
  initToTop();
  initDialog();
}
