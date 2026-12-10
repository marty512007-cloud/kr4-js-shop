/*
  data.js — данные интернет-магазина «Подоконник».
  Здесь только данные, без работы со страницей.

  Поля товара:
  id              — уникальный номер (число)
  slug            — короткое имя для ссылок и картинок (строка)
  title           — название (строка)
  category        — ключ категории из объекта categories (строка)
  price           — цена без скидки, ₽ (число)
  discountPercent — скидка в процентах, 0 — без скидки (число)
  rating          — рейтинг от 1 до 5 (число)
  popularity      — чем больше, тем выше в сортировке «Сначала популярные» (число)
  isAvailable     — есть ли в наличии (логическое значение)
  badge           — метка на карточке: 'hit', 'new' или '' (строка)
  light           — подходящее освещение: 'shade', 'diffused', 'sun' (массив строк)
  lightText       — освещение для карточки (строка)
  waterText       — полив для карточки (строка)
  level           — сложность ухода: 'easy', 'medium', 'hard' (строка)
  isPetSafe       — безопасно ли для кошек и собак (логическое значение)
  latin           — латинское название (строка)
  description     — короткое описание для быстрого просмотра (строка)
  url             — страница товара (строка)
  image           — начало имени файла картинки в папке images (строка)
  alt             — описание картинки (строка)
*/

// Категории каталога: ключ → название
const categories = {
  large: 'Крупные растения',
  easy: 'Неприхотливые',
  decor: 'Декоративные и цветущие',
  ampel: 'Ампельные',
  succulents: 'Суккуленты и кактусы'
};

// Размеры горшка: подпись и множитель цены относительно размера S.
// Цены M и L на страницах растений получены так же: цена S × множитель, округление до 10 ₽
const potSizes = {
  S: { label: 'S, горшок 12 см', multiplier: 1 },
  M: { label: 'M, горшок 17 см', multiplier: 1.45 },
  L: { label: 'L, горшок 21 см', multiplier: 2.2 }
};

// Дополнительные услуги в форме заказа, ₽
const orderExtras = {
  kit: { title: 'Набор для ухода', price: 490 },
  repot: { title: 'Пересадка в кашпо побольше', price: 350 }
};

// Зоны курьерской доставки. В пределах МКАД доставка бесплатна от FREE_DELIVERY_FROM
const deliveryZones = {
  center: { title: 'Центр', price: 390, time: 'за 2 часа', freeAllowed: true },
  mkad: { title: 'В пределах МКАД', price: 590, time: 'в тот же день', freeAllowed: true },
  outside: { title: 'За МКАД до 20 км', price: 990, time: 'на следующий день', freeAllowed: false }
};
const FREE_DELIVERY_FROM = 5000;

// Интервалы доставки
const deliveryTimes = {
  '9-12': '09:00–12:00',
  '12-15': '12:00–15:00',
  '15-18': '15:00–18:00',
  '18-22': '18:00–22:00'
};

// Названия меток на карточке
const badgeNames = {
  hit: 'Хит',
  new: 'Новинка',
  sale: 'Скидка'
};

// Каталог товаров
const products = [
  {
    id: 1,
    slug: 'monstera',
    latin: 'Monstera deliciosa',
    description: 'Крупные резные листья появляются каждые 4–6 недель. Растёт быстро и подходит для гостиной или кабинета с окнами на восток или запад.',
    title: 'Монстера деликатесная',
    category: 'large',
    price: 3490,
    discountPercent: 0,
    rating: 4.9,
    popularity: 98,
    isAvailable: true,
    badge: 'hit',
    light: ['diffused'],
    lightText: 'Яркий рассеянный',
    waterText: 'Раз в 7 дней',
    level: 'medium',
    isPetSafe: false,
    url: 'product.html',
    image: 'monstera',
    alt: 'Монстера деликатесная в белом керамическом горшке на светлом подоконнике'
  },
  {
    id: 2,
    slug: 'fiddle',
    latin: 'Ficus lyrata',
    description: 'Деревце с крупными волнистыми листьями. Не любит перестановок и сквозняков: выберите место один раз и не двигайте горшок.',
    title: 'Фикус лировидный',
    category: 'large',
    price: 4200,
    discountPercent: 0,
    rating: 4.6,
    popularity: 60,
    isAvailable: true,
    badge: '',
    light: ['diffused'],
    lightText: 'Яркий рассеянный',
    waterText: 'Раз в 7–10 дней',
    level: 'hard',
    isPetSafe: false,
    url: 'plants/fiddle.html',
    image: 'fiddle',
    alt: 'Фикус лировидный в сером бетонном кашпо на светлом подоконнике'
  },
  {
    id: 3,
    slug: 'palm',
    latin: 'Chamaedorea elegans',
    description: 'Небольшая пальма с лёгкими перистыми листьями. Переносит удалённость от окна и безопасна для животных.',
    title: 'Хамедорея изящная',
    category: 'large',
    price: 1890,
    discountPercent: 0,
    rating: 4.7,
    popularity: 65,
    isAvailable: true,
    badge: '',
    light: ['shade'],
    lightText: 'Полутень',
    waterText: 'Раз в 5–7 дней',
    level: 'medium',
    isPetSafe: true,
    url: 'plants/palm.html',
    image: 'palm',
    alt: 'Хамедорея изящная в песочном кашпо на светлом подоконнике'
  },
  {
    id: 4,
    slug: 'sansevieria',
    latin: 'Sansevieria trifasciata',
    description: 'Жёсткие вертикальные листья с жёлтой каймой. Переносит сухой воздух и редкий полив, поэтому подходит для спальни и офиса.',
    title: 'Сансевиерия',
    category: 'easy',
    price: 1590,
    discountPercent: 0,
    rating: 4.9,
    popularity: 95,
    isAvailable: true,
    badge: 'hit',
    light: ['shade', 'diffused', 'sun'],
    lightText: 'Любой, даже тень',
    waterText: 'Раз в 2–3 недели',
    level: 'easy',
    isPetSafe: false,
    url: 'plants/sansevieria.html',
    image: 'sansevieria',
    alt: 'Сансевиерия в песочном керамическом горшке на светлом подоконнике'
  },
  {
    id: 5,
    slug: 'zz',
    latin: 'Zamioculcas zamiifolia',
    description: 'Глянцевые листья на мясистых стеблях. Запасает воду в клубнях, поэтому спокойно переживёт отпуск хозяина.',
    title: 'Замиокулькас',
    category: 'easy',
    price: 2920,
    discountPercent: 25,
    rating: 4.8,
    popularity: 90,
    isAvailable: true,
    badge: '',
    light: ['shade', 'diffused'],
    lightText: 'Полутень',
    waterText: 'Раз в 2 недели',
    level: 'easy',
    isPetSafe: false,
    url: 'plants/zz.html',
    image: 'zz',
    alt: 'Замиокулькас в тёмно-зелёном горшке на светлом подоконнике'
  },
  {
    id: 6,
    slug: 'calathea',
    latin: 'Calathea orbifolia',
    description: 'Круглые листья с серебристыми полосами. Вечером листья поднимаются вверх. Нужна высокая влажность: поставьте рядом увлажнитель.',
    title: 'Калатея орбифолия',
    category: 'decor',
    price: 2490,
    discountPercent: 0,
    rating: 4.5,
    popularity: 85,
    isAvailable: true,
    badge: 'new',
    light: ['shade'],
    lightText: 'Полутень',
    waterText: 'Грунт всегда слегка влажный',
    level: 'hard',
    isPetSafe: true,
    url: 'plants/calathea.html',
    image: 'calathea',
    alt: 'Калатея орбифолия в розовом керамическом горшке на светлом подоконнике'
  },
  {
    id: 7,
    slug: 'spathiphyllum',
    latin: 'Spathiphyllum wallisii',
    description: 'Цветёт белыми покрывалами несколько раз в год. Сам показывает, что хочет пить: листья опускаются и поднимаются через час после полива.',
    title: 'Спатифиллум',
    category: 'decor',
    price: 1290,
    discountPercent: 0,
    rating: 4.7,
    popularity: 75,
    isAvailable: true,
    badge: '',
    light: ['shade'],
    lightText: 'Полутень',
    waterText: '2 раза в неделю',
    level: 'easy',
    isPetSafe: false,
    url: 'plants/spathiphyllum.html',
    image: 'spathiphyllum',
    alt: 'Спатифиллум в белом горшке на светлом подоконнике'
  },
  {
    id: 8,
    slug: 'pothos',
    latin: 'Epipremnum aureum',
    description: 'Плети с пёстрыми листьями-сердечками. Можно поставить на полку или пустить по опоре: растёт в обе стороны.',
    title: 'Эпипремнум золотистый',
    category: 'ampel',
    price: 990,
    discountPercent: 0,
    rating: 4.8,
    popularity: 80,
    isAvailable: true,
    badge: '',
    light: ['diffused'],
    lightText: 'Рассеянный',
    waterText: 'Раз в 7 дней',
    level: 'easy',
    isPetSafe: false,
    url: 'plants/pothos.html',
    image: 'pothos',
    alt: 'Эпипремнум золотистый в синем горшке на светлом подоконнике'
  },
  {
    id: 9,
    slug: 'chlorophytum',
    latin: 'Chlorophytum comosum',
    description: 'Пушистый куст с полосатыми листьями и «детками» на усах. Безопасен для кошек и собак.',
    title: 'Хлорофитум хохлатый',
    category: 'ampel',
    price: 690,
    discountPercent: 0,
    rating: 4.6,
    popularity: 70,
    isAvailable: true,
    badge: '',
    light: ['shade', 'diffused', 'sun'],
    lightText: 'Любой',
    waterText: 'Раз в 5–7 дней',
    level: 'easy',
    isPetSafe: true,
    url: 'plants/chlorophytum.html',
    image: 'chlorophytum',
    alt: 'Хлорофитум хохлатый в терракотовом горшке на светлом подоконнике'
  },
  {
    id: 10,
    slug: 'cereus',
    latin: 'Cereus peruvianus',
    description: 'Колонновидный кактус для самого солнечного окна. Зимой полив почти не нужен.',
    title: 'Цереус перуанский',
    category: 'succulents',
    price: 1190,
    discountPercent: 0,
    rating: 4.4,
    popularity: 45,
    isAvailable: true,
    badge: '',
    light: ['sun'],
    lightText: 'Яркий прямой',
    waterText: 'Раз в 3–4 недели',
    level: 'easy',
    isPetSafe: false,
    url: 'plants/cereus.html',
    image: 'cereus',
    alt: 'Цереус перуанский в терракотовом горшке на светлом подоконнике'
  },
  {
    id: 11,
    slug: 'echeveria',
    latin: 'Echeveria elegans',
    description: 'Розетка мясистых листьев с розовой каймой. Компактная, поэтому поместится даже на узком подоконнике.',
    title: 'Эхеверия изящная',
    category: 'succulents',
    price: 590,
    discountPercent: 0,
    rating: 4.5,
    popularity: 50,
    isAvailable: true,
    badge: 'new',
    light: ['sun'],
    lightText: 'Яркий прямой',
    waterText: 'Раз в 2–3 недели',
    level: 'easy',
    isPetSafe: true,
    url: 'plants/echeveria.html',
    image: 'echeveria',
    alt: 'Эхеверия изящная в сером горшке на светлом подоконнике'
  },
  {
    id: 12,
    slug: 'aloe',
    latin: 'Aloe vera',
    description: 'Сочные листья с белыми крапинками. Любит солнце и редкий полив.',
    title: 'Алоэ вера',
    category: 'succulents',
    price: 790,
    discountPercent: 0,
    rating: 4.6,
    popularity: 55,
    isAvailable: true,
    badge: '',
    light: ['sun', 'diffused'],
    lightText: 'Яркий',
    waterText: 'Раз в 2–3 недели',
    level: 'easy',
    isPetSafe: false,
    url: 'plants/aloe.html',
    image: 'aloe',
    alt: 'Алоэ вера в белом горшке на светлом подоконнике'
  }
];
