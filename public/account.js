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
const formatDate = (value) => {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Unknown";
  return date.toLocaleDateString("en-SG", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
};

function fillChips(id, unlocked, labels, emptyText) {
  const list = $(id);
  list.innerHTML = "";
  const keys = Object.keys(unlocked || {}).filter((key) => unlocked[key]);
  if (keys.length === 0) {
    const empty = document.createElement("p");
    empty.className = "empty";
    empty.textContent = emptyText;
    list.appendChild(empty);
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
  const profile = player || {};
  const email = user.email || "";
  const username =
    profile.username || user.displayName || email.split("@")[0] || "Baker";
  const joinedAt =
    profile.createdAt ||
    profile.createAt ||
    (user.metadata && user.metadata.creationTime);

  $("acc-avatar").textContent = username[0].toUpperCase();
  $("acc-username").textContent = username;
  $("acc-email").textContent = email;
  $("acc-bakes").textContent = profile.totalBakes || 0;
  $("acc-stars").textContent = profile.bestStars || 0;
  $("acc-last").textContent = profile.lastBakeAt
    ? formatDate(profile.lastBakeAt)
    : "No bakes yet";
  $("acc-joined").textContent = joinedAt ? formatDate(joinedAt) : "Unknown";
  fillChips(
    "acc-badges",
    profile.badges,
    BADGES,
    "Bake your first tart to earn a badge.",
  );
  fillChips(
    "acc-cards",
    profile.storyCards,
    CARDS,
    "Story cards unlock as you bake.",
  );
  $("account-message").hidden = true;
  $("account").hidden = false;
}

onUser((user) => {
  if (!user) {
    window.location.replace("login.html");
    return;
  }
  readPlayer(user.uid)
    .then((player) => {
      showAccount(user, player);
      if (!player) {
        $("account-message").textContent =
          "Your player profile has not been created yet.";
        $("account-message").hidden = false;
      }
    })
    .catch((error) => {
      console.error("Could not load player profile:", error);
      showAccount(user, null);
      $("account-message").textContent =
        "Your account loaded, but player details could not be retrieved.";
      $("account-message").hidden = false;
    });
});
