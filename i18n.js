/* i18n.js — o'zbekcha ⇄ ruscha: hamma statik va dinamik matn (savollar, natijalar, xabarlar) */
(function () {
  const EXACT = {
    // Menyu va sarlavha
    "Chiqish": "Выйти", "Bosh sahifa": "Главная", "Sarguzasht": "Приключение", "Darajalar": "Уровни",
    "Reyting": "Рейтинг", "Profil": "Профиль", "Statistika": "Статистика", "Do‘kon": "Магазин", "Do'kon": "Магазин",
    // Bosh sahifa
    "Math Games olamiga xush kelibsiz!": "Добро пожаловать в мир Math Games!",
    "Salom,": "Привет,", "Bilimingizni oshiring va yangi darajalarni oching.": "Повышайте знания и открывайте новые уровни.",
    "Daraja": "Уровень", "Seriya": "Серия", "Bajarilgan": "Выполнено", "Fanlar": "Предметы",
    "Arifmetika": "Арифметика", "Algebra": "Алгебра", "Geometriya": "Геометрия", "Logika": "Логика", "Testlar": "Тесты",
    "Ochiq": "Открыто", "Boshlash": "Начать", "Qulflangan": "Заблокировано",
    "Arifmetika 500-darajadan keyin ochiladi": "Откроется после 500-го уровня арифметики",
    "Algebra 500-darajadan keyin ochiladi": "Откроется после 500-го уровня алгебры",
    "Arifmetikada 100 ta daraja o‘tgach ochiladi": "Откроется после 100 уровней арифметики",
    "Arifmetikada 200 ta daraja o‘tgach ochiladi": "Откроется после 200 уровней арифметики",
    // Sarguzasht va darajalar
    "Katta sarguzasht boshlanmoqda!": "Начинается большое приключение!",
    "Topshiriqlarni bajaring va mukofot oling.": "Выполняйте задания и получайте награды.",
    "Hududlarni oching va matematik topshiriqlarni bajaring.": "Открывайте регионы и выполняйте математические задания.",
    "Tog‘lar": "Горы", "Birinchi sinovlar": "Первые испытания", "Sehrli o‘rmon": "Волшебный лес",
    "Yangi sarguzashtlar": "Новые приключения", "Ochiq darajalar": "Открытые уровни", "O‘tilgan darajalar": "Пройденные уровни",
    // O'yin
    "Orqaga": "Назад", "Matematika": "Математика", "Darajangiz kuchli! O‘zingizga ishoning!": "Вы сильны! Верьте в себя!",
    "Keyingi savol": "Следующий вопрос", "Savollarga to‘g‘ri javob bering va mukofot oling!": "Отвечайте на вопросы правильно и получайте награды!",
    "✅ To‘g‘ri javob!": "✅ Правильный ответ!", "❌ Noto‘g‘ri javob!": "❌ Неправильный ответ!", "Test tugadi!": "Тест окончен!",
    "To‘g‘ri!": "Правильно!", "Noto‘g‘ri!": "Неправильно!",
    // Test sozlamalari
    "Test sozlamalari": "Настройки теста", "Kim uchun test?": "Для кого тест?", "Maktab o‘quvchisi": "Школьник",
    "O‘qituvchi": "Учитель", "Universitet talabasi": "Студент университета", "Sinfni tanlang": "Выберите класс",
    "O‘qituvchi darajasi": "Уровень учителя", "Boshlang‘ich": "Начальный", "O‘rta": "Средний", "Yuqori": "Высокий",
    "Mutaxassis": "Специалист", "Kursni tanlang": "Выберите курс", "Qiyinlik": "Сложность", "Oson": "Лёгкая",
    "Qiyin": "Сложная", "Savollar soni": "Количество вопросов", "Testni boshlash": "Начать тест",
    // Reyting va profil
    "O‘yinchilar natijalari bo‘yicha reyting.": "Рейтинг по результатам игроков.", "O‘yinchi": "Игрок",
    "Ismni o‘zgartirish": "Изменить имя", "Xavfsizlik uchun hozirgi parolingizni kiriting.": "Для безопасности введите текущий пароль.",
    "Yangi ism (login)": "Новое имя (логин)", "Saqlash": "Сохранить", "Parolni o‘zgartirish": "Изменить пароль",
    "Yangi parol kamida 8 ta belgidan iborat bo‘lsin.": "Новый пароль должен содержать не менее 8 символов.",
    "O‘zgartirish": "Изменить", "Rang": "Цвет",
    "Yangi ism": "Новое имя", "Hozirgi parol (tasdiqlash uchun)": "Текущий пароль (для подтверждения)",
    "Eski parol": "Старый пароль", "Yangi parol": "Новый пароль", "Yangi parolni takrorlang": "Повторите новый пароль",
    "Promo-kodni kiriting": "Введите промокод",
    // Do'kon
    "Muzlatkich": "Заморозка серии", "Kunlik seriyani saqlab qoladi.": "Сохраняет ежедневную серию.", "Sotib olish": "Купить",
    "Yangi avatar": "Новый аватар", "Profil avataringizni yangilang.": "Обновите аватар профиля.",
    "Topshiriqlar to‘plami": "Набор заданий", "Qo‘shimcha topshiriqlar.": "Дополнительные задания.",
    "Promo-kod": "Промокод", "Admin yoki ST Admin bergan promo-kodni kiriting.": "Введите промокод от админа или ST Admin.",
    "Ishlatish": "Использовать",
    // Xabarlar
    "Barcha maydonlarni to‘ldiring.": "Заполните все поля.", "Bu ism band. Boshqa ism tanlang.": "Это имя занято. Выберите другое.",
    "Bu ismni tanlab bo‘lmaydi.": "Это имя выбрать нельзя.", "Bu promo-kodni avval ishlatgansiz!": "Вы уже использовали этот промокод!",
    "Bu sizning hozirgi ismingiz.": "Это ваше текущее имя.", "Hozirgi parol noto‘g‘ri!": "Текущий пароль неверный!",
    "Hozirgi parolni kiriting.": "Введите текущий пароль.", "Ism kamida 3 ta belgidan iborat bo‘lsin.": "Имя должно содержать не менее 3 символов.",
    "Ism o‘zgartirildi!": "Имя изменено!", "Mahsulot narxi noto‘g‘ri!": "Неверная цена товара!",
    "Oltiningiz yetarli emas!": "Недостаточно золота!", "Parol muvaffaqiyatli o‘zgartirildi!": "Пароль успешно изменён!",
    "Promo-kod mukofoti noto‘g‘ri!": "Неверная награда промокода!", "Promo-kod topilmadi yoki faol emas!": "Промокод не найден или неактивен!",
    "Promo-kodni kiriting!": "Введите промокод!", "Yangi parol eskisidan farq qilsin.": "Новый пароль должен отличаться от старого.",
    "Yangi parollar mos emas.": "Новые пароли не совпадают.", "Akkaunt ochilgan": "Аккаунт создан", "Oltin tanga": "Золотые монеты",
    "Oltin": "Золото", "Tajriba": "Опыт", "Yangi xabar": "Новое сообщение",
    // Natija oynasi
    "🎉 Tabriklaymiz! Keyingi daraja ochildi!": "🎉 Поздравляем! Следующий уровень открыт!",
    "💪 Yana urinib ko‘ring! 5 ta to‘g‘ri javob kerak.": "💪 Попробуйте ещё! Нужно 5 правильных ответов.",
    "🏆 Barakalla!": "🏆 Молодец!", "Barakalla, siz barcha darajalarni o‘tdingiz!": "Браво, вы прошли все уровни!",
    "Yangi darajalar har oyda chiqadi.": "Новые уровни выходят каждый месяц.", "O‘ynaganingiz uchun rahmat! ❤️": "Спасибо, что играете! ❤️",
    "Qayta o‘ynash": "Играть снова", "Qo‘llanma": "Обучение", "🔓 Algebra ochildi!": "🔓 Алгебра открыта!", "🔓 Geometriya ochildi!": "🔓 Геометрия открыта!",
    "Algebraga o‘tish": "Перейти к алгебре", "Geometriyaga o‘tish": "Перейти к геометрии",
    // Guruh nomlari
    "Qulflangan ": "Заблокировано"
  };

  const subj = { "Arifmetika": "арифметики", "Algebra": "алгебры", "Geometriya": "геометрии" };
  const subjNom = { "Arifmetika": "арифметика", "Algebra": "алгебра", "Geometriya": "геометрия" };

  const PATTERNS = [
    // Daraja va natija
    [/^(\d+)-daraja$/, "Уровень $1"],
    [/^(\d+)-sinf$/, "$1 класс"], [/^(\d+)-kurs$/, "$1 курс"],
    [/^To‘g‘ri javoblar: (\d+) \/ (\d+)$/, "Правильных ответов: $1 / $2"],
    [/^🪙 Mukofot: (\d+) oltin$/, "🪙 Награда: $1 золотых монет"],
    [/^⚡ Tajriba: (\d+) XP$/, "⚡ Опыт: $1 XP"],
    [/^➡️ Keyingi daraja \((\d+)\)$/, "➡️ Следующий уровень ($1)"],
    [/^🎉 Muvaffaqiyatli! Balansingizga (\d+) oltin tanga qo‘shildi!$/, "🎉 Успешно! На ваш баланс добавлено $1 золотых монет!"],
    [/^(.+) sotib olindi! Jami: (\d+) ta\.$/, "$1 куплено! Всего: $2 шт."],
    [/^🎉 (\d+)X tanga (\d+) daqiqaga faollashtirildi!$/, "🎉 Монеты ×$1 активированы на $2 мин!"],
    // Fanlarni ochish
    [/^🔒 Bu fan (Arifmetika|Algebra) (\d+)-darajasini o‘tgach ochiladi\.$/, (m, a, n) => "🔒 Этот предмет откроется после прохождения " + n + "-го уровня " + subj[a] + "."],
    [/^(Arifmetika|Algebra) (\d+)-darajasini o‘tgach ochiladi!$/, (m, a, n) => "Откроется после прохождения " + n + "-го уровня " + subj[a] + "!"],
    [/^Arifmetikada (\d+) ta daraja o‘tgach ochiladi!$/, "Откроется после прохождения $1 уровней арифметики!"],
    [/^(Arifmetika|Algebra) (\d+)-darajasini o‘tgach ochiladi$/, (m, a, n) => "Откроется после прохождения " + n + "-го уровня " + subj[a]],
    // Savollar: geometriya
    [/^To‘g‘ri to‘rtburchak tomonlari (\d+) va (\d+)\. Yuzi qancha\?$/, "Стороны прямоугольника $1 и $2. Чему равна площадь?"],
    [/^To‘g‘ri to‘rtburchak tomonlari (\d+) va (\d+)\. Perimetri qancha\?$/, "Стороны прямоугольника $1 и $2. Чему равен периметр?"],
    [/^Kvadratning tomoni (\d+)\. Yuzi qancha\?$/, "Сторона квадрата $1. Чему равна площадь?"],
    [/^Uchburchakning ikki burchagi (\d+)° va (\d+)°\. Uchinchi burchagi necha gradus\?$/, "Два угла треугольника $1° и $2°. Сколько градусов составляет третий угол?"],
    [/^Uchburchakning asosi (\d+), balandligi (\d+)\. Yuzi qancha\?$/, "Основание треугольника $1, высота $2. Чему равна площадь?"],
    [/^Trapetsiyaning asoslari (\d+) va (\d+), balandligi (\d+)\. Yuzi qancha\?$/, "Основания трапеции $1 и $2, высота $3. Чему равна площадь?"],
    [/^To‘g‘ri burchakli uchburchakning katetlari (\d+) va (\d+)\. Gipotenuzasi qancha\?$/, "Катеты прямоугольного треугольника $1 и $2. Чему равна гипотенуза?"],
    [/^Kubning qirrasi (\d+)\. Hajmi qancha\?$/, "Ребро куба $1. Чему равен объём?"],
    [/^(\d+) burchakli qavariq ko‘pburchakning ichki burchaklari yig‘indisi necha gradus\?$/, "Чему равна сумма внутренних углов выпуклого $1-угольника (в градусах)?"],
    [/^Qirralari (\d+), (\d+), (\d+) bo‘lgan parallelepipedning hajmi qancha\?$/, "Чему равен объём параллелепипеда с рёбрами $1, $2, $3?"],
    // Savollar: algebra va aralash
    [/^(\d+)a \+ (\d+)a − (\d+)a = \(\?\)·a\. Qavs ichida qaysi son bo‘ladi\?$/, "$1a + $2a − $3a = (?)·a. Какое число в скобках?"],
    [/^\((.+)\) ([+−]) \((.+)\) ifodada ([ab]) oldidagi son nechta\?$/, "В выражении ($1) $2 ($3) чему равно число перед $4?"],
    [/^x² − (\d+)x \+ (\d+) = 0 tenglamaning katta ildizi nechaga teng\?$/, "Чему равен больший корень уравнения x² − $1x + $2 = 0?"],
    [/^(\d+) sonning (\d+)% i nechaga teng\?$/, "Чему равны $2% от числа $1?"],
    [/^(.+), \? Keyingi had qaysi\?$/, "$1, ? Каков следующий член?"]
  ];

  let lang = localStorage.getItem("math_games_language") || "uz";
  const orig = new WeakMap(), last = new WeakMap();

  function lookup(t) {
    if (Object.prototype.hasOwnProperty.call(EXACT, t)) return EXACT[t];
    for (const [re, rep] of PATTERNS) if (re.test(t)) return t.replace(re, rep);
    return null;
  }

  function tr(s) {
    const trimmed = s.trim();
    if (!trimmed) return s;
    const lead = s.match(/^\s*/)[0], trail = s.match(/\s*$/)[0];
    let out = lookup(trimmed);
    if (out == null) {
      const m = trimmed.match(/^([^\p{L}\p{N}]*)(.*?)([^\p{L}\p{N}]*)$/su);
      if (m && m[2]) {
        const core = lookup(m[2]);
        if (core != null) out = m[1] + core + m[3];
      }
    }
    return out == null ? s : lead + out + trail;
  }

  function skip(node) {
    const p = node.parentElement;
    return !p || p.tagName === "SCRIPT" || p.tagName === "STYLE";
  }

  function handleText(node) {
    if (skip(node)) return;
    const cur = node.nodeValue;
    if (last.get(node) === cur) return;
    orig.set(node, cur);
    if (lang === "ru") {
      const val = tr(cur);
      if (val !== cur) { last.set(node, val); node.nodeValue = val; }
    }
  }

  function textNodes(root) {
    const out = [];
    const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    while (w.nextNode()) out.push(w.currentNode);
    return out;
  }

  function applyPlaceholders(root) {
    (root.querySelectorAll ? root.querySelectorAll("[placeholder]") : []).forEach(el => {
      if (!el.dataset.uzPh) el.dataset.uzPh = el.getAttribute("placeholder");
      el.placeholder = lang === "ru" ? tr(el.dataset.uzPh) : el.dataset.uzPh;
    });
  }

  function applyAll() {
    textNodes(document.body).forEach(node => {
      if (skip(node)) return;
      if (!orig.has(node) || (last.get(node) !== node.nodeValue && last.has(node))) orig.set(node, node.nodeValue);
      const base = orig.get(node);
      const target = lang === "ru" ? tr(base) : base;
      if (node.nodeValue !== target) { node.nodeValue = target; last.set(node, target); }
    });
    applyPlaceholders(document.body);
    document.documentElement.lang = lang;
  }

  const observer = new MutationObserver(mutations => {
    for (const m of mutations) {
      if (m.type === "characterData") handleText(m.target);
      else m.addedNodes.forEach(n => {
        if (n.nodeType === 3) handleText(n);
        else if (n.nodeType === 1) { textNodes(n).forEach(handleText); applyPlaceholders(n); }
      });
    }
  });

  window.I18N = {
    get lang() { return lang; },
    tr,
    setLang(l) {
      lang = l === "ru" ? "ru" : "uz";
      localStorage.setItem("math_games_language", lang);
      applyAll();
    }
  };

  // alert() oynalari ham tarjima qilinadi
  const nativeAlert = window.alert.bind(window);
  window.alert = msg => nativeAlert(lang === "ru" ? tr(String(msg)) : msg);

  observer.observe(document.body, { childList: true, subtree: true, characterData: true });
  applyAll();
})();