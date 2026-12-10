/*
  promo.js — доработка №5: промокоды в корзине.
  Код вводится в корзине, проверяется и сохраняется в localStorage.
  Регистр и пробелы по краям не важны.
  Скидка считается только с растений, без услуг и доставки.
*/

const PROMO_KEY = 'podokonnik-promo';

const promoCodes = {
  'ПОДОКОННИК10': {
    type: 'percent',
    value: 10,
    title: 'скидка 10 % на растения'
  },
  'ЗЕЛЕНЬ500': {
    type: 'fixed',
    value: 500,
    minTotal: 3000,
    title: 'скидка 500 ₽ при заказе растений от 3 000 ₽'
  }
};

function normalizePromo(code) {
  return String(code).trim().toUpperCase().replaceAll('Ё', 'Е');
}

function loadPromo() {
  try {
    const saved = localStorage.getItem(PROMO_KEY);
    return saved && Object.hasOwn(promoCodes, saved) ? saved : '';
  } catch (error) {
    return '';
  }
}

let activePromo = loadPromo();

function savePromo() {
  try {
    if (activePromo) {
      localStorage.setItem(PROMO_KEY, activePromo);
    } else {
      localStorage.removeItem(PROMO_KEY);
    }
  } catch (error) {
    // Хранилище недоступно — промокод действует до перезагрузки
  }
}

// Проверка введённого кода. Возвращает текст ошибки или пустую строку
function validatePromo(rawCode) {
  const code = normalizePromo(rawCode);
  if (code === '') {
    return 'Введите промокод';
  }
  if (!Object.hasOwn(promoCodes, code)) {
    return 'Такого промокода нет. Проверьте, нет ли опечатки';
  }
  return '';
}

function applyPromo(rawCode) {
  const error = validatePromo(rawCode);
  if (error) {
    return { ok: false, message: error };
  }
  activePromo = normalizePromo(rawCode);
  savePromo();
  return { ok: true, message: `Промокод ${activePromo} применён: ${promoCodes[activePromo].title}` };
}

function removePromo() {
  activePromo = '';
  savePromo();
}

// Скидка по промокоду для суммы растений.
// Если условие не выполнено, скидка 0 и в ответе подсказка, сколько не хватает
function getPromoDiscount(goodsTotal) {
  if (!activePromo) {
    return { amount: 0, missing: 0 };
  }
  const promo = promoCodes[activePromo];
  if (promo.minTotal && goodsTotal < promo.minTotal) {
    return { amount: 0, missing: promo.minTotal - goodsTotal };
  }
  if (promo.type === 'percent') {
    return { amount: Math.round(goodsTotal * promo.value / 100), missing: 0 };
  }
  return { amount: Math.min(promo.value, goodsTotal), missing: 0 };
}
