
const $ = id => document.getElementById(id);

// STORAGE
const USERS_KEY = "math_games_users";
const DB_KEY = "math_games_player_data";
const ADMIN_KEY = "math_games_admin";
const ADMIN_SESSION_KEY = "math_games_admin_session";
const SHOP_KEY = "math_games_shop_items";
const PROMO_KEY = "math_games_promocodes";

// DEFAULT ADMIN
const DEFAULT_ADMIN = {
    username: "Abubakr",
    password: "Adminmin"
};

function getAdmin() {
    return JSON.parse(localStorage.getItem(ADMIN_KEY) || "null") || {
        ...DEFAULT_ADMIN
    };
}

function getUsers() {
    return JSON.parse(localStorage.getItem(USERS_KEY) || "[]");
}

function saveUsers(users) {
    localStorage.setItem(USERS_KEY, JSON.stringify(users));
}

function getPlayers() {
    return JSON.parse(localStorage.getItem(DB_KEY) || "{}");
}

function savePlayers(players) {
    localStorage.setItem(DB_KEY, JSON.stringify(players));
}

function getShopItems() {
    return JSON.parse(localStorage.getItem(SHOP_KEY) || "[]");
}

function saveShopItems(items) {
    localStorage.setItem(SHOP_KEY, JSON.stringify(items));
}

function getPromos() {
    return JSON.parse(localStorage.getItem(PROMO_KEY) || "[]");
}

function savePromos(promos) {
    localStorage.setItem(PROMO_KEY, JSON.stringify(promos));
}

function showMessage(id, message, success = false) {
    const element = $(id);
    element.textContent = message;
    element.style.color = success ? "#4ade80" : "#f87171";
}

// ADMIN LOGIN

$("adminLoginForm").addEventListener("submit", event => {
    event.preventDefault();

    const admin = getAdmin();
    const username = $("adminLogin").value.trim();
    const password = $("adminPassword").value;

    if (
        username !== admin.username ||
        password !== admin.password
    ) {
        showMessage("loginError", "Неверный логин или пароль.");
        return;
    }

    sessionStorage.setItem(ADMIN_SESSION_KEY, "true");

    $("loginScreen").classList.add("hidden");
    $("adminApp").classList.remove("hidden");

    updateDashboard();
    renderShop();
    renderPromos();
});

// CHECK ADMIN SESSION

function checkAdminSession() {
    if (sessionStorage.getItem(ADMIN_SESSION_KEY) === "true") {
        $("loginScreen").classList.add("hidden");
        $("adminApp").classList.remove("hidden");

        updateDashboard();
        renderShop();
        renderPromos();
    }
}

// NAVIGATION

function openSection(sectionId) {
    document.querySelectorAll(".admin-section").forEach(section => {
        section.classList.remove("active");
    });

    document.querySelectorAll(".nav-btn").forEach(button => {
        button.classList.toggle(
            "active",
            button.dataset.section === sectionId
        );
    });

    $(sectionId).classList.add("active");

    const titles = {
        dashboard: "Обзор",
        players: "Управление игроками",
        shop: "Магазин",
        promos: "Промокоды",
        security: "Безопасность"
    };

    $("sectionTitle").textContent = titles[sectionId] || "Admin Panel";
}

document.querySelectorAll(".nav-btn").forEach(button => {
    button.addEventListener("click", () => {
        openSection(button.dataset.section);
    });
});

document.querySelectorAll("[data-go]").forEach(button => {
    button.addEventListener("click", () => {
        openSection(button.dataset.go);
    });
});

// DASHBOARD

function updateDashboard() {
    const users = getUsers();
    const items = getShopItems();
    const promos = getPromos();

    $("totalPlayers").textContent = users.length;
    $("totalItems").textContent = items.length;
    $("totalPromos").textContent = promos.length;
}

// PLAYER MANAGEMENT

let selectedPlayer = null;

function findPlayer(username) {
    const users = getUsers();
    const players = getPlayers();

    const user = users.find(
        item => item.username.toLowerCase() === username.toLowerCase()
    );

    const playerKey = Object.keys(players).find(
        key => key.toLowerCase() === username.toLowerCase()
    );

    if (!user && !playerKey) return null;

    const actualName = user?.username || playerKey;
    const data = players[playerKey] || {};

    return {
        username: actualName,
        gold: Number(data.gold ?? user?.gold ?? 100),
        xp: Number(data.xp ?? user?.xp ?? 0),
        xd: Number(data.xd ?? user?.xd ?? 0),
        level: Number(data.level ?? user?.level ?? 1)
    };
}

function renderPlayer(player) {
    selectedPlayer = player.username;

    $("playerResult").innerHTML = `
        <div class="player-box">
            <h3>👤 ${escapeHTML(player.username)}</h3>

            <div class="player-stats">
                <div class="player-stat">
                    <span>🪙 GOLD</span>
                    <strong>${player.gold}</strong>
                </div>
                <div class="player-stat">
                    <span>⚡ XP</span>
                    <strong>${player.xp}</strong>
                </div>
                <div class="player-stat">
                    <span>💎 XD</span>
                    <strong>${player.xd}</strong>
                </div>
                <div class="player-stat">
                    <span>🏆 LEVEL</span>
                    <strong>${player.level}</strong>
                </div>
            </div>

            <div class="reward-grid">
                ${createRewardControl("gold", "🪙 GOLD")}
                ${createRewardControl("xp", "⚡ XP")}
                ${createRewardControl("xd", "💎 XD")}
            </div>
        </div>
    `;
}

function createRewardControl(type, title) {
    return `
        <div class="reward-control">
            <h4>${title}</h4>
            <input
                type="number"
                min="1"
                id="amount-${type}"
                placeholder="Количество"
            >
            <div class="reward-buttons">
                <button
                    class="add-btn"
                    data-reward="${type}"
                    data-action="add"
                >+</button>
                <button
                    class="remove-btn"
                    data-reward="${type}"
                    data-action="remove"
                >−</button>
            </div>
        </div>
    `;
}

function escapeHTML(value) {
    return String(value).replace(/[&<>"']/g, char => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
    })[char]);
}

$("searchPlayerBtn").addEventListener("click", searchPlayer);

$("playerSearch").addEventListener("keydown", event => {
    if (event.key === "Enter") searchPlayer();
});

function searchPlayer() {
    const username = $("playerSearch").value.trim();

    if (!username) {
        $("playerResult").textContent = "Введите имя игрока.";
        return;
    }

    const player = findPlayer(username);

    if (!player) {
        selectedPlayer = null;
        $("playerResult").textContent = "Игрок не найден.";
        return;
    }

    renderPlayer(player);
}

$("playerResult").addEventListener("click", event => {
    const button = event.target.closest("[data-reward]");

    if (!button || !selectedPlayer) return;

    const type = button.dataset.reward;
    const action = button.dataset.action;
    const amount = Number($(`amount-${type}`).value);

    if (!Number.isSafeInteger(amount) || amount <= 0) {
        alert("Введите корректное количество.");
        return;
    }

    changePlayerReward(selectedPlayer, type, amount, action);
});

function changePlayerReward(username, type, amount, action) {
    const users = getUsers();
    const players = getPlayers();

    const user = users.find(
        item => item.username.toLowerCase() === username.toLowerCase()
    );

    const playerKey = Object.keys(players).find(
        key => key.toLowerCase() === username.toLowerCase()
    );

    const key = playerKey || user?.username || username;

    if (!players[key]) {
        players[key] = {
            username: key,
            gold: user?.gold ?? 100,
            xp: user?.xp ?? 0,
            xd: user?.xd ?? 0,
            level: user?.level ?? 1
        };
    }

    const current = Number(players[key][type] ?? user?.[type] ?? 0);
    const next = action === "add"
        ? current + amount
        : current - amount;

    if (next < 0) {
        alert("Недостаточно средств для такого вычитания.");
        return;
    }

    players[key][type] = next;

    // Level XP orqali hisoblanadi
    if (type === "xp") {
        players[key].level = Math.max(1, Math.floor(next / 100) + 1);
    }

    savePlayers(players);

    if (user) {
        user[type] = next;

        if (type === "xp") {
            user.level = players[key].level;
        }

        saveUsers(users);
    }

    // Agar o‘yinchi shu brauzerda hozir kirgan bo‘lsa,
    // uning asosiy player ma'lumotini ham yangilash
    const session = JSON.parse(
        localStorage.getItem("math_games_session") || "null"
    );

    if (
        session?.username &&
        session.username.toLowerCase() === username.toLowerCase()
    ) {
        const allData = getPlayers();
        allData[session.username] = {
            ...(allData[session.username] || {}),
            ...players[key]
        };
        savePlayers(allData);
    }

    const updated = findPlayer(username);

    if (updated) renderPlayer(updated);

    updateDashboard();
}

// SHOP MANAGEMENT

$("addItemBtn").addEventListener("click", () => {
    const name = $("itemName").value.trim();
    const icon = $("itemIcon").value.trim() || "🎁";
    const price = Number($("itemPrice").value);

    if (!name || !Number.isSafeInteger(price) || price < 0) {
        showMessage("shopMessage", "Проверьте название и цену.");
        return;
    }

    const items = getShopItems();

    items.push({
        id: Date.now(),
        name,
        icon,
        price
    });

    saveShopItems(items);

    $("itemName").value = "";
    $("itemIcon").value = "";
    $("itemPrice").value = "";

    showMessage("shopMessage", "Товар добавлен!", true);

    renderShop();
    updateDashboard();
});

function renderShop() {
    const items = getShopItems();
    const list = $("shopList");

    list.innerHTML = "";

    if (!items.length) {
        list.textContent = "Пока нет товаров.";
        return;
    }

    items.forEach(item => {
        const row = document.createElement("div");
        row.className = "item-row";

        const info = document.createElement("div");
        info.className = "item-info";

        const name = document.createElement("strong");
        name.textContent = `${item.icon || "🎁"} ${item.name}`;

        const price = document.createElement("small");
        price.textContent = `${item.price} Gold`;

        info.append(name, price);

        const remove = document.createElement("button");
        remove.className = "delete-btn";
        remove.textContent = "Удалить";
        remove.addEventListener("click", () => deleteShopItem(item.id));

        row.append(info, remove);
        list.appendChild(row);
    });
}

function deleteShopItem(id) {
    const items = getShopItems().filter(item => item.id !== id);
    saveShopItems(items);
    renderShop();
    updateDashboard();
}

// PROMO CODES

$("createPromoBtn").addEventListener("click", () => {
    const code = $("promoCode").value.trim().toUpperCase();
    const type = $("promoType").value;
    const amount = Number($("promoAmount").value);

    if (!/^[A-Z0-9_-]{3,20}$/.test(code)) {
        showMessage("promoMessage", "Код: 3–20 символов A-Z, 0-9, _ или -.");
        return;
    }

    if (!Number.isSafeInteger(amount) || amount <= 0) {
        showMessage("promoMessage", "Введите правильное количество.");
        return;
    }

    const promos = getPromos();

    if (promos.some(p => p.code === code)) {
        showMessage("promoMessage", "Такой промокод уже существует.");
        return;
    }

    promos.push({
        id: Date.now(),
        code,
        type,
        amount,
        active: true
    });

    savePromos(promos);

    $("promoCode").value = "";
    $("promoAmount").value = "";

    showMessage("promoMessage", "Промокод создан!", true);

    renderPromos();
    updateDashboard();
});

function renderPromos() {
    const promos = getPromos();
    const list = $("promoList");

    list.innerHTML = "";

    if (!promos.length) {
        list.textContent = "Пока нет промокодов.";
        return;
    }

    promos.forEach(promo => {
        const row = document.createElement("div");
        row.className = "item-row";

        const info = document.createElement("div");
        info.className = "item-info";

        const name = document.createElement("strong");
        name.textContent = `🎟 ${promo.code}`;

        const detail = document.createElement("small");
        detail.textContent = `${promo.amount} ${promo.type.toUpperCase()}`;

        info.append(name, detail);

        const remove = document.createElement("button");
        remove.className = "delete-btn";
        remove.textContent = "Удалить";
        remove.addEventListener("click", () => deletePromo(promo.id));

        row.append(info, remove);
        list.appendChild(row);
    });
}

function deletePromo(id) {
    const promos = getPromos().filter(promo => promo.id !== id);
    savePromos(promos);
    renderPromos();
    updateDashboard();
}

// ADMIN PASSWORD

$("changePasswordBtn").addEventListener("click", () => {
    const admin = getAdmin();

    const oldPassword = $("oldPassword").value;
    const newPassword = $("newPassword").value;
    const confirmPassword = $("confirmPassword").value;

    if (oldPassword !== admin.password) {
        showMessage("passwordMessage", "Неверный старый пароль.");
        return;
    }

    if (newPassword.length < 6) {
        showMessage("passwordMessage", "Новый пароль: минимум 6 символов.");
        return;
    }

    if (newPassword !== confirmPassword) {
        showMessage("passwordMessage", "Пароли не совпадают.");
        return;
    }

    admin.password = newPassword;
    localStorage.setItem(ADMIN_KEY, JSON.stringify(admin));

    $("oldPassword").value = "";
    $("newPassword").value = "";
    $("confirmPassword").value = "";

    showMessage("passwordMessage", "Пароль изменён!", true);
});

// LOGOUT

$("logoutBtn").addEventListener("click", () => {
    sessionStorage.removeItem(ADMIN_SESSION_KEY);
    window.location.href = "login.html";
});

// START
checkAdminSession();
