/* ST ADMIN PANEL — o'yin ma'lumotlari bilan to'liq ulangan */

const KEYS = {
  staff: "mg_staff",
  users: "math_games_users",
  products: "math_games_shop_items",
  avatars: "math_games_avatars",
  categories: "math_games_categories",
  purchases: "math_games_purchases",
  promos: "math_games_promocodes",
  limits: "math_games_st_limits",
  custom: "math_games_st_custom_sections",
  adminLimits: "mg_limits",
  activity: "mg_log",
  msgs: "mg_msgs",
  maxHours: "math_games_st_max_hours"
};
const DAY = 864e5;

const $ = id => document.getElementById(id);
const read = (key, fallback = []) => {
  try { const v = JSON.parse(localStorage.getItem(key)); return v ?? fallback; }
  catch { return fallback; }
};
const save = (key, value) => localStorage.setItem(key, JSON.stringify(value));
const staff = () => read(KEYS.staff, {st: null, admins: []});
const users = () => read(KEYS.users, []);

/* ---------- Faqat ST admin kira oladi ---------- */
let ME = null;
try { ME = JSON.parse(sessionStorage.getItem("mg_staff_session")); } catch {}
if (!ME || ME.role !== "st" || !staff().st) {
  location.replace("admin.html?role=st");
  throw new Error("ST admin kirishi kerak");
}

/* ---------- Yordamchilar ---------- */
function escapeHTML(v) {
  return String(v ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#039;"})[c]);
}
function mk(tag, text, cls) {
  const e = document.createElement(tag);
  if (text != null) e.textContent = text;
  if (cls) e.className = cls;
  return e;
}
function btn(text, cls, fn) { const b = mk("button", text, cls); b.onclick = fn; return b; }
function row(cells, actions = []) {
  const r = mk("tr");
  cells.forEach(c => { const d = mk("td"); d.append(c instanceof Node ? c : document.createTextNode(String(c))); r.append(d); });
  if (actions.length) { const d = mk("td"); actions.forEach(a => d.append(a)); r.append(d); }
  return r;
}
function fillTable(id, rows, cols, emptyText) {
  const body = $(id);
  body.replaceChildren();
  if (!rows.length) { body.innerHTML = `<tr><td colspan="${cols}" class="empty">${emptyText}</td></tr>`; return; }
  rows.forEach(r => body.append(r));
}
function notify(message) {
  const t = $("toast");
  t.textContent = message;
  t.classList.add("show");
  clearTimeout(notify.t);
  notify.t = setTimeout(() => t.classList.remove("show"), 2800);
}
function logActivity(text) {
  const l = read(KEYS.activity, []);
  l.push({t: Date.now(), who: ME.login, text});
  save(KEYS.activity, l.slice(-200));
}
// Admin paroli: oxirgi 2 belgi o'zgaradi (raqam +2, harf -2): 202020u -> 202022s
function derive(p) {
  const a = String(p).split("");
  for (let i = Math.max(0, a.length - 2); i < a.length; i++) {
    const c = a[i];
    a[i] = /\d/.test(c) ? String((+c + 2) % 10) : /[a-z]/i.test(c) ? String.fromCharCode(c.charCodeAt(0) - 2) : c;
  }
  return a.join("");
}
let maxHours = Number(localStorage.getItem(KEYS.maxHours));
if (!Number.isFinite(maxHours) || maxHours < 1 || maxHours > 24) {
  maxHours = 24;
  localStorage.setItem(KEYS.maxHours, "24");
}

/* ---------- Sahifalar ---------- */
const TITLES = {
  dashboard: "Dashboard", admins: "Adminlar", users: "Foydalanuvchilar", shop: "Magazin",
  avatars: "Avatarlar", categories: "Kategoriyalar", purchases: "Xaridlar", promos: "Promo kodlar",
  limits: "Limitlar", custom: "Qo‘shimcha bo‘limlar", statistics: "Statistika",
  activity: "Faoliyat tarixi", settings: "Sozlamalar"
};
function showPage(name) {
  document.querySelectorAll(".page").forEach(p => p.classList.remove("active"));
  document.querySelectorAll(".nav-link").forEach(b => b.classList.remove("active"));
  const page = $("page-" + name);
  if (page) page.classList.add("active");
  const nav = document.querySelector(`[data-page="${name}"]`);
  if (nav) nav.classList.add("active");
  $("pageTitle").textContent = TITLES[name] || name;
  renderAll();
}
document.querySelectorAll(".nav-link").forEach(b => b.addEventListener("click", () => showPage(b.dataset.page)));
document.querySelectorAll("[data-go]").forEach(b => b.addEventListener("click", () => showPage(b.dataset.go)));

/* ---------- Modal ---------- */
let modalAction = null;
function openModal(title, fields, action) {
  $("modalTitle").textContent = title;
  $("modalFields").innerHTML = fields;
  modalAction = action;
  $("modal").classList.add("show");
}
function closeModal() {
  $("modal").classList.remove("show");
  $("modalForm").reset();
  modalAction = null;
}
$("closeModal").addEventListener("click", closeModal);
$("cancelModal").addEventListener("click", closeModal);
$("modal").addEventListener("click", e => { if (e.target === $("modal")) closeModal(); });
$("modalForm").addEventListener("submit", e => {
  e.preventDefault();
  const action = modalAction;
  const data = new FormData(e.currentTarget);
  closeModal();
  if (action) action(data);
});
function field(label, name, type = "text", value = "", extra = "") {
  return `<div class="field"><label>${escapeHTML(label)}</label>
    <input name="${escapeHTML(name)}" type="${type}" value="${escapeHTML(value)}" ${extra} required></div>`;
}
function optionalField(label, name, type = "text", value = "") {
  return `<div class="field"><label>${escapeHTML(label)}</label>
    <input name="${escapeHTML(name)}" type="${type}" value="${escapeHTML(value)}"></div>`;
}
function selectField(label, name, options) {
  return `<div class="field"><label>${escapeHTML(label)}</label><select name="${escapeHTML(name)}">
    ${options.map(([v, t]) => `<option value="${escapeHTML(v)}">${escapeHTML(t)}</option>`).join("")}</select></div>`;
}

/* ---------- Dashboard va statistika ---------- */
function renderDashboard() {
  const s = staff();
  const productCount = 3 + read(KEYS.products).length;
  $("dashUsers").textContent = users().length;
  $("dashAdmins").textContent = s.admins.length;
  $("dashProducts").textContent = productCount;
  $("dashPurchases").textContent = read(KEYS.purchases).length;
  $("statUsers").textContent = users().length;
  $("statProducts").textContent = productCount;
  $("statAvatars").textContent = read(KEYS.avatars).length;
  $("statPromos").textContent = read(KEYS.promos).length;

  // Adminlar reytingi (harakatlar soni bo'yicha)
  let box = $("adminRanking");
  if (!box) {
    box = mk("div", null, "panel");
    box.id = "adminRanking";
    $("page-statistics").append(box);
  }
  const cnt = {};
  read(KEYS.activity, []).forEach(x => cnt[x.who] = (cnt[x.who] || 0) + 1);
  const people = [[ME.login, "👑 ST"], ...s.admins.map(a => [a.login, "🔨 Admin"])]
    .map(([l, r]) => [l, r, cnt[l] || 0]).sort((a, b) => b[2] - a[2]);
  box.innerHTML = '<div class="panel-head"><h3>🏅 Adminlar reytingi</h3></div>';
  const wrap = mk("div", null, "table-wrap"), table = mk("table");
  table.innerHTML = "<thead><tr><th>#</th><th>Login</th><th>Rol</th><th>Harakatlar</th></tr></thead>";
  const body = mk("tbody");
  people.forEach((p, i) => body.append(row([i + 1, p[0], p[1], p[2]])));
  table.append(body); wrap.append(table); box.append(wrap);
}

/* ---------- Adminlar ---------- */
function setBan(login, days) {
  const s = staff(), a = s.admins.find(x => x.login === login);
  if (!a) return;
  a.banUntil = days ? Date.now() + days * DAY : 0;
  if (!days) a.strikes = 0;
  save(KEYS.staff, s);
  logActivity((days ? "BAN " + days + " kun: " : "Ban olindi: ") + login);
  renderAll();
}
function renderAdmins() {
  const rows = staff().admins.map(a => {
    const banned = a.banUntil > Date.now();
    const status = mk("span", banned ? "BAN: " + new Date(a.banUntil).toLocaleDateString() : "Faol", "status" + (banned ? " off" : ""));
    return row([a.login, a.login + " / " + a.password, status], [
      btn("1 oy", "action-btn delete", () => setBan(a.login, 30)),
      btn("1 yil", "action-btn delete", () => setBan(a.login, 365)),
      btn("Ochish", "action-btn", () => setBan(a.login, 0)),
      btn("O‘chirish", "action-btn delete", () => {
        if (!confirm("Bu adminni o‘chirmoqchimisiz?")) return;
        const s = staff(); s.admins = s.admins.filter(x => x.login !== a.login); save(KEYS.staff, s);
        logActivity("Admin o‘chirildi: " + a.login); renderAll();
      })
    ]);
  });
  fillTable("adminsTable", rows, 4, "Hozircha admin yo‘q");
}
$("addAdminBtn").addEventListener("click", () => {
  openModal("Admin qilish", selectField("O‘yinchini tanlang", "u", users().map(u => [u.username, u.username])) +
    `<div class="field"><small>Login: o‘yinchi logini. Parol: o‘yinchi parolining oxirgi 2 belgisi o‘zgaradi (raqam +2, harf −2).</small></div>`,
  d => {
    const u = users().find(x => x.username === d.get("u")), s = staff();
    if (!u) return notify("O‘yinchi topilmadi");
    if (s.admins.some(a => a.login === u.username)) return notify("Bu o‘yinchi allaqachon admin");
    const pw = derive(u.password || "");
    s.admins.push({login: u.username, password: pw, strikes: 0, used: {}});
    save(KEYS.staff, s);
    const text = "ST admin: ваш аккаунт получил доступ к админ-панели. Логин: " + u.username + ", пароль: " + pw +
      ". Не нарушайте правила: если вы без разрешения выдадите XP, XD, золото или добавите товары в магазин, ваш аккаунт и доступ админа будут заблокированы на 1 месяц или 1 год.";
    const m = read(KEYS.msgs, []); m.push({to: u.username, from: ME.login, t: Date.now(), text}); save(KEYS.msgs, m);
    logActivity("Admin yaratildi: " + u.username);
    renderAll();
    notify("Admin yaratildi. Login: " + u.username + ", parol: " + pw);
  });
});

/* ---------- Foydalanuvchilar ---------- */
function renderUsers(search = "") {
  const q = String(search).toLowerCase();
  const rows = users().filter(u => (u.username || "").toLowerCase().includes(q)).map(u => row([
    u.username,
    "🔑 " + u.password + " · 🪙 " + (u.gold ?? 0) + " · XP " + (u.xp ?? 0) + " · XD " + Math.floor((u.xp || 0) / 100),
    u.created ? new Date(u.created).toLocaleDateString() : "—"
  ], [btn("Berish / ayirish", "action-btn", () => giveForm(u.username))]));
  fillTable("usersTable", rows, 4, "Foydalanuvchi topilmadi");
}
$("userSearch").addEventListener("input", e => renderUsers(e.target.value));
function giveForm(name) {
  openModal("Berish / ayirish: " + name,
    selectField("Nima", "k", [["gold", "Oltin tanga"], ["xp", "XP"], ["xd", "XD (1 XD = 100 XP)"]]) +
    field("Miqdor (minus = ayirish)", "n", "number", "100"),
  d => {
    const n = Number(d.get("n")), k = d.get("k");
    if (!n) return;
    const us = users(), r = us.find(x => x.username === name);
    if (!r) return;
    const xpN = k === "xd" ? n * 100 : n;
    if (k === "gold") r.gold = Math.max(0, (r.gold || 0) + n); else r.xp = Math.max(0, (r.xp || 0) + xpN);
    save(KEYS.users, us);
    const dk = "math_games_player_data:" + r.username.toLowerCase(), pd = read(dk, null);
    if (pd) { if (k === "gold") pd.gold = r.gold; else pd.xp = r.xp; save(dk, pd); }
    logActivity(r.username + ": " + k + " " + (n > 0 ? "+" : "") + n);
    renderAll(); notify("Bajarildi");
  });
}

/* ---------- Magazin ---------- */
function durationText(sec) {
  if (!sec || sec <= 0) return "Vaqtsiz";
  return `${Math.floor(sec / 3600)} soat ${Math.floor((sec % 3600) / 60)} min ${sec % 60} sec`;
}
function renderProducts() {
  const now = Date.now();
  const rows = read(KEYS.products).map(p => {
    const expired = p.expiresAt && p.expiresAt <= now;
    const time = !p.expiresAt ? "Vaqtsiz" : expired ? "Muddati tugagan" : durationText(Math.ceil((p.expiresAt - now) / 1000));
    return row([(p.icon || "🎁") + " " + p.name, p.price, time, mk("span", expired ? "Tugagan" : "Faol", "status" + (expired ? " off" : ""))], [
      btn("Tahrirlash", "action-btn", () => productForm(p.id)),
      btn("O‘chirish", "action-btn delete", () => {
        if (!confirm("Mahsulot o‘chirilsinmi?")) return;
        save(KEYS.products, read(KEYS.products).filter(x => x.id !== p.id));
        logActivity("Mahsulot o‘chirildi: " + p.name); renderAll();
      })
    ]);
  });
  fillTable("productsTable", rows, 5, "Mahsulotlar yo‘q");
}
function productForm(id) {
  const p = read(KEYS.products).find(x => x.id === id) || {};
  const dur = p.durationSeconds || 0;
  openModal(p.id ? "Mahsulotni tahrirlash" : "Yangi mahsulot",
    field("Mahsulot nomi", "name", "text", p.name || "") +
    field("Narxi (tanga)", "price", "number", p.price ?? 0, 'min="0"') +
    optionalField("Belgi (emoji)", "icon", "text", p.icon || "🎁") +
    optionalField("Nima uchun ishlatiladi (tavsif)", "description", "text", p.description || "") +
    `<div class="field"><label>Mahsulot muddati (maksimal ${maxHours} soat)</label><div class="field-grid">
      <div><input name="hours" type="number" min="0" max="24" placeholder="Soat" value="${Math.floor(dur / 3600)}"></div>
      <div><input name="minutes" type="number" min="0" max="59" placeholder="Minut" value="${Math.floor((dur % 3600) / 60)}"></div>
      <div><input name="seconds" type="number" min="0" max="59" placeholder="Sekund" value="${dur % 60}"></div></div>
      <small>0 qoldirilsa mahsulot vaqtsiz bo‘ladi.</small></div>`,
  d => {
    const h = Number(d.get("hours") || 0), m = Number(d.get("minutes") || 0), s = Number(d.get("seconds") || 0);
    if (![h, m, s].every(Number.isFinite) || h < 0 || m < 0 || s < 0 || m > 59 || s > 59) return notify("Vaqt qiymatlarini tekshiring");
    const durationSeconds = h * 3600 + m * 60 + s;
    if (durationSeconds > maxHours * 3600) return notify(`Maksimal vaqt ${maxHours} soat!`);
    const item = {
      ...p,
      id: p.id || "a" + Date.now(),
      name: d.get("name").trim(),
      price: Number(d.get("price")),
      icon: d.get("icon") || "🎁",
      description: (d.get("description") || "").trim(),
      durationSeconds,
      expiresAt: durationSeconds > 0 ? Date.now() + durationSeconds * 1000 : null
    };
    const list = read(KEYS.products), i = list.findIndex(x => x.id === item.id);
    if (i >= 0) list[i] = item; else list.push(item);
    save(KEYS.products, list);
    logActivity((p.id ? "Mahsulot tahrirlandi: " : "Mahsulot qo‘shildi: ") + item.name);
    renderAll(); notify("Mahsulot saqlandi");
  });
}
$("addProductBtn").addEventListener("click", () => productForm());

/* ---------- Avatarlar va kategoriyalar ---------- */
function renderAvatars() {
  fillTable("avatarsTable", read(KEYS.avatars).map(a => row([a.name, a.price ?? 0], [
    btn("O‘chirish", "action-btn delete", () => {
      if (!confirm("Avatar o‘chirilsinmi?")) return;
      save(KEYS.avatars, read(KEYS.avatars).filter(x => x.id !== a.id)); logActivity("Avatar o‘chirildi: " + a.name); renderAll();
    })])), 3, "Avatarlar yo‘q");
}
$("addAvatarBtn").addEventListener("click", () => openModal("Avatar qo‘shish",
  field("Avatar nomi", "name") + field("Narxi", "price", "number", "0", 'min="0"'), d => {
    const l = read(KEYS.avatars); l.push({id: Date.now(), name: d.get("name").trim(), price: Number(d.get("price"))});
    save(KEYS.avatars, l); logActivity("Avatar qo‘shildi"); renderAll();
  }));
function renderCategories() {
  fillTable("categoriesTable", read(KEYS.categories).map(c => row([typeof c === "string" ? c : c.name], [
    btn("O‘chirish", "action-btn delete", () => {
      if (!confirm("Kategoriya o‘chirilsinmi?")) return;
      save(KEYS.categories, read(KEYS.categories).filter(x => x.id !== c.id)); logActivity("Kategoriya o‘chirildi"); renderAll();
    })])), 2, "Kategoriyalar yo‘q");
}
$("addCategoryBtn").addEventListener("click", () => openModal("Kategoriya qo‘shish", field("Kategoriya nomi", "name"), d => {
  const l = read(KEYS.categories); l.push({id: Date.now(), name: d.get("name").trim()});
  save(KEYS.categories, l); logActivity("Kategoriya qo‘shildi"); renderAll();
}));

/* ---------- Xaridlar ---------- */
function renderPurchases() {
  fillTable("purchasesTable", read(KEYS.purchases).map(p => row([
    p.userName || p.username || p.user || "Noma’lum", p.productName || p.product || "Noma’lum",
    p.date || p.createdAt || "—", mk("span", p.status || "Bajarilgan", "status")])), 4, "Xaridlar yo‘q");
}

/* ---------- Promo kodlar: tanga yoki 3X ko'paytirgich ---------- */
function renderPromos() {
  fillTable("promosTable", read(KEYS.promos).map((p, i) => row([
    p.code, p.boostMult ? p.boostMult + "X tanga / " + (p.boostMinutes || 10) + " daq" : (p.reward || 0) + " tanga"], [
    btn("O‘chirish", "action-btn delete", () => {
      if (!confirm("Promo kod o‘chirilsinmi?")) return;
      const l = read(KEYS.promos); l.splice(i, 1); save(KEYS.promos, l); logActivity("Promo o‘chirildi: " + p.code); renderAll();
    })])), 3, "Promo kodlar yo‘q");
}
$("addPromoBtn").addEventListener("click", () => openModal("Promo kod qo‘shish",
  field("Promo kod", "code") +
  selectField("Turi", "kind", [["gold", "Oltin tanga beradi"], ["boost", "Ko‘paytirgich (masalan 3X tanga)"]]) +
  field("Tanga soni yoki ko‘paytirgich (3)", "value", "number", "100", 'min="1"') +
  optionalField("Necha daqiqa (ko‘paytirgich uchun)", "minutes", "number", "10"),
d => {
  const code = d.get("code").trim().toUpperCase(), v = Number(d.get("value"));
  if (!code || !(v > 0)) return notify("Kod va qiymatni tekshiring");
  const l = read(KEYS.promos);
  l.push(d.get("kind") === "gold" ? {code, reward: v, active: true}
    : {code, boostMult: v, boostMinutes: Number(d.get("minutes")) || 10, active: true});
  save(KEYS.promos, l); logActivity("Promokod yaratildi: " + code); renderAll(); notify("Promo qo‘shildi");
}));

/* ---------- Limitlar ---------- */
const adminLimitPanel = mk("div", null, "panel");
adminLimitPanel.innerHTML = '<div class="panel-head"><h3>Adminlar limiti</h3></div>' +
  [["gold", "Oltin (har bir admin, jami)"], ["xp", "XP (har bir admin, jami)"],
   ["items", "Do‘konga qo‘sha oladigan narsalar soni"], ["promos", "Yarata oladigan promokodlar soni"]]
  .map(([k, t]) => `<div class="limit-row"><div><b>${t}</b></div><div class="limit-control"><input id="al_${k}" type="number" min="0"></div></div>`).join("") +
  '<button class="primary" id="saveAdminLimits">Saqlash</button><p class="hint">Admin limitdan oshsa harakat bekor bo‘ladi, 2-marta oshsa 30 kunga avtomatik ban qilinadi.</p>';
$("page-limits").append(adminLimitPanel);
$("saveAdminLimits").addEventListener("click", () => {
  const o = read(KEYS.adminLimits, {});
  ["gold", "xp", "items", "promos"].forEach(k => o[k] = Math.max(0, Number($("al_" + k).value) || 0));
  save(KEYS.adminLimits, o); logActivity("Adminlar limiti o‘zgartirildi"); notify("Limitlar saqlandi");
});
function renderLimits() {
  $("maxHours").value = maxHours;
  const L = {gold: 1000, xp: 1000, items: 3, promos: 3, ...read(KEYS.adminLimits, {})};
  ["gold", "xp", "items", "promos"].forEach(k => { if (document.activeElement !== $("al_" + k)) $("al_" + k).value = L[k]; });
  const box = $("limitsList"), list = read(KEYS.limits, []);
  box.replaceChildren();
  if (!list.length) { box.innerHTML = '<p class="empty">Hozircha maxsus limit yo‘q.</p>'; return; }
  list.forEach((l, i) => {
    const item = mk("div", null, "limit-item"), name = mk("div"), inp = mk("input");
    name.append(mk("b", l.name));
    inp.type = "number"; inp.min = 0; inp.value = Number(l.value) || 0;
    inp.onchange = () => {
      const v = Number(inp.value);
      if (!Number.isFinite(v) || v < 0) { notify("Limit qiymati noto‘g‘ri"); return renderLimits(); }
      const arr = read(KEYS.limits, []); arr[i].value = v; save(KEYS.limits, arr); logActivity("Maxsus limit o‘zgartirildi: " + l.name);
    };
    item.append(name, inp, btn("O‘chirish", "action-btn delete", () => {
      if (!confirm("Limit o‘chirilsinmi?")) return;
      const arr = read(KEYS.limits, []); arr.splice(i, 1); save(KEYS.limits, arr); renderLimits();
    }));
    box.append(item);
  });
}
$("saveMaxHours").addEventListener("click", () => {
  const v = Number($("maxHours").value);
  if (!Number.isInteger(v) || v < 1 || v > 24) { notify("Limit 1 dan 24 soatgacha bo‘lishi kerak"); $("maxHours").value = maxHours; return; }
  maxHours = v; localStorage.setItem(KEYS.maxHours, String(v));
  logActivity(`Magazin maksimal vaqti ${v} soatga o‘zgartirildi`); notify("Maksimal vaqt saqlandi");
});
$("addLimitBtn").addEventListener("click", () => openModal("Yangi limit",
  field("Limit nomi", "name") + field("Limit qiymati", "value", "number", "0", 'min="0"'), d => {
    const l = read(KEYS.limits, []); l.push({id: Date.now(), name: d.get("name").trim(), value: Number(d.get("value"))});
    save(KEYS.limits, l); logActivity("Yangi limit qo‘shildi"); renderLimits();
  }));

/* ---------- Qo'shimcha bo'limlar ---------- */
function renderCustomSections() {
  const box = $("customSections"), list = read(KEYS.custom, []);
  box.replaceChildren();
  if (!list.length) { box.innerHTML = '<div class="panel empty">Hozircha qo‘shimcha bo‘lim yo‘q. “Bo‘lim yaratish” tugmasini bosing.</div>'; return; }
  list.forEach((s, i) => {
    const card = mk("article", null, "custom-card");
    card.append(mk("h3", s.title), mk("p", s.content),
      btn("Tahrirlash", "action-btn", () => customForm(i)),
      btn("O‘chirish", "action-btn delete", () => {
        if (!confirm("Bu bo‘lim o‘chirilsinmi?")) return;
        const l = read(KEYS.custom, []); l.splice(i, 1); save(KEYS.custom, l); logActivity("Bo‘lim o‘chirildi"); renderAll();
      }));
    box.append(card);
  });
}
function customForm(index = -1) {
  const s = index >= 0 ? read(KEYS.custom, [])[index] : {};
  openModal(index < 0 ? "Yangi bo‘lim" : "Bo‘limni tahrirlash",
    field("Bo‘lim nomi", "title", "text", s.title || "") +
    `<div class="field"><label>Bo‘lim matni yoki ma’lumoti</label><textarea name="content" rows="5" required>${escapeHTML(s.content || "")}</textarea></div>`,
  d => {
    const l = read(KEYS.custom, []);
    const item = {id: s.id || Date.now(), title: d.get("title").trim(), content: d.get("content").trim()};
    if (index < 0) l.push(item); else l[index] = item;
    save(KEYS.custom, l); logActivity(index < 0 ? "Bo‘lim yaratildi" : "Bo‘lim tahrirlandi"); renderAll();
  });
}
$("addCustomBtn").addEventListener("click", () => customForm());

/* ---------- Faoliyat tarixi (jonli) ---------- */
function renderActivity() {
  const box = $("activityList"), items = read(KEYS.activity, []).slice(-100).reverse();
  box.replaceChildren();
  if (!items.length) { box.innerHTML = '<p class="empty">Hozircha faoliyat yo‘q.</p>'; return; }
  items.forEach(x => {
    const r = mk("div", null, "limit-row"), inner = mk("div");
    inner.append(mk("b", x.who + ": " + x.text), mk("small", new Date(x.t).toLocaleString()));
    r.append(inner); box.append(r);
  });
}
$("clearActivity").addEventListener("click", () => {
  if (!confirm("Faoliyat tarixi tozalansinmi?")) return;
  save(KEYS.activity, []); renderActivity();
});

/* ---------- Sozlamalar ---------- */
const accPanel = mk("div", null, "panel");
accPanel.innerHTML = '<div class="panel-head"><h3>Mening akkauntim (ST admin)</h3></div>';
const accLogin = mk("p"), accPass = mk("p"), accBtn = btn("Parolni ko‘rsatish", "secondary", () => {
  const shown = accPass.dataset.shown === "1";
  accPass.dataset.shown = shown ? "0" : "1";
  accPass.textContent = "Parol: " + (shown ? "••••••••" : staff().st.password);
  accBtn.textContent = shown ? "Parolni ko‘rsatish" : "Parolni yashirish";
});
accLogin.textContent = "Login: " + ME.login; accPass.textContent = "Parol: ••••••••";
accLogin.style.margin = accPass.style.margin = "8px 0";
accPanel.append(accLogin, accPass, accBtn);
$("page-settings").append(accPanel);

$("exportData").addEventListener("click", () => {
  const backup = {};
  Object.entries(KEYS).forEach(([name, key]) => backup[name] = read(key, null));
  const url = URL.createObjectURL(new Blob([JSON.stringify(backup, null, 2)], {type: "application/json"}));
  const a = mk("a"); a.href = url; a.download = "st-admin-backup.json"; a.click(); URL.revokeObjectURL(url);
  notify("Zaxira fayli tayyor");
});
$("resetData").addEventListener("click", () => {
  if (!confirm("Maxsus limitlar, qo‘shimcha bo‘limlar, avatarlar, kategoriyalar va tarix tozalansinmi? (Adminlar, o‘yinchilar va do‘kon qolaveradi)")) return;
  [KEYS.limits, KEYS.custom, KEYS.avatars, KEYS.categories, KEYS.activity].forEach(k => save(k, []));
  renderAll(); notify("ST Admin ma’lumotlari tozalandi");
});

/* ---------- Chiqish ---------- */
const out = mk("a", "⏻ CHIQISH", "side-admin");
out.href = "#";
out.onclick = e => { e.preventDefault(); sessionStorage.removeItem("mg_staff_session"); location.href = "login.html"; };
document.querySelector(".sidebar-bottom").append(out);

/* ---------- Hammasini yangilash ---------- */
function renderAll() {
  renderDashboard();
  renderAdmins();
  renderUsers($("userSearch").value);
  renderProducts();
  renderAvatars();
  renderCategories();
  renderPurchases();
  renderPromos();
  renderLimits();
  renderCustomSections();
  renderActivity();
}
renderAll();
showPage("dashboard");
setInterval(() => { renderProducts(); renderActivity(); }, 1000);