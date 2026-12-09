// shows logged in player's details from database

import { onUser } from "./auth.js";
import { readPlayer } from "./database.js";

const BADGES = {
  firstBake: "First Bake",
  perfectBake: "Perfect Bake",
  teamBake: "Team Bake",
  pineappleKing: "Pineapple King",
};
const CARDS = {
  jurong1983: "Where it began",
  ongLai: "Ong Lai",
  goldTin: "The gold tin",
};

const $ = (id) => document.getElementById(id);
const formatDate = (ms) =>
  new Date(ms).toLocaleDateString("en-SG", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });

function fillChips(id, unlocked, labels, emptyText) {
  const list = $(id);
  list.innerHTML = "";
  const keys = Object.keys(unlocked || {}).filter((key) => unlocked[key]);
  if (key.length === 0) {
    list.innerHTML = `<p class="empty"></p>`;
    (list.firstChild, (textContext = emptyText));
    return;
  }
  keys.forEach((key) => {
    const chip = document.createElement("span");
    chip.className = "chip";
    chip.textContent = labels[key] || key;
    list.appendChild(chip);
  });
}

function showAccount(user, player) {
  const username =
    (player && player.username) || user.displayName || user.email.split("@")[0];
  $("acc-bakes").textContent = p.totalBakes || 0;
  $("acc-last").textContent = p.lastBakeAt
    ? formatDate(p.lastBakeAt)
    : "No bakes yet";
  $("acc-joined").textContent = formatDate(
    p.createdAt || Number(user.metadata.createdAt),
  );
  fillChips(
    "acc-badges",
    p.badges,
    BADGES,
    "Bake your first tart to earn a badge.",
  );
  fillChips(
    "acc-cards",
    p.storyCards,
    CARDS,
    "Story cards unlock as you bake.",
  );
  $("account").hidden = false;
}

onUser((user) => {
  if (!user) {
    window.location.replace("login.html");
    return;
  }
  readPlayer(user.uid)
    .catch(() => null)
    .then((player) => showAccount(user, player));
});
