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

const MAX_LEVEL = 500;              // har bir fan uchun
const SUBJECTS = [["arithmetic", "➗ Arifmetika"], ["algebra", "📐 Algebra"], ["geometry", "📏 Geometriya"]];
const STAGE_ICONS = { arithmetic: "➗", algebra: "📐", geometry: "📏" };
let levelTab = "arithmetic";

function normalizePlayer(p) {
    p.progress = p.progress || null;
    p.done = p.done || null;
    if (!p.progress || !p.done) {
        const oldDone = (p.doneLevels || []).filter(n => n <= MAX_LEVEL);
        p.done = { arithmetic: oldDone, algebra: [], geometry: [] };
        p.progress = { arithmetic: Math.min(Math.max(p.level || 1, 1), MAX_LEVEL), algebra: 0, geometry: 0 };
    }
    return p;
}

function subjectUnlocked(cat) {
    if (cat === "arithmetic") return true;
    if (cat === "algebra") return player.done.arithmetic.includes(MAX_LEVEL);
    if (cat === "geometry") return player.done.algebra.includes(MAX_LEVEL);
    return true;
}

function totalDone() {
    return player.done.arithmetic.length + player.done.algebra.length + player.done.geometry.length;
}

let player = normalizePlayer(loadData());

let currentCategory = "arithmetic";
let currentQuestions = [];
let questionIndex = 0;
let correctAnswers = 0;
let selectedAnswer = null;
let gameTimer = null;
let secondsLeft = 143 + Math.floor(level / MAX_LEVEL * 120);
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

    // Telefonda: faol menyu tugmasi ko'rinib tursin va sahifa tepadan boshlansin
    const activeBtn = document.querySelector(".nav-btn.active");
    const navBox = activeBtn && activeBtn.parentElement;
    if (navBox && navBox.scrollWidth > navBox.clientWidth) {
        navBox.scrollTo({
            left: activeBtn.offsetLeft - (navBox.clientWidth - activeBtn.clientWidth) / 2,
            behavior: "smooth"
        });
    }
    window.scrollTo({ top: 0 });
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

function updateSubjects() {
    document.querySelectorAll(".subject-btn").forEach(button => {
        const category = button.dataset.category;
        let unlocked = true;
        let note = "";

        if (category === "algebra" || category === "geometry") {
            unlocked = subjectUnlocked(category);
            note = category === "algebra"
                ? `Arifmetika ${MAX_LEVEL}-darajasini o‘tgach ochiladi!`
                : `Algebra ${MAX_LEVEL}-darajasini o‘tgach ochiladi!`;
        } else if (category === "logic") {
            unlocked = player.done.arithmetic.length >= 100;
            note = "Arifmetikada 100 ta daraja o‘tgach ochiladi!";
        } else if (category === "tests") {
            unlocked = player.done.arithmetic.length >= 200;
            note = "Arifmetikada 200 ta daraja o‘tgach ochiladi!";
        }

        button.disabled = !unlocked;
        button.textContent = unlocked ? "Boshlash" : "🔒 Qulflangan";

        button.onclick = () => {
            if (!unlocked) {
                alert(note);
                return;
            }
            currentCategory = category;

            if (category === "tests") {
                openPage("testSetup");
            } else if (category === "logic") {
                startGame(category);
            } else {
                levelTab = category;
                renderLevels();
                openPage("levels");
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

    let tabs = $("levelTabs");
    if (!tabs) {
        tabs = document.createElement("div");
        tabs.id = "levelTabs";
        tabs.className = "level-tabs";
        container.before(tabs);
    }
    tabs.innerHTML = "";
    SUBJECTS.forEach(([cat, label]) => {
        const tab = document.createElement("button");
        tab.className = "level-tab" + (cat === levelTab ? " active" : "");
        tab.textContent = label + (subjectUnlocked(cat) ? "" : " 🔒");
        tab.addEventListener("click", () => { levelTab = cat; renderLevels(); });
        tabs.appendChild(tab);
    });

    container.innerHTML = "";

    if (!subjectUnlocked(levelTab)) {
        const need = levelTab === "algebra" ? "Arifmetika" : "Algebra";
        container.innerHTML = `<p class="level-lock-note">🔒 Bu fan ${need} ${MAX_LEVEL}-darajasini o‘tgach ochiladi.</p>`;
        if ($("unlockedCount")) $("unlockedCount").textContent = 0;
        if ($("levelDoneCount")) $("levelDoneCount").textContent = 0;
        return;
    }

    const progress = player.progress[levelTab];
    const done = player.done[levelTab];

    if ($("unlockedCount")) $("unlockedCount").textContent = progress;
    if ($("levelDoneCount")) $("levelDoneCount").textContent = done.length;

    for (let i = 1; i <= MAX_LEVEL; i++) {
        const unlocked = i <= progress;
        const completed = done.includes(i);

        const button = document.createElement("button");
        button.className = "level-card " + (unlocked ? "unlocked" : "locked") + (completed ? " completed" : "");
        button.innerHTML = `
            <span>${completed ? "✅" : unlocked ? "🏆" : "🔒"}</span>
            <b>${i}-daraja</b>
            <small>${STAGE_ICONS[levelTab]}</small>
        `;
        button.disabled = !unlocked;
        button.addEventListener("click", () => {
            currentLevel = i;
            startGame(levelTab, i);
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

function pick(list) {
    return list[randomNumber(0, list.length - 1)];
}

function clamp01(value, min = 0.05) {
    return Math.min(1, Math.max(min, value));
}

// Qiyinlik t (0..1) oshgan sari yangi, murakkabroq turlar ochiladi
function pickTier(list, t) {
    const idx = Math.min(list.length - 1, Math.floor(t * list.length));
    return pick(list.slice(Math.max(0, idx - 2), idx + 1));
}

function evalTerms(nums, ops) {
    const n = [nums[0]], o = [];
    for (let i = 0; i < ops.length; i++) {
        if (ops[i] === "×") n[n.length - 1] *= nums[i + 1];
        else { o.push(ops[i]); n.push(nums[i + 1]); }
    }
    let result = n[0];
    for (let i = 1; i < n.length; i++) result = o[i - 1] === "+" ? result + n[i] : result - n[i];
    return result;
}

// 1-5: 1+9, 23+11 | 6-30: 45+32 | 31-80: 123+544, 455-233 | 81-200: 6×5, 8×11, 5×14
// 201-300: 23×11, 35×68 | 301-400: 3 ta son | 401-500: 112+443×54−34
function arithmeticByLevel(level) {
    const r = randomNumber;
    for (let attempt = 0; attempt < 60; attempt++) {
        let nums, ops;
        if (level <= 5) {
            const m = level <= 2 ? 10 : 30;
            nums = [r(1, m), r(1, m)]; ops = ["+"];
        } else if (level <= 30) {
            nums = [r(10, 99), r(10, 99)]; ops = [pick(["+", "-"])];
        } else if (level <= 80) {
            nums = [r(100, 999), r(100, 999)]; ops = [pick(["+", "-"])];
        } else if (level <= 130) {
            nums = [r(2, 12), r(2, 10 + Math.floor((level - 80) / 10))]; ops = ["×"];
        } else if (level <= 200) {
            nums = [r(2, 20), r(2, 20)]; ops = ["×"];
        } else if (level <= 300) {
            nums = [r(11, 99), r(11, 20 + Math.floor((level - 200) * 0.79))]; ops = ["×"];
        } else if (level <= 400) {
            const p = r(10, 99 + (level - 300) * 9), q = r(2, 20 + Math.floor((level - 300) / 4)), w = r(2, 20 + Math.floor((level - 300) / 4));
            if (Math.random() < 0.5) { nums = [p, q, w]; ops = [pick(["+", "-"]), "×"]; }
            else { nums = [q, w, p]; ops = ["×", pick(["+", "-"])]; }
        } else {
            const big = () => r(100, 999), mid = () => r(11, 99);
            nums = [big(), big(), mid(), r(10, 99)];
            ops = [pick(["+", "-"]), "×", pick(["+", "-"])];
            if (Math.random() < 0.4) { nums = [mid(), mid(), big(), r(10, 99)]; ops = ["×", pick(["+", "-"]), pick(["+", "-"])]; }
        }
        const answer = evalTerms(nums, ops);
        if (answer >= 0 && answer <= 999999) {
            let text = String(nums[0]);
            ops.forEach((op, i) => { text += ` ${op} ${nums[i + 1]}`; });
            return { text: text + " = ?", answer };
        }
    }
    return { text: "12 + 13 = ?", answer: 25 };
}

function geometryQuestion(t) {
    const s = () => randomNumber(2, 10 + Math.floor(t * 40));
    const list = [
        () => { const a = s(), b = s(); return { text: `To‘g‘ri to‘rtburchak tomonlari ${a} va ${b}. Yuzi qancha?`, answer: a * b }; },
        () => { const a = s(), b = s(); return { text: `To‘g‘ri to‘rtburchak tomonlari ${a} va ${b}. Perimetri qancha?`, answer: 2 * (a + b) }; },
        () => { const a = s(); return { text: `Kvadratning tomoni ${a}. Yuzi qancha?`, answer: a * a }; },
        () => { const x = randomNumber(20, 80), y = randomNumber(20, 80); return { text: `Uchburchakning ikki burchagi ${x}° va ${y}°. Uchinchi burchagi necha gradus?`, answer: 180 - x - y }; },
        () => { const b = s() * 2, h = s(); return { text: `Uchburchakning asosi ${b}, balandligi ${h}. Yuzi qancha?`, answer: b * h / 2 }; },
        () => { const a = s(), b = s(), h = s() * 2; return { text: `Trapetsiyaning asoslari ${a} va ${b}, balandligi ${h}. Yuzi qancha?`, answer: (a + b) * h / 2 }; },
        () => { const [p, q, r] = pick([[3, 4, 5], [5, 12, 13], [8, 15, 17], [7, 24, 25]]); const k = randomNumber(1, 2 + Math.floor(t * 12)); return { text: `To‘g‘ri burchakli uchburchakning katetlari ${p * k} va ${q * k}. Gipotenuzasi qancha?`, answer: r * k }; },
        () => { const a = s(); return { text: `Kubning qirrasi ${a}. Hajmi qancha?`, answer: a ** 3 }; },
        () => { const n = randomNumber(5, 12 + Math.floor(t * 10)); return { text: `${n} burchakli qavariq ko‘pburchakning ichki burchaklari yig‘indisi necha gradus?`, answer: (n - 2) * 180 }; },
        () => { const a = s(), b = s(), c = s(); return { text: `Qirralari ${a}, ${b}, ${c} bo‘lgan parallelepipedning hajmi qancha?`, answer: a * b * c }; }
    ];
    return pickTier(list, t)();
}

function algebraQuestion(t) {
    const n = () => randomNumber(2, 8 + Math.floor(t * 40));
    const list = [
        () => { const x = n(), a = n(); return { text: `x + ${a} = ${x + a}. x = ?`, answer: x }; },
        () => { const a = n(), x = a + n(); return { text: `x − ${a} = ${x - a}. x = ?`, answer: x }; },
        () => { const x = randomNumber(2, 15), m = randomNumber(2, 9 + Math.floor(t * 10)); return { text: `${m}x = ${m * x}. x = ?`, answer: x }; },
        () => { const x = randomNumber(2, 20), m = randomNumber(2, 12), e = n(); return { text: `${m}x + ${e} = ${m * x + e}. x = ?`, answer: x }; },
        () => { const a = randomNumber(2, 20), b = randomNumber(2, 20), c = randomNumber(1, a + b - 1); return { text: `${a}a + ${b}a − ${c}a = (?)·a. Qavs ichida qaysi son bo‘ladi?`, answer: a + b - c }; },
        () => {
            const a2 = n(), a1 = a2 + n(), b1 = n(), b2 = n();
            return pick([
                { text: `(${a1}a + ${b1}b) + (${a2}a + ${b2}b) ifodada a oldidagi son nechta?`, answer: a1 + a2 },
                { text: `(${a1}a + ${b1}b) + (${a2}a + ${b2}b) ifodada b oldidagi son nechta?`, answer: b1 + b2 },
                { text: `(${a1}a + ${b1}b) − (${a2}a + ${b2}b) ifodada a oldidagi son nechta?`, answer: a1 - a2 }
            ]);
        },
        () => { const x = randomNumber(2, 15), a = randomNumber(2, 9), b = n(); return { text: `${a}(x + ${b}) = ${a * (x + b)}. x = ?`, answer: x }; },
        () => { const x = randomNumber(2, 20), a = randomNumber(2, 9), p = n(); return { text: `${a}x + ${p} = x + ${(a - 1) * x + p}. x = ?`, answer: x }; },
        () => { const x = randomNumber(2, 30); return { text: `x² = ${x * x}, x > 0. x = ?`, answer: x }; },
        () => { const x = randomNumber(2, 40), y = randomNumber(1, x - 1); return { text: `x + y = ${x + y}, x − y = ${x - y}. x = ?`, answer: x }; },
        () => { const r1 = randomNumber(1, 12), r2 = randomNumber(r1 + 1, 20); return { text: `x² − ${r1 + r2}x + ${r1 * r2} = 0 tenglamaning katta ildizi nechaga teng?`, answer: r2 }; }
    ];
    return pickTier(list, t)();
}

// 701-999: aralash, tasodifiy va qiyin testlar
function mixedQuestion(level) {
    const t = clamp01(level / 1500, 0.2);

    const extras = [
        () => { const p = pick([5, 10, 15, 20, 25, 40, 50, 60, 75]), v = randomNumber(2, 60) * 20; return { text: `${v} sonning ${p}% i nechaga teng?`, answer: v * p / 100 }; },
        () => { const a = randomNumber(5, 40); return { text: `${a}² = ?`, answer: a * a }; },
        () => { const a = randomNumber(3, 15); return { text: `${a}³ = ?`, answer: a ** 3 }; },
        () => { const a = randomNumber(2, 9), q = randomNumber(2, 4); return { text: `${a}, ${a * q}, ${a * q * q}, ${a * q ** 3}, ? Keyingi had qaysi?`, answer: a * q ** 4 }; },
        () => { const d = randomNumber(3, 25), a1 = randomNumber(1, 50); return { text: `${a1}, ${a1 + d}, ${a1 + 2 * d}, ${a1 + 3 * d}, ? Keyingi had qaysi?`, answer: a1 + 4 * d }; }
    ];

    const roll = randomNumber(0, 5);
    if (roll === 0) return arithmeticByLevel(Math.max(1, Math.round(t * MAX_LEVEL)));
    if (roll === 1) return geometryQuestion(t);
    if (roll === 2) return algebraQuestion(t);
    return pick(extras)();
}

function buildOptions(answer) {
    const options = new Set([answer]);
    const spread = Math.max(5, Math.round(Math.abs(answer) * 0.12));
    let guard = 0;

    while (options.size < 4 && guard++ < 300) {
        const diff = randomNumber(1, spread);
        const wrong = answer + (Math.random() > 0.5 ? diff : -diff);
        if (wrong >= 0 && wrong !== answer) options.add(wrong);
    }
    while (options.size < 4) options.add(answer + options.size + 1);

    return [...options].sort(() => Math.random() - 0.5);
}

function generateQuestion(category, level) {
    let q;

    if (category === "arithmetic") {
        q = arithmeticByLevel(level);
    } else if (category === "geometry") {
        q = geometryQuestion(clamp01(level / MAX_LEVEL));
    } else if (category === "algebra") {
        q = algebraQuestion(clamp01(level / MAX_LEVEL));
    } else if (category === "tests") {
        q = mixedQuestion(level);
    } else {
        const a = randomNumber(2, 10);
        q = { text: `${a}, ${a * 2}, ${a * 3}, ?`, answer: a * 4 };
    }

    return { text: q.text, answer: q.answer, options: buildOptions(q.answer) };
}

/* =====================================
   GAME START
   ===================================== */

function startGame(category = "arithmetic", level = player.level) {
    clearInterval(gameTimer);

    currentCategory = category;
    currentLevel = level;
    $("game")?.classList.remove("finished");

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
    const baseReward = { 10: 30, 9: 25, 8: 20, 7: 15, 6: 10, 5: 5 }[correctAnswers] || 0;
    const reward = baseReward * (boostOn ? player.boost.mult : 1);
    const gainedXP = correctAnswers * 2;

    player.gold += reward;
    player.xp += gainedXP;
    player.completed++;
    player.correct += correctAnswers;

    let unlockNote = "";
    const cat = currentCategory;

    if (correctAnswers >= 5 && player.done[cat]) {
        if (!player.done[cat].includes(currentLevel)) player.done[cat].push(currentLevel);
        if (currentLevel >= player.progress[cat] && currentLevel < MAX_LEVEL) {
            player.progress[cat] = currentLevel + 1;
        }
        if (cat === "arithmetic" && currentLevel === MAX_LEVEL) {
            player.progress.algebra = Math.max(player.progress.algebra, 1);
            unlockNote = "🔓 Algebra ochildi!";
        }
        if (cat === "algebra" && currentLevel === MAX_LEVEL) {
            player.progress.geometry = Math.max(player.progress.geometry, 1);
            unlockNote = "🔓 Geometriya ochildi!";
        }
        player.level = totalDone() + 1;
    }

    player.streak = correctAnswers >= 5 ? player.streak + 1 : 0;

    savePlayer();

    const allDone = correctAnswers >= 5 && cat === "geometry" && currentLevel >= MAX_LEVEL;
    if (allDone) {
        player.finishedAll = true;
        savePlayer();
    }

    const message = allDone
        ? "🏆 Barakalla!"
        : correctAnswers >= 5
            ? "🎉 Tabriklaymiz! Keyingi daraja ochildi!"
            : "💪 Yana urinib ko‘ring! 5 ta to‘g‘ri javob kerak.";

    const finalSms = allDone ? `
            <div class="final-sms">
                <b>📩 Yangi xabar</b>
                <p>Barakalla, siz barcha darajalarni o‘tdingiz!</p>
                <p>Yangi darajalar har oyda chiqadi.</p>
                <p>O‘ynaganingiz uchun rahmat! ❤️</p>
            </div>` : "";

    const passed = correctAnswers >= 5;
    const isSubject = !!player.done[cat];
    const nextLevel = passed && isSubject && currentLevel < MAX_LEVEL ? currentLevel + 1 : null;
    const nextSubject = passed && currentLevel >= MAX_LEVEL
        ? (cat === "arithmetic" ? "algebra" : cat === "algebra" ? "geometry" : null)
        : null;
    const finishedLevel = currentLevel;

    const result = `
        <div class="result-card">
            <h2>${message}</h2>
            <p>To‘g‘ri javoblar: ${correctAnswers} / ${total}</p>
            <p>🪙 Mukofot: ${reward} oltin</p>
            <p>⚡ Tajriba: ${gainedXP} XP</p>
            ${finalSms}
            ${unlockNote ? `<p><b>${unlockNote}</b></p>` : ""}
            ${nextLevel ? `<button class="primary-btn" id="resultNext">➡️ Keyingi daraja (${nextLevel})</button>` : ""}
            ${nextSubject ? `<button class="primary-btn" id="resultNextSubject">🔓 ${nextSubject === "algebra" ? "Algebraga" : "Geometriyaga"} o‘tish</button>` : ""}
            <button class="primary-btn" id="resultAgain">🔁 Qayta o‘ynash</button>
            <button class="secondary-btn" id="resultLevels">🏆 Darajalar</button>
            <button class="secondary-btn" id="resultHome">Bosh sahifa</button>
        </div>
    `;

    $("game")?.classList.add("finished");
    $("gameStory").innerHTML = result;
    $("question").textContent = "Test tugadi!";
    $("answers").innerHTML = "";
    $("nextQuestion").hidden = true;

    $("resultHome")?.addEventListener("click", () => openPage("home"));
    $("resultNext")?.addEventListener("click", () => startGame(cat, nextLevel));
    $("resultNextSubject")?.addEventListener("click", () => {
        levelTab = nextSubject;
        startGame(nextSubject, 1);
    });
    $("resultLevels")?.addEventListener("click", () => {
        if (isSubject) levelTab = cat;
        renderLevels();
        openPage("levels");
    });
    $("resultAgain")?.addEventListener("click", () =>
        startGame(cat, finishedLevel)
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
        () => generateQuestion("tests", player.level)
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
        <h3>🎁 Promo-kod</h3>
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

// Tarjima i18n.js faylida (statik va dinamik matnlar, savollar, xabarlar)
function translatePage(language) {
    if (window.I18N) window.I18N.setLang(language);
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