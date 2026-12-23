/* cloud-boot.js — kirgan foydalanuvchini tekshiradi, ma'lumotini yuklaydi, so'ng app.js ni ishga tushiradi */
(function () {
  const PREFIX = "math_games_player_data:";
  const box = document.createElement("div");
  box.style.cssText = "position:fixed;inset:0;display:grid;place-items:center;background:#0b0919;color:#d6c5ff;font:16px Arial;z-index:99999;text-align:center;padding:20px";
  box.textContent = "⏳ Math Games…";
  document.body.append(box);

  let started = false;
  cloud.auth.onAuthStateChanged(async user => {
    if (!user) { location.replace("login.html"); return; }
    if (started) return;
    started = true;

    let profile;
    try {
      profile = await cloud.loadProfile(user.uid);
      if (!profile) profile = await cloud.createMissingProfile(user);
    } catch (e) {
      started = false;
      box.innerHTML = "⚠️ " + cloud.errorText(e, localStorage.getItem("math_games_language") === "ru" ? "ru" : "uz") +
        '<br><br><button id="bootRetry" style="padding:10px 18px;border-radius:10px;border:0;background:#8b5cf6;color:#fff;font-size:16px">↻</button>';
      document.getElementById("bootRetry").onclick = () => location.reload();
      return;
    }

    // Brauzer keshi: serverdagi ma'lumot asosiy, boshqa akkauntlarning izlari tozalanadi
    Object.keys(localStorage).filter(k => k.startsWith(PREFIX)).forEach(k => localStorage.removeItem(k));
    const { plan, planUntil, loginName, ...game } = profile;
    localStorage.setItem(PREFIX + profile.username.toLowerCase(),
      JSON.stringify({ ...game, username: profile.username, login: profile.username }));
    localStorage.setItem("math_games_session", JSON.stringify({ username: profile.username }));
    localStorage.setItem("math_games_users", JSON.stringify([{
      username: profile.username, gold: profile.gold, xp: profile.xp, level: profile.level, created: profile.created
    }]));
    window.CLOUD_PROFILE = profile;

    const s = document.createElement("script");
    s.src = "app.js";
    s.onload = () => {
      box.remove();
      const ui = document.createElement("script");
      ui.src = "ui.js";
      document.body.append(ui);
    };
    document.body.append(s);
  });
})();