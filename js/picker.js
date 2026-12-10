/*
  picker.js — доработка №6: подбор растения по условиям квартиры.
  На главной форма из нескольких вопросов: свет, опыт ухода, питомцы, бюджет.
  Подходящие растения выводятся карточками сразу под формой.
  Если точных совпадений нет, условия ослабляются: остаётся только свет.
*/

// Какие уровни сложности подходят для выбранного опыта
const experienceLevels = {
  easy: ['easy'],
  medium: ['easy', 'medium'],
  any: ['easy', 'medium', 'hard']
};

const lightNames = {
  shade: 'мало света',
  diffused: 'рассеянный свет',
  sun: 'прямое солнце'
};

// Подбор: возвращает список и признак, что условия пришлось ослабить
function pickPlants(answers) {
  const byLight = products.filter((item) => item.isAvailable && item.light.includes(answers.light));

  const exact = byLight.filter((item) => {
    const levelOk = experienceLevels[answers.experience].includes(item.level);
    const petsOk = !answers.hasPets || item.isPetSafe;
    const budgetOk = answers.budget === null || calculateFinalPrice(item.price, item.discountPercent) <= answers.budget;
    return levelOk && petsOk && budgetOk;
  });

  if (exact.length > 0) {
    return { list: sortProducts(exact, 'rating'), relaxed: false };
  }
  return { list: sortProducts(byLight, 'rating'), relaxed: true };
}

function readPickerAnswers(form) {
  const formData = new FormData(form);
  const budgetRaw = formData.get('budget');
  return {
    light: formData.get('light'),
    experience: formData.get('experience') || 'easy',
    hasPets: formData.has('pets'),
    budget: budgetRaw === 'any' ? null : Number(budgetRaw)
  };
}

function initPicker() {
  const form = document.querySelector('#picker');
  if (!form) {
    return;
  }

  const result = document.querySelector('#picker-result');
  const summary = document.querySelector('#picker-summary');
  const grid = document.querySelector('#picker-grid');
  const error = document.querySelector('#picker-error');
  let wasSubmitted = false;

  function showResult() {
    const answers = readPickerAnswers(form);

    if (!answers.light) {
      error.textContent = 'Выберите, сколько света на месте для растения';
      form.querySelector('input[name="light"]').focus();
      return false;
    }
    error.textContent = '';

    const picked = pickPlants(answers);
    const count = picked.list.length;
    const conditions = [lightNames[answers.light]];
    if (answers.hasPets) {
      conditions.push('безопасно для животных');
    }
    if (answers.budget !== null) {
      conditions.push(`до ${formatPrice(answers.budget)}`);
    }

    summary.textContent = picked.relaxed
      ? `Точных совпадений нет. Вот растения, которым подходит ${lightNames[answers.light]}: ${count}.`
      : `${pluralize(count, 'Подходит', 'Подходят', 'Подходят')} ${count} ${pluralize(count, 'растение', 'растения', 'растений')} (${conditions.join(', ')}).`;

    if (count > 4) {
      summary.textContent += ' Показаны 4 с самым высоким рейтингом.';
    }
    renderProducts(grid, picked.list.slice(0, 4));
    markCartButtons();
    result.hidden = false;
    return true;
  }

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    wasSubmitted = showResult();
    if (wasSubmitted) {
      summary.focus();
    }
  });

  // После первого подбора результат меняется сразу при смене ответа
  form.addEventListener('change', () => {
    if (wasSubmitted) {
      showResult();
    }
  });

  form.addEventListener('reset', () => {
    wasSubmitted = false;
    result.hidden = true;
    error.textContent = '';
  });
}
