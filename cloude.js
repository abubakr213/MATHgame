/* cloud.js — Firebase (Authentication + Firestore) bilan ishlash qatlami */
(function () {
  const DOMAIN = "@mathgames.app";
  const RESERVED = ["admin", "stadmin", "stsadmin", "st", "owner"];

  firebase.initializeApp(window.FIREBASE_CONFIG);
  const auth = firebase.auth();
  const db = firebase.firestore();

  const lower = n => String(n).trim().toLowerCase();
  const hex = s => Array.from(new TextEncoder().encode(s)).map(b => b.toString(16).padStart(2, "0")).join("");
  // Login = ro'yxatdan o'tgan ism. Email'ga mos bo'lmagan belgilar bo'lsa, hex ko'rinishga o'tadi.
  const emailFor = n => {
    const l = lower(n);
    return (/^[a-z0-9._-]+$/.test(l) && !l.startsWith("u-") ? l : "u-" + hex(l)) + DOMAIN;
  };
  const nameDoc = n => db.collection("usernames").doc(hex(lower(n)));

  function validName(name) {
    const n = String(name).trim();
    if (n.length < 3 || n.length > 20) return "app/bad-name";
    if (RESERVED.includes(lower(n))) return "app/reserved-name";
    return null;
  }

  /* ---- Email shifrlanadi: ism bilan kirishda uni faqat parol egasi ochadi ---- */
  const enc = new TextEncoder(), dec = new TextDecoder();
  const b64 = buf => btoa(String.fromCharCode(...new Uint8Array(buf)));
  const unb64 = s => Uint8Array.from(atob(s), ch => ch.charCodeAt(0));
  async function aesKey(password, salt) {
    const base = await crypto.subtle.importKey("raw", enc.encode(password), "PBKDF2", false, ["deriveKey"]);
    return crypto.subtle.deriveKey({ name: "PBKDF2", salt, iterations: 150000, hash: "SHA-256" }, base,
      { name: "AES-GCM", length: 256 }, false, ["encrypt", "decrypt"]);
  }
  async function sealEmail(email, password) {
    const salt = crypto.getRandomValues(new Uint8Array(16)), iv = crypto.getRandomValues(new Uint8Array(12));
    const ct = await crypto.subtle.encrypt({ name: "AES-GCM", iv }, await aesKey(password, salt), enc.encode(email));
    return { s: b64(salt), i: b64(iv), c: b64(ct) };
  }
  async function openEmail(blob, password) {
    const pt = await crypto.subtle.decrypt({ name: "AES-GCM", iv: unb64(blob.i) }, await aesKey(password, unb64(blob.s)), unb64(blob.c));
    return dec.decode(pt);
  }
  const isReal = email => !!email && !String(email).endsWith(DOMAIN);
  async function refreshBlob(user, password) {
    if (!isReal(user.email)) return;
    const prof = await loadProfile(user.uid);
    if (!prof) return;
    try { await nameDoc(prof.username).update({ eb: await sealEmail(user.email, password) }); } catch {}
  }

  async function register(name, password, email) {
    name = String(name).trim();
    const bad = validName(name);
    if (bad) throw { code: bad };
    const real = String(email || "").trim().toLowerCase();
    if (real && !/^\S+@\S+\.\S+$/.test(real)) throw { code: "app/bad-email" };
    if ((await nameDoc(name).get()).exists) throw { code: "app/name-taken" };

    const cred = await auth.createUserWithEmailAndPassword(real || emailFor(name), password);
    const user = cred.user;
    try { await user.updateProfile({ displayName: name }); } catch {}

    await nameDoc(name).set({ uid: user.uid, loginName: lower(name), eb: real ? await sealEmail(real, password) : null });
    await db.collection("users").doc(user.uid).set({
      username: name, loginName: lower(name), hasEmail: !!real,
      gold: 100, xp: 0, level: 1, created: Date.now(),
      plan: "free", planUntil: 0
    });
    return user;
  }

  // identifier: ism yoki email
  async function login(identifier, password) {
    const id = String(identifier).trim();
    if (id.includes("@")) {
      const user = (await auth.signInWithEmailAndPassword(id.toLowerCase(), password)).user;
      await refreshBlob(user, password);   // parol email orqali tiklangan bo'lsa, ism bilan kirish ham qayta ishlaydi
      return user;
    }
    const snap = await nameDoc(id).get();
    if (!snap.exists) throw { code: "auth/invalid-credential" };
    const d = snap.data();
    let authEmail;
    if (d.eb) {
      try { authEmail = await openEmail(d.eb, password); } catch { throw { code: "auth/invalid-credential" }; }
    } else {
      authEmail = emailFor(d.loginName);
    }
    return (await auth.signInWithEmailAndPassword(authEmail, password)).user;
  }

  const sendReset = email => auth.sendPasswordResetEmail(String(email).trim().toLowerCase());

  const logout = () => auth.signOut();

  async function loadProfile(uid) {
    const snap = await db.collection("users").doc(uid).get();
    return snap.exists ? snap.data() : null;
  }

  async function createMissingProfile(user) {
    const name = user.displayName || String(user.email || "player").split("@")[0];
    const profile = {
      username: name, loginName: lower(name), gold: 100, xp: 0, level: 1,
      created: Date.now(), plan: "free", planUntil: 0
    };
    await db.collection("users").doc(user.uid).set(profile);
    return profile;
  }

  async function getRole(uid) {
    try {
      const s = await db.collection("roles").doc(uid).get();
      return s.exists ? (s.data().role || "user") : "user";
    } catch { return "user"; }
  }

  /* ---- O'yin ma'lumotini saqlash (kechiktirilgan) ---- */
  const PROTECTED = ["plan", "planUntil", "created", "loginName", "username", "login", "role"];
  let timer = null, pending = null;

  async function flush() {
    if (!pending || !auth.currentUser) return;
    const data = JSON.parse(JSON.stringify(pending));
    pending = null;
    PROTECTED.forEach(k => delete data[k]);
    try {
      await db.collection("users").doc(auth.currentUser.uid).set(data, { merge: true });
      rank.list = null;
    } catch (e) { console.warn("Saqlashda xato:", e); }
  }
  function pushPlayer(player) {
    pending = player;
    clearTimeout(timer);
    timer = setTimeout(flush, 700);
  }
  window.addEventListener("pagehide", flush);
  document.addEventListener("visibilitychange", () => { if (document.visibilityState === "hidden") flush(); });

  /* ---- Reyting ---- */
  const rank = { t: 0, list: null, busy: null };
  function topUsers(n = 20) {
    if (rank.list && Date.now() - rank.t < 20000) return Promise.resolve(rank.list);
    if (rank.busy) return rank.busy;
    rank.busy = db.collection("users").orderBy("xp", "desc").limit(n).get().then(snap => {
      rank.list = snap.docs.map(d => {
        const u = d.data();
        return { username: u.username, level: u.level || 1, xp: u.xp || 0, gold: u.gold || 0, created: u.created || null };
      });
      rank.t = Date.now();
      return rank.list;
    }).finally(() => { rank.busy = null; });
    return rank.busy;
  }

  /* ---- Profil: parol va ism ---- */
  async function reauth(password) {
    const user = auth.currentUser;
    await user.reauthenticateWithCredential(firebase.auth.EmailAuthProvider.credential(user.email, password));
    return user;
  }
  async function changePassword(oldPw, newPw) {
    const user = await reauth(oldPw);
    await user.updatePassword(newPw);
    await refreshBlob(user, newPw);
  }
  async function rename(newName, password) {
    newName = String(newName).trim();
    const bad = validName(newName);
    if (bad) throw { code: bad };
    const user = await reauth(password);
    const prof = await loadProfile(user.uid);
    const sameKey = lower(newName) === lower(prof.username);
    if (!sameKey && (await nameDoc(newName).get()).exists) throw { code: "app/name-taken" };

    const oldSnap = await nameDoc(prof.username).get();
    const eb = oldSnap.exists ? (oldSnap.data().eb || null) : null;
    const batch = db.batch();
    if (!sameKey) {
      batch.delete(nameDoc(prof.username));
      batch.set(nameDoc(newName), { uid: user.uid, loginName: prof.loginName, eb });
    }
    batch.update(db.collection("users").doc(user.uid), { username: newName });
    await batch.commit();
    rank.list = null;
  }

  /* ---- Xato matnlari ---- */
  const ERR = {
    "app/bad-name": ["Имя должно содержать от 3 до 20 символов.", "Ism 3 tadan 20 tagacha belgidan iborat bo‘lsin."],
    "app/bad-email": ["Введите корректный email.", "To‘g‘ri email kiriting."],
    "auth/invalid-email": ["Введите корректный email.", "To‘g‘ri email kiriting."],
    "app/reserved-name": ["Это имя нельзя использовать.", "Bu ismni ishlatib bo‘lmaydi."],
    "app/name-taken": ["Это имя пользователя уже занято.", "Bu ism band. Boshqa ism tanlang."],
    "auth/email-already-in-use": ["Это имя пользователя уже занято.", "Bu ism band. Boshqa ism tanlang."],
    "auth/invalid-credential": ["Неверное имя пользователя или пароль.", "Foydalanuvchi nomi yoki parol noto‘g‘ri."],
    "auth/invalid-login-credentials": ["Неверное имя пользователя или пароль.", "Foydalanuvchi nomi yoki parol noto‘g‘ri."],
    "auth/user-not-found": ["Неверное имя пользователя или пароль.", "Foydalanuvchi nomi yoki parol noto‘g‘ri."],
    "auth/wrong-password": ["Неверное имя пользователя или пароль.", "Hozirgi parol noto‘g‘ri!"],
    "auth/too-many-requests": ["Слишком много попыток. Попробуйте позже.", "Juda ko‘p urinish. Keyinroq urinib ko‘ring."],
    "auth/network-request-failed": ["Нет соединения. Проверьте интернет.", "Aloqa yo‘q. Internetni tekshiring."],
    "auth/operation-not-allowed": ["В Firebase не включён вход Email/Password.", "Firebase’da Email/Password yoqilmagan."],
    "auth/weak-password": ["Пароль слишком простой (минимум 8 символов).", "Parol juda oddiy (kamida 8 belgi)."],
    "permission-denied": ["Нет доступа к базе. Проверьте правила Firestore.", "Bazaga ruxsat yo‘q. Firestore qoidalarini tekshiring."]
  };
  const CRED = ["auth/invalid-credential", "auth/invalid-login-credentials", "auth/user-not-found", "auth/wrong-password"];
  // ctx = "profile": parol tasdiqlashda xato bo'lsa "hozirgi parol noto'g'ri" deyiladi
  function errorText(e, lang, ctx) {
    if (ctx === "profile" && e && CRED.includes(e.code)) {
      return lang === "uz" ? "Hozirgi parol noto‘g‘ri!" : "Текущий пароль неверный!";
    }
    const pair = ERR[e && e.code] || ["Ошибка. Попробуйте ещё раз.", "Xatolik. Qaytadan urinib ko‘ring."];
    return lang === "uz" ? pair[1] : pair[0];
  }

  window.cloud = { auth, db, register, login, logout, loadProfile, createMissingProfile, getRole,
                   pushPlayer, flush, topUsers, changePassword, rename, sendReset, errorText, emailFor };
})();