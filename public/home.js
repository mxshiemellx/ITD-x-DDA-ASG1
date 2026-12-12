// home.js — index.html: the live announcement strip and the live leaderboard.
// Both are public reads (spec §4.1), so they work for guests. Loaded last and
// guarded, so the rest of the page works even if Firebase can't load.
// The leaderboard has a tab per recipe: each recipe has its own board in the database.

import { RECIPES, setUpRecipeTabs } from "./recipes.js";

const announce = document.getElementById("announce");
const board = document.getElementById("board");
const mmss = (sec) =>
  `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, "0")}`;
let previous = null; // uid -> score from the last update, to flash rows that changed
let recipe = "golden_ball"; // the tab that's open
let stopWatching = null; // switches off the old board's listener when you change tabs

function renderBoard(rows) {
  if (rows.length === 0) {
    board.innerHTML = `<p class="empty">No ${RECIPES[recipe].short} baked yet. Be the first!</p>`;
    previous = {};
    return;
  }
  const table = document.createElement("table");
  table.className = "board";
  table.innerHTML =
    "<thead><tr><th>#</th><th>Baker</th><th>Stars</th><th>Time</th><th>Score</th></tr></thead><tbody></tbody>";
  rows.forEach((entry, i) => {
    const row = table.querySelector("tbody").insertRow();
    if (previous && previous[entry.uid] !== entry.score)
      row.className = "flash";
    [
      i + 1,
      entry.username,
      "★".repeat(entry.bestStars || 0),
      mmss(entry.bestTimeSec || 0),
      entry.score,
    ].forEach((value) => {
      row.insertCell().textContent = value;
    });
  });
  board.innerHTML = "";
  board.appendChild(table);
  previous = Object.fromEntries(rows.map((entry) => [entry.uid, entry.score]));
}

import("./database.js")
  .then(({ watchAnnouncement, watchLeaderboard }) => {
    watchAnnouncement(
      (text) => {
        announce.textContent = text;
        announce.hidden = !text;
      },
      () => (announce.hidden = true),
    );
    setUpRecipeTabs(document.getElementById("board-tabs"), recipe, (recipeId) => {
      if (stopWatching) stopWatching();
      recipe = recipeId;
      previous = null; // a new board: nothing to flash yet
      board.innerHTML = `<p class="empty">Loading...</p>`;
      stopWatching = watchLeaderboard(recipeId, renderBoard, () => {
        board.innerHTML = `<p class="empty">Leaderboard is offline right now.</p>`;
      });
    });
  })
  .catch(() => {
    board.innerHTML = `<p class="empty">Leaderboard is offline right now.</p>`;
  });
