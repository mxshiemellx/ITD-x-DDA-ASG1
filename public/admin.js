// admin.js — admin.html, the KELE staff dashboard. Everything on it is live (onValue),
// so a bake finishing in the game, a friend joining a kitchen or another admin's change
// shows up here straight away. The database rules only let admins read or write this data,
// so the page checks admins/{uid} first and shows "Not an admin" otherwise.

import { onUser, logIn, logOut, friendlyError } from "./auth.js";
import {
  isAdmin,
  watchConnection,
  watchKitchens,
  watchBakes,
  watchBakesSince,
  watchPlayers,
  watchAdmins,
  watchAllVouchers,
  watchConfig,
  watchIngredients,
  saveAnnouncement,
  saveIngredientFact,
  closeKitchen,
  setAdmin,
  setVoucherRedeemed,
} from "./database.js";
import { INGREDIENTS, nameOf } from "./ingredients.js";

const $ = (id) => document.getElementById(id);
const STALE_MS = 30 * 60 * 1000; // spec: a kitchen is stale after 30 minutes without changes
const WAITING = { stir: " (stirring)", bake: " (in the oven)" }; // kitchen.waitingFor
const mmss = (sec) =>
  `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, "0")}`;
const stars = (n) => (n ? "★".repeat(n) + "☆".repeat(3 - n) : "—");
const formatDate = (ms) =>
  ms
    ? new Date(ms).toLocaleString("en-SG", {
        day: "numeric",
        month: "short",
        hour: "numeric",
        minute: "2-digit",
      })
    : "—";

// "12 s ago", "5 min ago", "3 h ago", or the date
function ago(ms) {
  if (!ms) return "—";
  const sec = Math.max(0, Math.round((Date.now() - ms) / 1000));
  if (sec < 60) return `${sec} s ago`;
  if (sec < 3600) return `${Math.floor(sec / 60)} min ago`;
  if (sec < 86400) return `${Math.floor(sec / 3600)} h ago`;
  return formatDate(ms);
}

// the latest copy of everything we watch. each watcher saves here, then redraws its part
const data = {
  kitchens: {},
  bakes: [],
  today: [],
  players: {},
  admins: {},
  vouchers: {},
  config: {},
  ingredients: {},
};
let me = null; // the signed-in admin
let stopWatching = []; // unsubscribe functions, so signing out stops every listener
let tick = null; // redraws the "12 s ago" labels
let seenBakes = null; // bake ids already shown, so new ones can flash

// ---------- small DOM helpers (textContent only: player names come from users) ----------
function table(headings, rows) {
  const t = document.createElement("table");
  t.className = "board";
  const head = t.createTHead().insertRow();
  headings.forEach((h) => {
    const th = document.createElement("th");
    th.textContent = h;
    head.appendChild(th);
  });
  const body = t.createTBody();
  rows.forEach((cells) => {
    const row = body.insertRow();
    cells.forEach((value) => {
      const cell = row.insertCell();
      if (value instanceof Node) cell.appendChild(value);
      else cell.textContent = value;
    });
  });
  return t;
}

function button(label, onClick, className = "btn btn-small") {
  const b = document.createElement("button");
  b.type = "button";
  b.className = className;
  b.textContent = label;
  b.addEventListener("click", onClick);
  return b;
}

function badge(text, kind) {
  const span = document.createElement("span");
  span.className = `badge ${kind || ""}`;
  span.textContent = text;
  return span;
}

// a name with a small grey line under it (e.g. the uid)
function twoLines(main, sub) {
  const div = document.createElement("div");
  div.className = "two-lines";
  div.textContent = main;
  const small = document.createElement("small");
  small.textContent = sub;
  div.appendChild(small);
  return div;
}

function showIn(id, node) {
  const holder = $(id);
  holder.innerHTML = "";
  holder.appendChild(node);
}

function emptyIn(id, text) {
  const p = document.createElement("p");
  p.className = "empty";
  p.textContent = text;
  showIn(id, p);
}

// show a short message under a form for a few seconds
function flashMessage(id, text, ok) {
  const el = $(id);
  el.textContent = text;
  el.classList.toggle("success", ok);
  el.hidden = false;
  clearTimeout(el.hideTimer);
  el.hideTimer = setTimeout(() => (el.hidden = true), 4000);
}

const playerName = (uid) =>
  (data.players[uid] && data.players[uid].username) || "Unknown player";

// a write the rules refused (or no internet): tell the admin, log the real error
function failed(error) {
  console.log(`admin write failed: ${error}`);
  alert("That didn't save. Try again.");
}

// ---------- stats ----------
function drawStats() {
  $("st-today").textContent = data.today.length;
  const last = data.bakes.filter((b) => b.stars);
  $("st-stars").textContent = last.length
    ? (last.reduce((sum, b) => sum + b.stars, 0) / last.length).toFixed(1) + " ★"
    : "—";
  $("st-players").textContent = Object.keys(data.players).length;
  $("st-kitchens").textContent = liveKitchens().length;
  const all = allVouchers();
  $("st-vouchers").textContent = all.filter((v) => v.redeemedAt).length;
  $("st-vouchers-note").textContent = `of ${all.length} earned`;
}

// ---------- kitchens ----------
const kitchenList = () =>
  Object.entries(data.kitchens).map(([code, k]) => ({ code, ...k }));
const isStale = (k) => !k.updatedAt || Date.now() - k.updatedAt > STALE_MS;
const liveKitchens = () => kitchenList().filter((k) => !isStale(k));

function drawKitchens() {
  const kitchens = kitchenList().sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));
  $("clear-stale").disabled = !kitchens.some(isStale);
  if (kitchens.length === 0) {
    emptyIn("kitchens", "No kitchens open right now. They appear here when a chef places a worktable in the game.");
    return;
  }
  const rows = kitchens.map((k) => {
    const total = k.totalSteps || 6;
    const step =
      k.status === "finished"
        ? `Finished ${k.result ? stars(k.result.stars) : ""}`
        : `${(k.step || 0) + 1}/${total} · ${k.stepTitle || ""}${WAITING[k.waitingFor] || ""}`;
    const needed = Object.keys(k.needed || {}).map(nameOf).join(", ") || "—";
    const helpers = Object.values(k.helpers || {});
    const helperText = helpers.length
      ? helpers.map((h) => `${h.name || "Helper"} (${nameOf(h.ingredient)})`).join(", ")
      : "None yet";
    const code = document.createElement("strong");
    code.className = "code";
    code.textContent = k.code;
    const updated = isStale(k) ? badge(`Stale · ${ago(k.updatedAt)}`, "warn") : ago(k.updatedAt);
    const close = button("Close", () => {
      if (!confirm(`Close kitchen ${k.code}? Helpers will see "The kitchen has closed".`)) return;
      closeKitchen(k.code).catch(failed);
    }, "btn btn-small btn-ghost");
    return [code, k.hostName || "Chef", step, needed, helperText, updated, close];
  });
  showIn("kitchens", table(["Code", "Chef", "Step", "Needed now", "Helpers", "Updated", ""], rows));
}

$("clear-stale").addEventListener("click", () => {
  const stale = kitchenList().filter(isStale);
  if (stale.length === 0) return;
  if (!confirm(`Remove ${stale.length} stale kitchen${stale.length === 1 ? "" : "s"}?`)) return;
  Promise.all(stale.map((k) => closeKitchen(k.code))).catch(failed);
});

// ---------- bakes + star chart ----------
function drawBakes() {
  const latest = data.bakes.slice(0, 15);
  if (latest.length === 0) {
    emptyIn("bakes", "No bakes yet. Finished, signed-in bakes from the game appear here.");
  } else {
    const t = table(
      ["When", "Player", "Stars", "Time", "Score", "Helpers"],
      latest.map((b) => [ago(b.completedAt), b.username || "Baker", stars(b.stars), mmss(b.timeSec || 0), b.score, b.helpers || "Solo"]),
    );
    // flash rows that arrived since the last draw (not on the first load)
    if (seenBakes) {
      latest.forEach((b, i) => {
        if (!seenBakes.has(b.id)) t.tBodies[0].rows[i].className = "flash";
      });
    }
    seenBakes = new Set(data.bakes.map((b) => b.id));
    showIn("bakes", t);
  }

  const counts = [1, 2, 3].map((n) => data.bakes.filter((b) => b.stars === n).length);
  const most = Math.max(1, ...counts);
  const bars = $("star-bars");
  bars.innerHTML = "";
  [3, 2, 1].forEach((n) => {
    const row = document.createElement("div");
    row.className = "bar-row";
    row.innerHTML = `<span class="bar-label"></span><div class="bar"><div></div></div><span class="bar-count"></span>`;
    row.querySelector(".bar-label").textContent = stars(n);
    row.querySelector(".bar div").style.width = `${(counts[n - 1] / most) * 100}%`;
    row.querySelector(".bar-count").textContent = counts[n - 1];
    bars.appendChild(row);
  });
}

// ---------- vouchers ----------
function allVouchers() {
  const list = [];
  Object.entries(data.vouchers).forEach(([uid, theirs]) => {
    Object.entries(theirs || {}).forEach(([id, v]) => list.push({ uid, id, ...v }));
  });
  return list.sort((a, b) => (b.earnedAt || 0) - (a.earnedAt || 0));
}

function drawVouchers() {
  const search = $("voucher-search").value.trim().toLowerCase();
  const list = allVouchers().filter(
    (v) =>
      !search ||
      (v.code || "").toLowerCase().includes(search) ||
      playerName(v.uid).toLowerCase().includes(search),
  );
  if (list.length === 0) {
    emptyIn("vouchers", search ? "No voucher matches that search." : "No vouchers earned yet.");
    return;
  }
  const rows = list.map((v) => {
    const code = document.createElement("strong");
    code.className = "code";
    code.textContent = v.code;
    const status = v.redeemedAt ? badge(`Used ${formatDate(v.redeemedAt)}`, "muted") : badge("Ready", "ok");
    const action = v.redeemedAt
      ? button("Undo", () => {
          if (!confirm(`Mark ${v.code} as not used again?`)) return;
          setVoucherRedeemed(v.uid, v.id, false).catch(failed);
        }, "btn btn-small btn-ghost")
      : button("Mark used", () => {
          if (!confirm(`Redeem ${v.title} (${v.code}) for ${playerName(v.uid)}?`)) return;
          setVoucherRedeemed(v.uid, v.id, true).catch(failed);
        });
    return [code, twoLines(v.title, v.reason || ""), playerName(v.uid), formatDate(v.earnedAt), status, action];
  });
  showIn("vouchers", table(["Code", "Voucher", "Player", "Earned", "Status", ""], rows));
}
$("voucher-search").addEventListener("input", drawVouchers);

// ---------- players + admins ----------
function drawPlayers() {
  const search = $("player-search").value.trim().toLowerCase();
  const list = Object.entries(data.players)
    .map(([uid, p]) => ({ uid, ...p }))
    .filter((p) => !search || (p.username || "").toLowerCase().includes(search))
    .sort((a, b) => (b.lastBakeAt || 0) - (a.lastBakeAt || 0));
  if (list.length === 0) {
    emptyIn("players", search ? "No player matches that search." : "No players yet.");
    return;
  }
  const rows = list.map((p) => {
    const admin = data.admins[p.uid] === true;
    const isMe = me && p.uid === me.uid;
    const role = admin ? badge(isMe ? "Admin (you)" : "Admin", "ok") : "Player";
    let action;
    if (admin) {
      action = button("Remove admin", () => {
        if (!confirm(`Remove admin access from ${p.username}?`)) return;
        setAdmin(p.uid, false).catch(failed);
      }, "btn btn-small btn-ghost");
      action.disabled = isMe;
      if (isMe) action.title = "You can't remove your own admin access";
    } else {
      action = button("Make admin", () => {
        if (!confirm(`Make ${p.username} an admin? They'll be able to use this dashboard.`)) return;
        setAdmin(p.uid, true).catch(failed);
      });
    }
    return [twoLines(p.username || "Baker", p.uid), p.totalBakes || 0, stars(p.bestStars), p.bestScore || "—", p.lastBakeAt ? ago(p.lastBakeAt) : "No bakes yet", role, action];
  });
  showIn("players", table(["Player", "Bakes", "Best", "Best score", "Last bake", "Role", ""], rows));
}
$("player-search").addEventListener("input", drawPlayers);

// ---------- announcement ----------
let announceLoaded = false; // fill the form once, so a live update never wipes what you're typing

function drawConfig() {
  const c = data.config;
  $("announce-live").textContent = c.announcementOn && c.announcement ? c.announcement : "Nothing (switched off)";
  if (!announceLoaded) {
    $("announce-text").value = c.announcement || "";
    $("announce-on").checked = c.announcementOn === true;
    $("announce-count").textContent = `${$("announce-text").value.length}/80`;
    announceLoaded = true;
  }
}

$("announce-text").addEventListener("input", () => {
  $("announce-count").textContent = `${$("announce-text").value.length}/80`;
});

$("announce-form").addEventListener("submit", (e) => {
  e.preventDefault();
  const text = $("announce-text").value.trim();
  const on = $("announce-on").checked;
  if (on && !text) {
    flashMessage("announce-message", "Write a message first, or untick Show the announcement.", false);
    return;
  }
  saveAnnouncement(text, on)
    .then(() => flashMessage("announce-message", on ? "Published. It's live in the game and on the home page." : "Saved. The announcement is switched off.", true))
    .catch(() => flashMessage("announce-message", "That didn't save. Try again.", false));
});

// ---------- ingredient facts ----------
function drawFacts() {
  const holder = $("facts");
  if (holder.querySelector("textarea")) return; // someone is editing: don't redraw under them
  holder.innerHTML = "";
  INGREDIENTS.forEach((ing) => {
    const fact = (data.ingredients[ing.id] && data.ingredients[ing.id].fact) || ing.fact;
    const row = document.createElement("div");
    row.className = "fact-row";
    row.innerHTML = `<h3></h3><p></p>`;
    row.querySelector("h3").textContent = ing.name;
    row.querySelector("p").textContent = fact;
    row.appendChild(button("Edit", () => editFact(row, ing, fact), "btn btn-small btn-ghost"));
    holder.appendChild(row);
  });
}

function editFact(row, ing, fact) {
  row.innerHTML = `<h3></h3><textarea maxlength="140" rows="2" aria-label="Fact"></textarea><div class="fact-actions"></div>`;
  row.querySelector("h3").textContent = ing.name;
  const box = row.querySelector("textarea");
  box.value = fact;
  box.focus();
  const actions = row.querySelector(".fact-actions");
  actions.appendChild(button("Save", () => {
    const text = box.value.trim();
    if (!text) {
      box.focus();
      return;
    }
    saveIngredientFact(ing.id, text)
      .then(() => {
        box.remove();
        drawFacts();
      })
      .catch(failed);
  }));
  actions.appendChild(button("Cancel", () => {
    box.remove();
    drawFacts();
  }, "btn btn-small btn-ghost"));
}

// ---------- start / stop ----------
function show(view) {
  $("admin-wait").hidden = true;
  $("admin-login").hidden = view !== "login";
  $("admin-denied").hidden = view !== "denied";
  $("admin-app").hidden = view !== "app";
}

function stop() {
  stopWatching.forEach((unsubscribe) => unsubscribe());
  stopWatching = [];
  clearInterval(tick);
  announceLoaded = false;
  seenBakes = null;
}

function startDashboard(user) {
  me = user;
  show("app");
  $("admin-name").textContent = user.email;

  const onError = (part) => (error) => {
    console.log(`admin: ${part} error: ${error}`);
    emptyIn(part, "Couldn't load this. Check that the latest database rules are published.");
  };
  const startOfToday = new Date().setHours(0, 0, 0, 0);

  // each watcher: save the new value, then redraw the parts that use it
  stopWatching = [
    watchConnection((online) => {
      $("admin-live").textContent = online ? "Live" : "Reconnecting...";
      $("admin-live").classList.toggle("off", !online);
    }),
    watchKitchens((value) => {
      data.kitchens = value;
      drawKitchens();
      drawStats();
    }, onError("kitchens")),
    watchBakes((list) => {
      data.bakes = list;
      drawBakes();
      drawStats();
    }, onError("bakes")),
    watchBakesSince(startOfToday, (list) => {
      data.today = list;
      drawStats();
    }, () => {}),
    watchPlayers((value) => {
      data.players = value;
      const mine = value[user.uid];
      if (mine && mine.username) $("admin-name").textContent = mine.username;
      drawPlayers();
      drawVouchers();
      drawStats();
    }, onError("players")),
    watchAdmins((value) => {
      data.admins = value;
      drawPlayers();
    }, onError("players")),
    watchAllVouchers((value) => {
      data.vouchers = value;
      drawVouchers();
      drawStats();
    }, onError("vouchers")),
    watchConfig((value) => {
      data.config = value;
      drawConfig();
    }, () => {}),
    watchIngredients((value) => {
      data.ingredients = value;
      drawFacts();
    }, onError("facts")),
  ];
  // keep "12 s ago" and the stale check up to date
  tick = setInterval(() => {
    drawKitchens();
    drawStats();
  }, 5000);
}

$("admin-form").addEventListener("submit", (e) => {
  e.preventDefault();
  const email = $("admin-email").value.trim();
  const password = $("admin-password").value;
  if (!email || !password) {
    flashMessage("admin-message", "Enter your email and password.", false);
    return;
  }
  logIn(email, password, true).catch((error) => flashMessage("admin-message", friendlyError(error), false));
});

document.querySelectorAll("[data-logout]").forEach((b) =>
  b.addEventListener("click", () => logOut()),
);

onUser((user) => {
  stop();
  if (!user) {
    show("login");
    return;
  }
  isAdmin(user.uid).then((ok) => {
    if (ok) return startDashboard(user);
    $("denied-uid").textContent = user.uid; // so they can check it against admins/ in the console
    show("denied");
  });
});
