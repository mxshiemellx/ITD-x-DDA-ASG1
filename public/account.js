// shows logged in player's details from database
// Unity writes the stats and the recent bakes; the web only reads them.

import { onUser, ensurePlayer } from "./auth.js";
import { getRecentBakes, getVouchers } from "./database.js";

const $ = (id) => document.getElementById(id);
const formatDate = (ms) =>
  ms
    ? new Date(ms).toLocaleDateString("en-SG", {
        day: "numeric",
        month: "short",
        year: "numeric",
      })
    : "—";
const mmss = (sec) =>
  `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, "0")}`;
const stars = (n) => (n ? "★".repeat(n) + "☆".repeat(3 - n) : "—");

function showRecent(bakes) {
  const holder = $("acc-recent");
  holder.innerHTML = "";
  if (bakes.length === 0) {
    holder.innerHTML = `<p class="empty"></p>`;
    holder.firstChild.textContent =
      "No bakes yet. Press Play and start a kitchen in the game.";
    return;
  }
  const table = document.createElement("table");
  table.className = "board";
  table.innerHTML =
    "<thead><tr><th>Date</th><th>Stars</th><th>Time</th><th>Score</th></tr></thead><tbody></tbody>";
  bakes.forEach((bake) => {
    const row = table.querySelector("tbody").insertRow();
    [
      formatDate(bake.completedAt),
      stars(bake.stars),
      mmss(bake.timeSec || 0),
      bake.score,
    ].forEach((value) => {
      row.insertCell().textContent = value;
    });
  });
  holder.appendChild(table);
}

// one ticket-style card per voucher: value, why it was earned, the code and whether it's used
function showVouchers(vouchers) {
  const holder = $("acc-vouchers");
  holder.innerHTML = "";
  if (vouchers.length === 0) {
    holder.innerHTML = `<p class="empty">No vouchers yet. Finish a bake in the game to earn your first one.</p>`;
    return;
  }
  vouchers.forEach((voucher) => {
    const card = document.createElement("article");
    card.className = voucher.redeemedAt ? "voucher is-used" : "voucher";
    card.innerHTML = `
      <div class="voucher-value"></div>
      <div class="voucher-body">
        <h3></h3>
        <p class="voucher-reason"></p>
        <p class="voucher-code"></p>
        <p class="voucher-status"></p>
      </div>`;
    card.querySelector(".voucher-value").textContent = `$${voucher.value}`;
    card.querySelector("h3").textContent = voucher.title;
    card.querySelector(".voucher-reason").textContent = voucher.reason;
    card.querySelector(".voucher-code").textContent = voucher.code;
    card.querySelector(".voucher-status").textContent = voucher.redeemedAt
      ? `Used on ${formatDate(voucher.redeemedAt)}`
      : `Ready to use · earned ${formatDate(voucher.earnedAt)}`;
    holder.appendChild(card);
  });
}

function showAccount(user, player) {
  const p = player || {};
  const username = p.username || user.displayName || user.email.split("@")[0];
  $("acc-avatar").textContent = username[0].toUpperCase();
  $("acc-username").textContent = username;
  $("acc-email").textContent = user.email;
  $("acc-bakes").textContent = p.totalBakes || 0;
  $("acc-stars").textContent = stars(p.bestStars);
  $("acc-time").textContent = p.bestTimeSec ? mmss(p.bestTimeSec) : "—";
  $("acc-score").textContent = p.bestScore || "—";
  $("acc-last").textContent = p.lastBakeAt
    ? formatDate(p.lastBakeAt)
    : "No bakes yet";
  $("acc-joined").textContent = formatDate(
    p.createdAt || Number(user.metadata.createdAt),
  );
  $("account").hidden = false;

  getVouchers(user.uid)
    .then(showVouchers)
    .catch(() => {
      $("acc-vouchers").innerHTML =
        `<p class="empty">Vouchers are offline right now.</p>`;
    });

  getRecentBakes(user.uid, 10)
    .then(showRecent)
    .catch(() => {
      $("acc-recent").innerHTML =
        `<p class="empty">Recent bakes are offline right now.</p>`;
    });
}

onUser((user) => {
  if (!user) {
    window.location.replace("login.html");
    return;
  }
  ensurePlayer(user)
    .catch(() => null) // still show the page if the profile can't be read
    .then((player) => showAccount(user, player));
});
