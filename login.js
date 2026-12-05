const USERS_KEY = "math_games_users";
const PLAYERS_KEY = "math_games_players";
const SESSION_KEY = "math_games_session";

const loginForm = document.getElementById("loginForm");
const registerForm = document.getElementById("registerForm");
const recoveryForm = document.getElementById("recoveryForm");
const newPasswordForm = document.getElementById("newPasswordForm");

const loginTab = document.getElementById("loginTab");
const registerTab = document.getElementById("registerTab");
const authTabs = document.getElementById("authTabs");
const forgotBtn = document.getElementById("forgotBtn");
const backToLogin = document.getElementById("backToLogin");

let recoveryUser = null;

function getUsers() {
    try {
        const data = JSON.parse(localStorage.getItem(USERS_KEY));
        if (Array.isArray(data)) return data;
        if (data && typeof data === "object") return Object.values(data);
        return [];
    } catch {
        return [];
    }
}

function saveUsers(users) {
    localStorage.setItem(USERS_KEY, JSON.stringify(users));
}

function getPlayers() {
    try {
        const data = JSON.parse(localStorage.getItem(PLAYERS_KEY));
        return data && typeof data === "object" ? data : {};
    } catch {
        return {};
    }
}

function savePlayers(players) {
    localStorage.setItem(PLAYERS_KEY, JSON.stringify(players));
}

function findUser(username) {
    return getUsers().find(user =>
        user.username?.toLowerCase() === username.toLowerCase()
    );
}

function showMessage(id, message, success = false) {
    const element = document.getElementById(id);
    element.textContent = message;
    element.style.color = success ? "#4ade80" : "#fb7185";
}

function showForm(formName) {
    document.body.classList.toggle("recovery-mode", formName === "recovery" || formName === "newPassword");
    loginForm.classList.add("hidden");
    registerForm.classList.add("hidden");
    recoveryForm.classList.add("hidden");
    newPasswordForm.classList.add("hidden");

    authTabs.classList.add("hidden");
    forgotBtn.classList.add("hidden");
    backToLogin.classList.remove("hidden");

    if (formName === "login") {
        loginForm.classList.remove("hidden");
        authTabs.classList.remove("hidden");
        forgotBtn.classList.remove("hidden");
        backToLogin.classList.add("hidden");
    }

    if (formName === "register") {
        registerForm.classList.remove("hidden");
        authTabs.classList.remove("hidden");
        backToLogin.classList.add("hidden");
    }

    if (formName === "recovery") {
        recoveryForm.classList.remove("hidden");
    }

    if (formName === "newPassword") {
        newPasswordForm.classList.remove("hidden");
    }
}

// Вкладка входа
loginTab.addEventListener("click", () => {
    loginTab.classList.add("active");
    registerTab.classList.remove("active");
    showForm("login");

// ===== O'zbekcha / Ruscha =====
const LOGIN_UZ = {
    "Вход":"Kirish","Регистрация":"Ro‘yxatdan o‘tish",
    "С возвращением!":"Xush kelibsiz!","Войдите в свой аккаунт":"Akkauntingizga kiring",
    "Имя пользователя":"Foydalanuvchi nomi","Пароль":"Parol","Войти":"Kirish",
    "Не помните пароль?":"Parol esingizda yo‘qmi?","Количество XD":"XD miqdori","Например: 3":"Masalan: 3","Создать аккаунт":"Akkaunt yaratish",
    "Присоединяйтесь к Math Games":"Math Games’ga qo‘shiling",
    "Повторите пароль":"Parolni takrorlang",
    "Восстановление пароля":"Parolni tiklash",
    "Подтвердите данные своего аккаунта":"Akkaunt ma’lumotlarini tasdiqlang",
    "Количество золотых монет":"Oltin tanga soni","Уровень аккаунта":"Akkaunt darajasi",
    "Количество XP":"XP miqdori","Проверить данные":"Ma’lumotlarni tekshirish",
    "Новый пароль":"Yangi parol","Придумайте новый пароль для аккаунта":"Akkaunt uchun yangi parol o‘ylab toping",
    "Повторите новый пароль":"Yangi parolni takrorlang","Сохранить пароль":"Parolni saqlash",
    "Вернуться ко входу":"Kirishga qaytish",
    "Математика может быть интересной!":"Matematika qiziqarli bo‘lishi mumkin!",
    "Введите имя пользователя":"Foydalanuvchi nomini kiriting","Введите пароль":"Parolni kiriting",
    "Придумайте имя пользователя":"Foydalanuvchi nomini o‘ylab toping","Придумайте пароль":"Parol o‘ylab toping",
    "Введите новый пароль":"Yangi parolni kiriting","Например: 250":"Masalan: 250",
    "Например: 5":"Masalan: 5","Например: 120":"Masalan: 120"
};
const loginOriginal = new Map();
function applyLoginLang(lang) {
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    const nodes = [];
    while (walker.nextNode()) nodes.push(walker.currentNode);
    nodes.forEach(n => {
        const t = n.nodeValue.trim();
        if (!t) return;
        if (!loginOriginal.has(n)) loginOriginal.set(n, n.nodeValue);
        const orig = loginOriginal.get(n);
        const key = orig.trim();
        n.nodeValue = lang === "uz" && LOGIN_UZ[key] ? orig.replace(key, LOGIN_UZ[key]) : orig;
    });
    document.querySelectorAll("input[placeholder]").forEach(i => {
        if (!i.dataset.ph) i.dataset.ph = i.placeholder;
        i.placeholder = lang === "uz" && LOGIN_UZ[i.dataset.ph] ? LOGIN_UZ[i.dataset.ph] : i.dataset.ph;
    });
    document.documentElement.lang = lang;
}
const langSel = document.getElementById("loginLang");
if (langSel) {
    langSel.value = localStorage.getItem("math_games_lang") || "ru";
    applyLoginLang(langSel.value);
    langSel.addEventListener("change", () => {
        localStorage.setItem("math_games_lang", langSel.value);
        applyLoginLang(langSel.value);
    });
}
});

// Вкладка регистрации
registerTab.addEventListener("click", () => {
    registerTab.classList.add("active");
    loginTab.classList.remove("active");
    showForm("register");
});

// Регистрация
registerForm.addEventListener("submit", event => {
    event.preventDefault();

    const username = document.getElementById("registerUsername").value.trim();
    const password = document.getElementById("registerPassword").value;
    const repeat = document.getElementById("repeatPassword").value;

    if (username.length < 3) {
        return showMessage("registerMessage", "Имя должно содержать минимум 3 символа.");
    }

    if (password.length < 8) {
        return showMessage("registerMessage", "Пароль должен содержать минимум 8 символов.");
    }

    if (password !== repeat) {
        return showMessage("registerMessage", "Пароли не совпадают.");
    }

    const users = getUsers();

    if (users.some(user =>
        user.username?.toLowerCase() === username.toLowerCase()
    )) {
        return showMessage("registerMessage", "Это имя пользователя уже занято.");
    }

    const newUser = {
        username,
        password,
        gold: 100,
        level: 1,
        xp: 0,
        created: Date.now()
    };

    users.push(newUser);
    saveUsers(users);

    showMessage("registerMessage", "Аккаунт успешно создан!", true);

    registerForm.reset();

    setTimeout(() => {
        document.getElementById("loginUsername").value = username;
        loginTab.click();
    }, 900);
});

// Вход
loginForm.addEventListener("submit", event => {
    event.preventDefault();

    const username = document.getElementById("loginUsername").value.trim();
    const password = document.getElementById("loginPassword").value;

    // ADMIN / STADMIN: panelga o'tish
    const staffName = username.toLowerCase();
    if (staffName === "admin" || staffName === "stadmin") {
        window.location.href = staffName === "admin" ? "admin.html?role=admin" : "admin.html?role=st";
        return;
    }

    const user = findUser(username);

    if (!user || user.password !== password) {
        return showMessage("loginMessage", "Неверное имя пользователя или пароль.");
    }

    // Сохраняем сессию
    localStorage.setItem(SESSION_KEY, JSON.stringify({
        username: user.username
    }));

    window.location.href = "index.html";
});

// Забыли пароль
forgotBtn.addEventListener("click", () => {
    recoveryForm.reset();
    showForm("recovery");
});

// Проверка данных аккаунта
recoveryForm.addEventListener("submit", event => {
    event.preventDefault();

    const username = document.getElementById("recoveryUsername").value.trim();
    const level = Number(document.getElementById("recoveryLevel").value);
    const xd = Number(document.getElementById("recoveryXD").value);
    const xp = Number(document.getElementById("recoveryXP").value);

    const user = findUser(username);

    if (!user) {
        return showMessage("recoveryMessage", "Аккаунт не найден.");
    }

    const correctLevel = Number(user.level ?? 1);
    const correctXP = Number(user.xp ?? 0);
    const correctXD = Math.floor(correctXP / 100);

    if (level !== correctLevel || xd !== correctXD || xp !== correctXP) {
        return showMessage(
            "recoveryMessage",
            "Данные не совпадают. Проверьте информацию."
        );
    }

    recoveryUser = user.username;

    showForm("newPassword");
});

// Установка нового пароля
newPasswordForm.addEventListener("submit", event => {
    event.preventDefault();

    const password = document.getElementById("newPassword").value;
    const repeat = document.getElementById("repeatNewPassword").value;

    if (password.length < 8) {
        return showMessage(
            "newPasswordMessage",
            "Пароль должен содержать минимум 8 символов."
        );
    }

    if (password !== repeat) {
        return showMessage(
            "newPasswordMessage",
            "Пароли не совпадают."
        );
    }

    const users = getUsers();
    const user = users.find(item => item.username === recoveryUser);

    if (!user) {
        return showMessage(
            "newPasswordMessage",
            "Аккаунт не найден. Начните восстановление заново."
        );
    }

    user.password = password;
    saveUsers(users);

    showMessage(
        "newPasswordMessage",
        "Пароль успешно изменён! Выполняется вход...",
        true
    );

    localStorage.setItem(SESSION_KEY, JSON.stringify({
        username: user.username
    }));

    setTimeout(() => {
        window.location.href = "index.html";
    }, 1000);
});

// Возврат ко входу
backToLogin.addEventListener("click", () => {
    loginTab.classList.add("active");
    registerTab.classList.remove("active");
    showForm("login");
});

showForm("login");

// Username maydoni yonida 🔨 / 👑 belgisi
(function () {
    const input = document.getElementById("loginUsername");
    const icon = document.createElement("span");
    icon.style.cssText = "display:block;margin-top:6px;font-size:13px;color:#ffd66b";
    input.after(icon);
    input.addEventListener("input", () => {
        const v = input.value.trim().toLowerCase();
        icon.textContent = v === "admin" ? "🔨 Panel" : v === "stadmin" ? "👑 ST Panel" : "";
    });
})();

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
