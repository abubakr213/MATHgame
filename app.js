/* =====================================
   MATH GAMES — MAIN APP
   ===================================== */

const $ = id => document.getElementById(id);

const SESSION_KEY = "math_games_session";
let SESSION = null;
try { SESSION = JSON.parse(localStorage.getItem(SESSION_KEY)); } catch {}
if (!SESSION || !SESSION.username) {
    window.location.replace("login.html");
}
const SESSION_NAME = (SESSION && SESSION.username) || "";
const DB_KEY = "math_games_player_data:" + SESSION_NAME.toLowerCase();
const PROMO_KEY = "math_games_promocodes";
const SHOP_KEY = "math_games_shop_items";
const USERS_KEY = "math_games_users";

const DEFAULT_DATA = {
    username: "Player",
    login: "",
    gold: 100,
    xp: 0,
    level: 1,
    streak: 0,
    completed: 0,
    correct: 0,
    doneLevels: [],
    inventory: {},
    usedPromos: [],
    avatar: "👤"
};

function loadData() {
    try {
        const saved = JSON.parse(localStorage.getItem(DB_KEY));
        const rec = getUserRecord() || {};
        const base = {
            ...DEFAULT_DATA,
            username: rec.username || SESSION_NAME,
            login: rec.username || SESSION_NAME,
            gold: rec.gold ?? DEFAULT_DATA.gold,
            xp: rec.xp ?? 0,
            level: rec.level ?? 1,
            created: rec.created || null
        };
        return { ...base, ...(saved || {}), created: rec.created || (saved && saved.created) || null };
    } catch {
        return { ...DEFAULT_DATA };
    }
}

function getAllUsers() {
    try {
        const d = JSON.parse(localStorage.getItem(USERS_KEY));
        return Array.isArray(d) ? d : [];
    } catch { return []; }
}

function getUserRecord() {
    return getAllUsers().find(u =>
        (u.username || "").toLowerCase() === SESSION_NAME.toLowerCase());
}

const xdOf = xp => Math.floor(Number(xp || 0) / 100);

let player = loadData();

let currentCategory = "arithmetic";
let currentQuestions = [];
let questionIndex = 0;
let correctAnswers = 0;
let selectedAnswer = null;
let gameTimer = null;
let secondsLeft = 143;
let gameFinished = false;
let testCount = 10;
let currentLevel = 1;

/* =====================================
   SAVE AND UPDATE
   ===================================== */

function savePlayer() {
    localStorage.setItem(DB_KEY, JSON.stringify(player));
    // Reyting va parolni tiklash to'g'ri ishlashi uchun akkaunt yozuvini yangilaymiz
    const users = getAllUsers();
    const rec = users.find(u =>
        (u.username || "").toLowerCase() === SESSION_NAME.toLowerCase());
    if (rec) {
        rec.gold = player.gold;
        rec.xp = player.xp;
        rec.level = player.level;
        localStorage.setItem(USERS_KEY, JSON.stringify(users));
    }
    updateInterface();
}

function updateInterface() {
    const values = {
        gold: player.gold,
        username: player.username,
        homeUsername: player.username,
        level: player.level + "-daraja",
        homeLevel: player.level,
        homeXD: xdOf(player.xp),
        homeStreak: player.streak,
        homeDone: player.completed,
        sidebarXD: xdOf(player.xp),
        profileName: player.username,
        profileLevel: player.level,
        profileGold: player.gold,
        profileXD: xdOf(player.xp) + " XD (" + player.xp + " XP)",
        statsLevel: player.level,
        statsXD: xdOf(player.xp),
        statsDone: player.completed,
        statsStreak: player.streak
    };

    Object.entries(values).forEach(([id, value]) => {
        if ($(id)) $(id).textContent = value;
    });

    const xpProgress = player.xp % 100;

    if ($("sidebarXPBar")) {
        $("sidebarXPBar").style.width = xpProgress + "%";
    }

    updateSubjects();
    renderLevels();
    renderRanking();
    renderShop();
}

/* =====================================
   PAGE NAVIGATION
   ===================================== */

function openPage(page) {
    document.querySelectorAll(".page").forEach(section => {
        section.classList.remove("active");
    });

    if ($(page)) {
        $(page).classList.add("active");
    }

    document.querySelectorAll(".nav-btn").forEach(button => {
        button.classList.toggle(
            "active",
            button.dataset.page === page
        );
    });
}

document.querySelectorAll(".nav-btn").forEach(button => {
    button.addEventListener("click", () => {
        openPage(button.dataset.page);
    });
});

document.querySelectorAll("[data-open]").forEach(button => {
    button.addEventListener("click", () => {
        openPage(button.dataset.open);
    });
});

/* =====================================
   SUBJECTS
   ===================================== */

const subjectRequirements = {
    arithmetic: 1,
    algebra: 1,
    tests: 100,
    geometry: 125,
    logic: 150
};

function updateSubjects() {
    document.querySelectorAll(".subject-btn").forEach(button => {
        const category = button.dataset.category;
        const required = subjectRequirements[category] || 1;
        const unlocked = player.level >= required;

        button.disabled = !unlocked;
        button.textContent = unlocked ? "Boshlash" : "🔒 Qulflangan";

        button.onclick = () => {
            if (!unlocked) {
                alert(`${required}-darajada ochiladi!`);
                return;
            }

            currentCategory = category;

            if (category === "tests") {
                openPage("testSetup");
            } else {
                startGame(category);
            }
        };
    });
}

/* =====================================
   LEVELS
   ===================================== */

function renderLevels() {
    const container = $("levelsList");
    if (!container) return;

    container.innerHTML = "";

    const unlockedCount = player.level;
    const completedCount = player.doneLevels.length;

    if ($("unlockedCount")) {
        $("unlockedCount").textContent = unlockedCount;
    }

    if ($("levelDoneCount")) {
        $("levelDoneCount").textContent = completedCount;
    }

    for (let i = 1; i <= 200; i++) {
        const unlocked = i <= player.level;
        const completed = player.doneLevels.includes(i);

        const button = document.createElement("button");
        button.className = "level-card";

        if (unlocked) button.classList.add("unlocked");
        else button.classList.add("locked");

        if (completed) button.classList.add("completed");

        button.innerHTML = `
            <span>${completed ? "✅" : unlocked ? "🏆" : "🔒"}</span>
            <b>${i}-daraja</b>
        `;

        button.disabled = !unlocked;

        button.addEventListener("click", () => {
            currentLevel = i;
            startGame("arithmetic", i);
        });

        container.appendChild(button);
    }
}

/* =====================================
   QUESTION GENERATOR
   ===================================== */

function randomNumber(min, max) {
    return Math.floor(Math.random() * (max - min + 1)) + min;
}

function generateQuestion(category, level) {
    let a, b, answer, text;

    const difficulty = Math.min(level, 20);

    if (category === "algebra") {
        const x = randomNumber(2, 15);
        const multiplier = randomNumber(2, 9);
        const extra = randomNumber(1, 15);

        answer = x;
        text = `${multiplier}x + ${extra} = ${multiplier * x + extra}. x = ?`;
    } else if (category === "geometry") {
        a = randomNumber(2, 15);
        b = randomNumber(2, 15);
        answer = a * b;
        text = `To‘g‘ri to‘rtburchak tomonlari ${a} va ${b}. Yuzi qancha?`;
    } else if (category === "logic") {
        a = randomNumber(2, 10);
        b = a * 2;
        answer = b + 2;
        text = `${a}, ${b}, ${answer - 2}, ?`;
    } else {
        const operation = ["+", "-", "×", "÷"][randomNumber(0, 3)];

        if (operation === "+") {
            a = randomNumber(5, 20 + difficulty * 3);
            b = randomNumber(2, 20 + difficulty * 2);
            answer = a + b;
        } else if (operation === "-") {
            a = randomNumber(10, 50 + difficulty * 3);
            b = randomNumber(1, a);
            answer = a - b;
        } else if (operation === "×") {
            a = randomNumber(2, 12);
            b = randomNumber(2, 12);
            answer = a * b;
        } else {
            b = randomNumber(2, 12);
            answer = randomNumber(2, 12);
            a = b * answer;
        }

        text = `${a} ${operation} ${b} = ?`;
    }

    const options = new Set([answer]);

    while (options.size < 4) {
        const difference = randomNumber(1, 10);
        const wrong = answer + (Math.random() > 0.5 ? difference : -difference);

        if (wrong >= 0 && wrong !== answer) {
            options.add(wrong);
        }
    }

    return {
        text,
        answer,
        options: [...options].sort(() => Math.random() - 0.5)
    };
}

/* =====================================
   GAME START
   ===================================== */

function startGame(category = "arithmetic", level = player.level) {
    clearInterval(gameTimer);

    currentCategory = category;
    currentLevel = level;

    questionIndex = 0;
    correctAnswers = 0;
    selectedAnswer = null;
    gameFinished = false;
    secondsLeft = 143;

    testCount = 10;

    currentQuestions = Array.from(
        { length: testCount },
        () => generateQuestion(category, level)
    );

    if ($("gameTitle")) {
        $("gameTitle").textContent = categoryNames[category] || "Matematika";
    }

    if ($("gameCategory")) {
        $("gameCategory").textContent = categoryNames[category] || category;
    }

    if ($("gameStory")) {
        $("gameStory").textContent =
            "Savollarga to‘g‘ri javob bering va mukofot oling!";
    }

    if ($("gameCharacter")) {
        $("gameCharacter").textContent = "🧙‍♂️";
    }

    if ($("nextQuestion")) {
        $("nextQuestion").hidden = true;
    }

    if ($("answerMessage")) {
        $("answerMessage").textContent = "";
    }

    openPage("game");
    showQuestion();
    startTimer();
}

const categoryNames = {
    arithmetic: "➗ Arifmetika",
    algebra: "📐 Algebra",
    geometry: "📏 Geometriya",
    logic: "🧠 Logika",
    tests: "📝 Testlar"
};

/* =====================================
   SHOW QUESTION
   ===================================== */

function showQuestion() {
    if (gameFinished) return;

    const question = currentQuestions[questionIndex];

    if (!question) {
        finishGame();
        return;
    }

    selectedAnswer = null;

    $("gameProgress").textContent =
        `${questionIndex + 1} / ${currentQuestions.length}`;

    $("question").textContent = question.text;

    $("progressBar").style.width =
        ((questionIndex / currentQuestions.length) * 100) + "%";

    $("answerMessage").textContent = "";
    $("nextQuestion").hidden = true;

    const answers = $("answers");
    answers.innerHTML = "";

    question.options.forEach(option => {
        const button = document.createElement("button");
        button.className = "answer-option";
        button.textContent = option;

        button.addEventListener("click", () => {
            chooseAnswer(button, option);
        });

        answers.appendChild(button);
    });
}

/* =====================================
   ANSWER CHECK
   ===================================== */

function chooseAnswer(button, answer) {
    if (selectedAnswer !== null || gameFinished) return;

    selectedAnswer = answer;

    const question = currentQuestions[questionIndex];
    const buttons = $("answers").querySelectorAll("button");

    buttons.forEach(item => {
        item.disabled = true;

        if (Number(item.textContent) === question.answer) {
            item.classList.add("correct");
        }
    });

    if (answer === question.answer) {
        correctAnswers++;
        $("answerMessage").textContent = "✅ To‘g‘ri javob!";
    } else {
        button.classList.add("wrong");
        $("answerMessage").textContent = "❌ Noto‘g‘ri javob!";
    }

    $("nextQuestion").hidden = false;
}

$("nextQuestion")?.addEventListener("click", () => {
    questionIndex++;

    if (questionIndex >= currentQuestions.length) {
        finishGame();
    } else {
        showQuestion();
    }
});

/* =====================================
   TIMER
   ===================================== */

function startTimer() {
    updateTimerText();

    gameTimer = setInterval(() => {
        secondsLeft--;

        updateTimerText();

        if (secondsLeft <= 0) {
            finishGame();
        }
    }, 1000);
}

function updateTimerText() {
    const min = Math.floor(secondsLeft / 60);
    const sec = secondsLeft % 60;

    const timerElement = $("gameTimer");

    if (timerElement) {
        timerElement.textContent =
            `${String(min).padStart(2, "0")}:${String(sec).padStart(2, "0")}`;
    }
}

/* =====================================
   FINISH GAME
   ===================================== */

function finishGame() {
    if (gameFinished) return;

    gameFinished = true;
    clearInterval(gameTimer);

    const total = currentQuestions.length;
    const boostOn = player.boost && player.boost.until > Date.now();
    const reward = Math.max(10, Math.round(10 + correctAnswers * 7)) *
        (boostOn ? player.boost.mult : 1);
    const gainedXP = correctAnswers * 5;

    player.gold += reward;
    player.xp += gainedXP;
    player.completed++;
    player.correct += correctAnswers;

    if (correctAnswers >= 5) {
        player.doneLevels = [
            ...new Set([...player.doneLevels, currentLevel])
        ];

        if (currentLevel >= player.level) {
            player.level = currentLevel + 1;
        }
    }

    player.streak = correctAnswers >= 5 ? player.streak + 1 : 0;

    savePlayer();

    const message = correctAnswers >= 5
        ? "🎉 Tabriklaymiz! Keyingi daraja ochildi!"
        : "💪 Yana urinib ko‘ring! 5 ta to‘g‘ri javob kerak.";

    const result = `
        <div class="result-card">
            <h2>${message}</h2>
            <p>To‘g‘ri javoblar: ${correctAnswers} / ${total}</p>
            <p>🪙 Mukofot: ${reward} oltin</p>
            <p>⚡ Tajriba: ${gainedXP} XP</p>
            <button class="primary-btn" id="resultHome">Bosh sahifa</button>
            <button class="primary-btn" id="resultAgain">Qayta o‘ynash</button>
        </div>
    `;

    $("gameStory").innerHTML = result;
    $("question").textContent = "Test tugadi!";
    $("answers").innerHTML = "";
    $("nextQuestion").hidden = true;

    $("resultHome")?.addEventListener("click", () => openPage("home"));
    $("resultAgain")?.addEventListener("click", () =>
        startGame(currentCategory, currentLevel)
    );
}

/* =====================================
   TEST SETUP
   ===================================== */

$("testAudience")?.addEventListener("change", event => {
    const value = event.target.value;

    $("schoolGradeBox").hidden = value !== "school";
    $("teacherLevelBox").hidden = value !== "teacher";
    $("courseBox").hidden = value !== "university";
});

$("beginTest")?.addEventListener("click", () => {
    testCount = Number($("testCount").value) || 10;

    currentCategory = "tests";

    startGame("tests", player.level);

    currentQuestions = Array.from(
        { length: testCount },
        () => generateQuestion("arithmetic", player.level)
    );

    showQuestion();
});

/* =====================================
   SHOP — ADMIN ITEMS
   ===================================== */

function getShopItems() {
    const defaultItemsBase = [
        {
            id: "freeze",
            name: "Muzlatkich",
            description: "Kunlik seriyani saqlab qoladi.",
            icon: "🧊",
            price: 150
        },
        {
            id: "avatar",
            name: "Yangi avatar",
            description: "Profil avataringizni yangilang.",
            icon: "🎭",
            price: 250
        },
        {
            id: "task",
            name: "Topshiriqlar to‘plami",
            description: "Qo‘shimcha topshiriqlar.",
            icon: "📦",
            price: 50
        }
    ];

    let over = {};
    try { over = JSON.parse(localStorage.getItem("mg_shop_over")) || {}; } catch {}
    const defaultItems = defaultItemsBase.map(i => ({ ...i, ...(over[i.id] || {}) }));

    try {
        const adminItems = JSON.parse(localStorage.getItem(SHOP_KEY));

        if (Array.isArray(adminItems)) {
            return [...defaultItems, ...adminItems.filter(i => (!i.expires || i.expires > Date.now()) && (!i.expiresAt || i.expiresAt > Date.now()))];
        }
    } catch {}

    return defaultItems;
}

function renderShop() {
    const container = document.querySelector("#shop .shop-grid");
    if (!container) return;

    const items = getShopItems();

    container.innerHTML = "";

    items.forEach(item => {
        const card = document.createElement("div");
        card.className = "shop-card";

        const icon = document.createElement("span");
        icon.textContent = item.icon || "🎁";

        const title = document.createElement("h2");
        title.textContent = item.name;

        const description = document.createElement("p");
        description.textContent = item.description || "";

        const price = document.createElement("b");
        price.textContent = `${Number(item.price)} 🪙`;

        const buy = document.createElement("button");
        buy.className = "buy-btn";
        buy.textContent = "Sotib olish";

        buy.addEventListener("click", () => {
            buyItem(item);
        });

        card.append(icon, title, description, price, buy);
        container.appendChild(card);
    });
}

function buyItem(item) {
    const price = Number(item.price);

    if (!Number.isFinite(price) || price < 0) {
        alert("Mahsulot narxi noto‘g‘ri!");
        return;
    }

    if (player.gold < price) {
        alert("Oltiningiz yetarli emas!");
        return;
    }

    player.gold -= price;

    if (!player.inventory[item.id]) {
        player.inventory[item.id] = 0;
    }

    player.inventory[item.id]++;

    savePlayer();

    if ($("shopMessage")) {
        $("shopMessage").textContent =
            `${item.name} sotib olindi! Jami: ${player.inventory[item.id]} ta.`;
    }
}

/* =====================================
   PROMO CODES
   ===================================== */

function createPromoArea() {
    const shop = $("shop");
    if (!shop || $("promoArea")) return;

    const area = document.createElement("div");
    area.id = "promoArea";
    area.className = "settings-card";

    area.innerHTML = `
        <h2>🎁 Promo-kod</h2>
        <p>Admin yoki ST Admin bergan promo-kodni kiriting.</p>
        <div class="promo-form">
            <input id="promoInput" type="text" placeholder="Promo-kodni kiriting">
            <button id="promoButton" class="primary-btn">Ishlatish</button>
        </div>
        <p id="promoMessage"></p>
    `;

    shop.appendChild(area);

    $("promoButton").addEventListener("click", redeemPromo);

    $("promoInput").addEventListener("keydown", event => {
        if (event.key === "Enter") redeemPromo();
    });
}

function getPromoList() {
    try {
        const list = JSON.parse(localStorage.getItem(PROMO_KEY));

        if (Array.isArray(list)) return list;

        if (list && typeof list === "object") {
            return Object.entries(list).map(([code, value]) => ({
                code,
                ...(typeof value === "object" ? value : { reward: value })
            }));
        }
    } catch {}

    return [];
}

function redeemPromo() {
    const input = $("promoInput");
    const message = $("promoMessage");

    const code = input.value.trim().toUpperCase();

    if (!code) {
        message.textContent = "Promo-kodni kiriting!";
        return;
    }

    if (player.usedPromos.includes(code)) {
        message.textContent = "Bu promo-kodni avval ishlatgansiz!";
        return;
    }

    const promo = getPromoList().find(item =>
        String(item.code || "").trim().toUpperCase() === code &&
        item.active !== false
    );

    if (!promo) {
        message.textContent = "Promo-kod topilmadi yoki faol emas!";
        return;
    }

    if (promo.boostMult) {
        player.boost = {
            mult: Number(promo.boostMult),
            until: Date.now() + Number(promo.boostMinutes || 10) * 60000
        };
        player.usedPromos.push(code);
        savePlayer();
        input.value = "";
        message.textContent =
            `🎉 ${promo.boostMult}X tanga ${promo.boostMinutes || 10} daqiqaga faollashtirildi!`;
        return;
    }

    const reward = Number(promo.reward ?? promo.gold ?? 0);

    if (!Number.isFinite(reward) || reward <= 0) {
        message.textContent = "Promo-kod mukofoti noto‘g‘ri!";
        return;
    }

    player.gold += reward;
    player.usedPromos.push(code);

    savePlayer();

    input.value = "";

    message.textContent =
        `🎉 Muvaffaqiyatli! Balansingizga ${reward} oltin tanga qo‘shildi!`;
}

/* =====================================
   RANKING
   ===================================== */

function currentLang() {
    return ($("languageSelect") && $("languageSelect").value) || "uz";
}

function formatDate(ts) {
    if (!ts) return "—";
    const d = new Date(ts);
    const ru = currentLang() === "ru";
    const months = ru
        ? ["января","февраля","марта","апреля","мая","июня","июля","августа","сентября","октября","ноября","декабря"]
        : ["yanvar","fevral","mart","aprel","may","iyun","iyul","avgust","sentyabr","oktyabr","noyabr","dekabr"];
    return ru
        ? `${d.getDate()} ${months[d.getMonth()]} ${d.getFullYear()}`
        : `${d.getFullYear()}-yil ${d.getDate()}-${months[d.getMonth()]}`;
}

function renderRanking() {
    const body = $("rankingList");
    if (!body) return;

    const list = getAllUsers().map(u => ({
        username: u.username || "Player",
        level: Number(u.level || 1),
        xp: Number(u.xp || 0),
        gold: Number(u.gold || 0),
        created: u.created || null
    }));

    list.sort((a, b) => b.xp - a.xp);
    body.innerHTML = "";

    list.slice(0, 20).forEach((user, index) => {
        const row = document.createElement("tr");
        row.style.cursor = "pointer";

        [index + 1, user.username, user.level, xdOf(user.xp)].forEach(value => {
            const cell = document.createElement("td");
            cell.textContent = value;
            row.appendChild(cell);
        });

        row.addEventListener("click", () => showPublicProfile(user));
        body.appendChild(row);
    });
}

function showPublicProfile(user) {
    const box = $("publicProfileContent");
    if (!box) return;
    const ru = currentLang() === "ru";

    box.innerHTML = "";

    const card = document.createElement("div");
    card.className = "profile-card";

    const avatar = document.createElement("div");
    avatar.className = "avatar large";
    avatar.textContent = "👤";

    const name = document.createElement("h2");
    name.textContent = user.username;

    card.append(avatar, name);

    [
        [ru ? "Уровень" : "Daraja", user.level],
        ["🪙 " + (ru ? "Золото" : "Oltin tanga"), user.gold],
        ["⭐ XP", user.xp],
        ["⚡ XD", xdOf(user.xp)],
        [ru ? "Аккаунт создан" : "Akkaunt ochilgan", formatDate(user.created)]
    ].forEach(([label, value]) => {
        const p = document.createElement("p");
        p.textContent = label + ": ";
        const b = document.createElement("b");
        b.textContent = value;
        p.appendChild(b);
        card.appendChild(p);
    });

    box.appendChild(card);
    openPage("publicProfile");
}

/* =====================================
   PROFILE
   ===================================== */

function profileMsg(id, text, ok = false) {
    const el = $(id);
    if (!el) return;
    el.textContent = text;
    el.style.color = ok ? "#35c98b" : "#ff6b6b";
}

$("saveProfileBtn")?.addEventListener("click", () => {
    const newName = $("editUsername").value.trim();
    const current = $("editCurrentPassword").value;
    const users = getAllUsers();
    const rec = users.find(u =>
        (u.username || "").toLowerCase() === SESSION_NAME.toLowerCase());

    if (!rec) return profileMsg("profileMessage", "Akkaunt topilmadi.");
    if (!current) return profileMsg("profileMessage", "Hozirgi parolni kiriting.");
    if (current !== rec.password) return profileMsg("profileMessage", "Hozirgi parol noto‘g‘ri!");
    if (newName.length < 3) return profileMsg("profileMessage", "Ism kamida 3 ta belgidan iborat bo‘lsin.");
    if (["admin", "stadmin"].includes(newName.toLowerCase())) {
        return profileMsg("profileMessage", "Bu ismni tanlab bo‘lmaydi.");
    }
    if (users.some(u => u !== rec &&
        (u.username || "").toLowerCase() === newName.toLowerCase())) {
        return profileMsg("profileMessage", "Bu ism band. Boshqa ism tanlang.");
    }
    if (newName === rec.username) return profileMsg("profileMessage", "Bu sizning hozirgi ismingiz.");

    const oldName = rec.username;
    rec.username = newName;
    localStorage.setItem(USERS_KEY, JSON.stringify(users));

    // O'yin ma'lumotini yangi ism ostiga ko'chiramiz
    player.username = newName;
    player.login = newName;
    localStorage.setItem("math_games_player_data:" + newName.toLowerCase(), JSON.stringify(player));
    if (DB_KEY !== "math_games_player_data:" + newName.toLowerCase()) {
        localStorage.removeItem(DB_KEY);
    }
    localStorage.setItem(SESSION_KEY, JSON.stringify({ username: newName }));

    // Agar bu akkaunt admin bo'lsa, admin logini ham yangilanadi
    try {
        const staff = JSON.parse(localStorage.getItem("mg_staff"));
        const adm = staff && staff.admins && staff.admins.find(a => a.login === oldName);
        if (adm) {
            adm.login = newName;
            localStorage.setItem("mg_staff", JSON.stringify(staff));
        }
    } catch {}

    profileMsg("profileMessage", "Ism o‘zgartirildi!", true);
    setTimeout(() => window.location.reload(), 900);
});

$("changePasswordBtn")?.addEventListener("click", () => {
    const oldPassword = $("oldPassword").value;
    const newPassword = $("newPassword").value;
    const confirmPassword = $("confirmPassword").value;
    const users = getAllUsers();
    const rec = users.find(u =>
        (u.username || "").toLowerCase() === SESSION_NAME.toLowerCase());

    if (!oldPassword || !newPassword || !confirmPassword) {
        return profileMsg("passwordMessage", "Barcha maydonlarni to‘ldiring.");
    }
    if (!rec || oldPassword !== rec.password) {
        return profileMsg("passwordMessage", "Hozirgi parol noto‘g‘ri!");
    }
    if (newPassword.length < 8) {
        return profileMsg("passwordMessage", "Yangi parol kamida 8 ta belgidan iborat bo‘lsin.");
    }
    if (newPassword !== confirmPassword) {
        return profileMsg("passwordMessage", "Yangi parollar mos emas.");
    }
    if (newPassword === oldPassword) {
        return profileMsg("passwordMessage", "Yangi parol eskisidan farq qilsin.");
    }

    rec.password = newPassword;
    localStorage.setItem(USERS_KEY, JSON.stringify(users));
    $("oldPassword").value = $("newPassword").value = $("confirmPassword").value = "";
    profileMsg("passwordMessage", "Parol muvaffaqiyatli o‘zgartirildi!", true);
});

/* =====================================
   ADVENTURE
   ===================================== */

$("startAdventure")?.addEventListener("click", () => {
    startGame("arithmetic");
});

$("backToGamePage")?.addEventListener("click", () => {
    clearInterval(gameTimer);
    openPage("home");
});

$("backToRanking")?.addEventListener("click", () => {
    openPage("ranking");
});

/* =====================================
   THEME
   ===================================== */

$("themeBtn")?.addEventListener("click", () => {
    document.body.classList.toggle("light");

    const light = document.body.classList.contains("light");

    $("themeBtn").textContent = light ? "☀️" : "🌙";

    localStorage.setItem(
        "math_games_theme",
        light ? "light" : "dark"
    );
});

const savedTheme = localStorage.getItem("math_games_theme");

if (savedTheme === "light") {
    document.body.classList.add("light");

    if ($("themeBtn")) {
        $("themeBtn").textContent = "☀️";
    }
}

/* =====================================
   COLORS
   ===================================== */

document.querySelectorAll(".color-btn").forEach(button => {
    button.addEventListener("click", () => {
        const color = button.dataset.color;

        document.body.dataset.color = color;

        localStorage.setItem("math_games_color", color);
    });
});

const savedColor = localStorage.getItem("math_games_color");

if (savedColor) {
    document.body.dataset.color = savedColor;
}

/* =====================================
   LOGOUT
   ===================================== */

$("logoutBtn")?.addEventListener("click", () => {
    if (confirm("Hisobdan chiqmoqchimisiz?")) {
        sessionStorage.clear();
        localStorage.removeItem(SESSION_KEY);
        window.location.href = "login.html";
    }
});

/* =====================================
   INITIALIZATION
   ===================================== */

createPromoArea();
updateInterface();
// ===============================
// UZBEKCHA - RUSCHA TIL TIZIMI
// ===============================

const translations = {
    "Bosh sahifa": "Главная",
    "Sarguzasht": "Приключение",
    "Darajalar": "Уровни",
    "Reyting": "Рейтинг",
    "Profil": "Профиль",
    "Statistika": "Статистика",
    "Do‘kon": "Магазин",
    "Do'kon": "Магазин",
    "Boshlash": "Начать",
    "Davom etish": "Продолжить",
    "Orqaga": "Назад",
    "Keyingi savol": "Следующий вопрос",
    "Tekshirish": "Проверить",
    "Saqlash": "Сохранить",
    "Bekor qilish": "Отмена",
    "Sotib olish": "Купить",
    "Oltin": "Золото",
    "Daraja": "Уровень",
    "Tajriba": "Опыт",
    "O‘yin": "Игра",
    "O'yin": "Игра",
    "Savol": "Вопрос",
    "Javob": "Ответ",
    "To‘g‘ri!": "Правильно!",
    "To'g'ri!": "Правильно!",
    "Noto‘g‘ri!": "Неправильно!",
    "Noto'g'ri!": "Неправильно!",
    "Ismingiz": "Ваше имя",
    "Login": "Логин",
    "Parol": "Пароль",
    "Eski parol": "Старый пароль",
    "Yangi parol": "Новый пароль",
    "Parolni tasdiqlash": "Подтвердить пароль",
    "Foydalanuvchi": "Пользователь",
    "Algebra": "Алгебра",
    "Arifmetika": "Арифметика",
    "Geometriya": "Геометрия",
    "Mantiq": "Логика",
    "Testlar": "Тесты",
    "Oson": "Лёгкий",
    "O‘rta": "Средний",
    "O'rta": "Средний",
    "Qiyin": "Сложный",
    "Sotib olindi!": "Куплено!",
    "Mablag‘ yetarli emas!": "Недостаточно средств!",
    "Mablag' yetarli emas!": "Недостаточно средств!",
    "Promo kod": "Промокод",
    "Promo kodni qo‘llash": "Применить промокод",
    "Promo kodni qo'llash": "Применить промокод",
    "Bepul": "Бесплатно",
    "Do‘kon": "Магазин",
    "Xush kelibsiz!": "Добро пожаловать!",
    "Sizning balansingizga 100 oltin tanga qo‘shildi": "На ваш баланс добавлено 100 золотых монет"
};

function translatePage(language) {
    const isRussian = language === "ru";

    // Oddiy matnlarni tarjima qilish
    const walker = document.createTreeWalker(
        document.body,
        NodeFilter.SHOW_TEXT
    );

    let node;

    while (node = walker.nextNode()) {
        const original = node.nodeValue.trim();

        if (!original) continue;

        if (isRussian && translations[original]) {
            node.nodeValue = node.nodeValue.replace(
                original,
                translations[original]
            );
        } else if (!isRussian) {
            const originalText = Object.keys(translations).find(
                key => translations[key] === original
            );

            if (originalText) {
                node.nodeValue = node.nodeValue.replace(
                    original,
                    originalText
                );
            }
        }
    }

    // Input placeholder tarjimasi
    document.querySelectorAll("input, textarea").forEach(element => {
        const placeholder = element.getAttribute("placeholder");

        if (!element.dataset.uzPlaceholder && placeholder) {
            element.dataset.uzPlaceholder = placeholder;
        }

        const original = element.dataset.uzPlaceholder;

        if (original) {
            element.placeholder = isRussian
                ? (translations[original] || original)
                : original;
        }
    });

    // Select ichidagi variantlar
    document.querySelectorAll("select option").forEach(option => {
        if (!option.dataset.uzText) {
            option.dataset.uzText = option.textContent;
        }

        const original = option.dataset.uzText;

        option.textContent = isRussian
            ? (translations[original] || original)
            : original;
    });

    localStorage.setItem("math_games_language", language);
}

// Til tanlash
const languageSelect = document.getElementById("languageSelect");

if (languageSelect) {
    const savedLanguage =
        localStorage.getItem("math_games_language") || "uz";

    languageSelect.value = savedLanguage;

    translatePage(savedLanguage);

    languageSelect.addEventListener("change", function () {
        translatePage(this.value);
    });
}
// Parol maydonlariga 👁 tugmasi
(function () {
    document.querySelectorAll('input[type="password"]').forEach(input => {
        if (input.parentElement.classList.contains("pw-wrap")) return;
        const wrap = document.createElement("div");
        wrap.className = "pw-wrap";
        input.parentNode.insertBefore(wrap, input);
        wrap.append(input);
        const eye = document.createElement("button");
        eye.type = "button";
        eye.className = "pw-eye";
        eye.textContent = "👁";
        eye.onclick = () => {
            const hidden = input.type === "password";
            input.type = hidden ? "text" : "password";
            eye.textContent = hidden ? "🙈" : "👁";
        };
        wrap.append(eye);
    });
})();