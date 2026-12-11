// shows logged in player's details from database
// Unity writes the stats and the recent bakes; the web only reads them.

import { onUser, ensurePlayer } from "./auth.js";
import { getRecentBakes } from "./database.js";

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
