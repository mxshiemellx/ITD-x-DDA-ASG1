import { INGREDIENTS } from "./ingredients.js";
import { shortNameOf } from "./recipes.js";

const CODE_LENGTH = 4;
const CODE_CHARS = "ABCDEFGHJKMNPQRSTUVWXYZ23456789"; // same letters as Unity (no I, L, O, 0, 1)
const CODE_RE = /^[ABCDEFGHJKMNPQRSTUVWXYZ2-9]{4}$/;
const SAVED_KEY = "bakelab-kitchen";
const FACT_MS = 4000;
// the photo file names that don't match the ingredient id
const INGREDIENT_IMAGE_NAMES = { egg: "eggs" };

let dialog = null;
let boxes = [];
let state = null;

const $ = (selector) => dialog.querySelector(selector);
const has = (map, id) => Boolean(map && map[id]);
const mmss = (sec) =>
  `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, "0")}`;
const cleanCode = (text) =>
  [...text.toUpperCase()].filter((c) => CODE_CHARS.includes(c)).join("");

function resetState() {
  state = {
    view: "code",
    code: "",
    solo: false,
    kitchen: null,
    helperKey: null,
    ingredient: null,
    name: "Helper",
    db: null,
    unsubscribe: null,
    stopConnection: null,
    facts: {},
    showFact: false,
    factTimer: null,
    connectTimer: null,
    wakeLock: null,
  };
}

function build() {
  dialog = document.createElement("dialog");
  dialog.setAttribute("aria-label", "Bake session");
  dialog.innerHTML = `
        <button type="button" class="dialog-close" aria-label="Close">x</button>
        <p class="banner" id="offline" role="status" hidden>Reconnecting…</p>

    <section data-view="code">
      <p class="eyebrow">Bake session</p>
      <h2>Enter your 4-character code</h2>
      <p class="sub">Ask the chef for the code shown on their phone.</p>
      <form id="code-form" novalidate>
        <div class="code-boxes" role="group" aria-label="Session code"></div>
          <label class="name-field">Your name
            <input id="helper-name" maxlength="16" placeholder="Shown to the chef" autocomplete="nickname">
          </label>
        <p id="code-message" class="message" role="status" aria-live="polite"></p>
        <button type="submit" class="btn" id="code-join">Join session</button>
      </form>
      <button type="button" class="btn-link" id="solo">Browse the ingredients without a code</button>
    </section>

    <section data-view="pantry" hidden>
      <div class="pantry-head">
        <div>
          <p class="eyebrow">The pantry</p>
          <h2 id="pantry-title"></h2>
          <p class="sub" id="pantry-sub"></p>
        </div>
        <div class="arrows">
          <button type="button" id="prev" aria-label="Previous ingredient">←</button>
          <button type="button" id="next" aria-label="Next ingredient">→</button>
        </div>
      </div>
      <div class="track" id="track" tabindex="0" aria-label="Ingredient cards"></div>
      <p id="pantry-message" class="message" role="status" aria-live="polite"></p>
    </section>

    <section data-view="marker" hidden>
      <div class="marker-view">
        <div class="progress" aria-hidden="true"><div id="marker-progress"></div></div>
        <p class="marker-step" id="marker-step"></p>
        <img class="marker-img" id="marker-img" alt="">
        <div class="arrows marker-title">
          <button type="button" id="m-prev" aria-label="Previous ingredient">←</button>
          <h2 id="marker-name"></h2>
          <button type="button" id="m-next" aria-label="Next ingredient">→</button>
        </div>
        <p class="status" id="marker-status" role="status" aria-live="polite"></p>
        <p class="marker-seen" id="marker-seen" hidden>📷 The chef's camera can see it</p>
        <button type="button" class="toast" id="toast" hidden></button>
        <p class="marker-fact" id="marker-fact" hidden></p>
        <div class="marker-actions">
          <button type="button" class="btn btn-ghost" id="switch">Switch ingredient</button>
          <button type="button" class="btn btn-ghost" id="leave">Leave session</button>
        </div>
        <p class="tip" id="tip">Turn your screen brightness up so the chef's camera can see this clearly.</p>
      </div>
    </section>
    
    <section data-view="end" hidden>
      <p class="eyebrow" id="end-eyebrow"></p>
      <h2 id="end-title"></h2>
      <p class="sub" id="end-text"></p>
      <p class="end-result" id="end-result" hidden></p>
      <div class="marker-actions">
        <a class="btn" id="end-board" href="index.html#leaderboard">See the leaderboard</a>
        <button type="button" class="btn btn-ghost" id="end-leave">Leave</button>
        <button type="button" class="btn" id="end-again">Join another</button>
      </div>
    </section>`;
  document.body.appendChild(dialog);

  buildCodeBoxes();
  buildCards();

  $(".dialog-close").addEventListener("click", () => dialog.close());
  $("#code-form").addEventListener("submit", submitCode);
  $("#solo").addEventListener("click", startSolo);
  $("#prev").addEventListener("click", () => scrollTrack(-1));
  $("#next").addEventListener("click", () => scrollTrack(1));
  $("#track").addEventListener("keydown", (e) => {
    if (e.key === "ArrowRight") scrollTrack(1);
    if (e.key === "ArrowLeft") scrollTrack(-1);
  });
  $("#switch").addEventListener("click", () => showView("pantry"));
  $("#leave").addEventListener("click", () => dialog.close());
  $("#m-prev").addEventListener("click", () => cycle(-1));
  $("#m-next").addEventListener("click", () => cycle(1));
  $("#toast").addEventListener(
    "click",
    () => state.toastTarget && pick(state.toastTarget),
  );
  $("#end-leave").addEventListener("click", () => dialog.close());
  $("#end-again").addEventListener("click", resetToCode);
  dialog.addEventListener("close", () => {
    teardown();
    resetState();
  });

  // swipe the marker left / right to change ingredient (it stays still otherwise)
  let startX = null;
  $("#marker-img").addEventListener(
    "touchstart",
    (e) => (startX = e.touches[0].clientX),
    { passive: true },
  );
  $("#marker-img").addEventListener("touchend", (e) => {
    if (startX === null) return;
    const dx = e.changedTouches[0].clientX - startX;
    startX = null;
    if (Math.abs(dx) > 60) cycle(dx < 0 ? 1 : -1);
  });

  // a phone releases the screen lock when the tab is hidden, so ask again when it's back
  document.addEventListener("visibilitychange", () => {
    if (
      document.visibilityState === "visible" &&
      dialog.open &&
      state.view === "marker"
    )
      keepAwake(true);
  });
}

function buildCodeBoxes() {
  const holder = $(".code-boxes");
  for (let i = 0; i < CODE_LENGTH; i++) {
    const input = document.createElement("input");
    input.type = "text";
    input.maxLength = 1;
    input.autocorrect = "off";
    input.autocapitalize = "characters";
    input.spellcheck = false;
    input.setAttribute("aria-label", `Character ${i + 1} of ${CODE_LENGTH}`);
    input.addEventListener("focus", () => input.select());
    input.addEventListener("input", () => {
      input.value = cleanCode(input.value);
      if (input.value && boxes[i + 1]) boxes[i + 1].focus();
    });
    input.addEventListener("keydown", (e) => {
      if (e.key === "Backspace" && !input.value && boxes[i - 1])
        boxes[i - 1].focus();
      if (e.key === "ArrowLeft" && boxes[i - 1]) boxes[i - 1].focus();
      if (e.key === "ArrowRight" && boxes[i + 1]) boxes[i + 1].focus();
    });
    input.addEventListener("paste", (e) => {
      e.preventDefault();
      const text = cleanCode(e.clipboardData.getData("text")).slice(
        0,
        CODE_LENGTH,
      );
      [...text].forEach((character, n) => (boxes[n].value = character));
      boxes[Math.min(text.length, CODE_LENGTH - 1)].focus();
    });
    boxes.push(input);
    holder.appendChild(input);
  }
}

function buildCards() {
  INGREDIENTS.forEach((item) => {
    const card = document.createElement("article");
    card.className = "ing-card";
    card.dataset.id = item.id;
    const imageName = INGREDIENT_IMAGE_NAMES[item.id] || item.id;
    card.innerHTML = `
            <div class="ing-art" style="--tinted:${item.tint}">
                <span class="ing-initial">${item.name[0]}</span>
                <img alt="" src="images/ingredients/${imageName}.png">
                <span class="pill" hidden></span>
                <span class="seen-dot" hidden title="The chef can see it">📷</span>
                <span class="chip-used" hidden></span>
            </div>
            <div class="ing-body">
                <p class="eyebrow">${item.step}</p>
                <h3>${item.name}</h3>
                <p>${item.role}</p>
                <p class="ing-fact">${item.fact}</p>
                <p class="ing-with" hidden></p>
                <button type="button" class="btn">Choose ${item.name}</button>
            </div>`;
    card
      .querySelector("img")
      .addEventListener("error", (e) => e.target.remove());
    card.querySelector("button").addEventListener("click", () => pick(item.id));
    $("#track").appendChild(card);
  });
}

function showView(name) {
  state.view = name;
  dialog.dataset.view = name;
  dialog
    .querySelectorAll("section")
    .forEach((s) => (s.hidden = s.dataset.view !== name));
  if (name !== "marker") dialog.classList.remove("is-needed");
  if (name === "marker") updateMarker();
}

function scrollTrack(direction) {
  const track = $("#track");
  track.scrollBy({
    left: direction * track.clientWidth * 0.7,
    behavior: "smooth",
  });
}

function stateOf(k, id) {
  return {
    needed: has(k.needed, id),
    added: has(k.added, id),
    used: (k.used && k.used[id]) || 0,
    seen: has(k.inView, id),
  };
}

function stepLine(k) {
  const n = (Number(k.step) || 0) + 1; // the database counts from 0, people count from 1
  let line = `Step ${n} of ${k.totalSteps || 6}${k.stepTitle ? " · " + k.stepTitle : ""}`;
  if (k.waitingFor === "stir") line += " · The chef is stirring…";
  if (k.waitingFor === "bake") line += " · In the oven…";
  return line;
}

function updatePantry() {
  const k = state.kitchen;
  $("#pantry-title").textContent = state.solo
    ? "Just the markers"
    : `Kitchen ${state.code}`;
  $("#pantry-sub").textContent = state.solo
    ? "Choose an ingredient to show its marker."
    : k
      ? `${k.hostName || "The chef"} is baking ${shortNameOf(k.recipeId)} · ${stepLine(k)}`
      : "";

  const helpers = k && k.helpers ? Object.entries(k.helpers) : [];
  dialog.querySelectorAll(".ing-card").forEach((card) => {
    const id = card.dataset.id;
    const s = k
      ? stateOf(k, id)
      : { needed: false, added: false, used: 0, seen: false };
    const pill = card.querySelector(".pill");
    pill.hidden = !(s.needed || s.added);
    pill.textContent = s.needed ? "Needed now" : "Added ✓";
    pill.className = `pill ${s.needed ? "pill-needed" : "pill-done"}`;
    const used = card.querySelector(".chip-used");
    used.hidden = !(s.used > 0 && !s.needed && !s.added);
    used.textContent = `×${s.used}`;
    card.querySelector(".seen-dot").hidden = !s.seen;
    card.classList.toggle("is-needed", s.needed);
    card.classList.toggle("is-mine", id === state.ingredient);

    const names = helpers
      .filter(([key, h]) => h.ingredient === id && key !== state.helperKey)
      .map(([, h]) => h.name);
    const withEl = card.querySelector(".ing-with");
    withEl.hidden = names.length === 0;
    withEl.textContent = names.length ? `With ${names.join(", ")}` : "";
  });
}

function updateMarker() {
  const item = INGREDIENTS.find((i) => i.id === state.ingredient);
  if (!item) return;
  const k = state.kitchen;
  const s = k
    ? stateOf(k, item.id)
    : { needed: false, added: false, used: 0, seen: false };

  let text = "Waiting for the chef...";
  let mode = "idle";
  let fact = "";
  if (state.solo) {
    text = "Point the chef's camera at this marker.";
  } else if (s.needed) {
    text = "★ The chef needs this now! Hold it up to their camera.";
    mode = "needed";
  } else if (state.showFact) {
    text = "Added ✓";
    mode = "done";
    fact = state.facts[item.id] || item.fact;
  }

  $("#marker-name").textContent = item.name;
  $("#marker-status").textContent = text;
  $("#marker-status").dataset.mode = mode;
  $("#marker-seen").hidden = state.solo || !s.seen;
  $("#marker-fact").textContent = fact;
  $("#marker-fact").hidden = !fact;
  dialog.classList.toggle("is-needed", mode === "needed");
  $("#marker-step").textContent = k ? stepLine(k) : "";
  const total = (k && k.totalSteps) || 6;
  $("#marker-progress").style.width = k
    ? `${Math.min(100, ((Number(k.step) || 0) / total) * 100)}%`
    : "0";

  // other ingredients that are needed right now: offer a one-tap switch
  const toast = $("#toast");
  const needed = k
    ? INGREDIENTS.filter((i) => i.id !== item.id && has(k.needed, i.id))
    : [];
  toast.hidden = state.solo || needed.length === 0;
  if (needed.length) {
    const names = needed.map((i) => i.name);
    const list =
      names.length > 1
        ? `${names.slice(0, -1).join(", ")} and ${names[names.length - 1]}`
        : names[0];
    toast.textContent = `${list} ${names.length > 1 ? "are" : "is"} needed. Tap to switch`;
    state.toastTarget = needed[0].id;
  }
}

// the two ways a bake ends: "finished" (results) and "closed" (the chef left)
function showEnd(kind) {
  const k = state.kitchen;
  const finished = kind === "finished";
  $("#end-eyebrow").textContent = finished ? "Well done" : "";
  $("#end-title").textContent = finished
    ? "Bake finished!"
    : "The kitchen has closed. Thanks for helping!";
  $("#end-text").textContent = finished
    ? `${(k && k.hostName) || "The chef"} finished the bake.`
    : "";
  const result = finished && k && k.result;
  $("#end-result").hidden = !result;
  if (result)
    $("#end-result").textContent =
      `${"★".repeat(result.stars)}${"☆".repeat(3 - result.stars)}  ·  ${mmss(result.timeSec)}  ·  ${result.score} points`;
  $("#end-board").hidden = !finished;
  $("#end-leave").hidden = !finished;
  $("#end-again").hidden = finished;
  showView("end");
}

// ---------- the live kitchen ----------
function onKitchen(k) {
  const prev = state.kitchen;
  state.kitchen = k;
  if (!k) {
    // the chef left. If we were already looking at the results, keep them on screen
    if (!(prev && prev.status === "finished")) showEnd("closed");
    return;
  }
  if (k.status === "finished") {
    showEnd("finished");
    return;
  }
  // effects only fire on a change, never on every snapshot (spec §7.3.3)
  const id = state.ingredient;
  if (id && prev) {
    if (has(k.needed, id) && !has(prev.needed, id) && navigator.vibrate)
      navigator.vibrate(200);
    // "used" goes up too, which still works when the add finished the step and Unity
    // has already cleared "added" for the next step
    const usedUp = stateOf(k, id).used > stateOf(prev, id).used;
    if ((has(k.added, id) && !has(prev.added, id)) || usedUp) {
      state.showFact = true;
      clearTimeout(state.factTimer);
      state.factTimer = setTimeout(() => {
        state.showFact = false;
        if (state.view === "marker") updateMarker();
      }, FACT_MS);
    }
  }
  updatePantry();
  if (state.view === "marker") updateMarker();
}

function loadFacts() {
  state.db
    .getIngredients()
    .then((map) => {
      if (!map) return;
      Object.entries(map).forEach(([id, value]) => {
        if (value && value.fact) state.facts[id] = value.fact;
      });
      dialog.querySelectorAll(".ing-card").forEach((card) => {
        if (state.facts[card.dataset.id])
          card.querySelector(".ing-fact").textContent =
            state.facts[card.dataset.id];
      });
    })
    .catch(() => {});
}

// connect to a kitchen we know exists
function attach(db, code, kitchen) {
  state.db = db;
  state.code = code;
  state.kitchen = kitchen;
  state.unsubscribe = db.watchKitchen(code, onKitchen);
  state.stopConnection = db.watchConnection((connected) => {
    clearTimeout(state.connectTimer);
    if (connected) $("#offline").hidden = true;
    else
      state.connectTimer = setTimeout(
        () => ($("#offline").hidden = false),
        3000,
      );
  });
  loadFacts();
}

async function submitCode(event) {
  event.preventDefault();
  const code = boxes.map((b) => b.value).join("");
  if (!CODE_RE.test(code)) {
    setMessage("#code-message", "Codes are 4 letters or numbers, like K7QM.");
    return;
  }
  state.name = $("#helper-name").value.trim().slice(0, 20) || "Helper";
  const button = $("#code-join");
  button.disabled = true;
  button.textContent = "Checking…";
  setMessage("#code-message", "");
  try {
    const db = await import("./database.js");
    const kitchen = await db.getKitchen(code);
    if (!kitchen) {
      setMessage(
        "#code-message",
        `We can't find kitchen ${code}. Check the code on the chef's screen.`,
      );
      return;
    }
    attach(db, code, kitchen);
    if (kitchen.status === "finished") {
      showEnd("finished");
    } else {
      updatePantry();
      showView("pantry");
    }
  } catch (error) {
    console.log(`submitCode error: ${error}`);
    setMessage(
      "#code-message",
      "We can't reach the kitchen right now. Try again, or browse the ingredients without a code.",
    );
  } finally {
    button.disabled = false;
    button.textContent = "Join session";
  }
}

function startSolo() {
  state.solo = true;
  updatePantry();
  showView("pantry");
}

// choose (or switch to) an ingredient. The first choice adds this phone as a helper
async function pick(id) {
  setMessage("#pantry-message", "");
  if (!state.solo) {
    try {
      if (state.helperKey) {
        await state.db.switchIngredient(state.code, state.helperKey, id);
      } else {
        state.helperKey = await state.db.joinKitchen(
          state.code,
          state.name,
          id,
        );
      }
    } catch (error) {
      console.log(`pick error: ${error}`);
      setMessage("#pantry-message", "That didn't save. Try again.");
      return;
    }
  }
  state.ingredient = id;
  state.showFact = false;
  saveSession();
  const img = $("#marker-img");
  img.classList.remove("missing");
  img.onerror = () => img.classList.add("missing");
  img.src = `markers/${id}_ar.png`; // must be the exact image from Unity's marker library
  try {
    // the brightness tip only needs to be seen once per visit
    $("#tip").hidden = sessionStorage.getItem("bakelab-tip") === "1";
    sessionStorage.setItem("bakelab-tip", "1");
  } catch (error) {}
  updatePantry();
  showView("marker");
}

function cycle(direction) {
  const i = INGREDIENTS.findIndex((item) => item.id === state.ingredient);
  pick(
    INGREDIENTS[(i + direction + INGREDIENTS.length) % INGREDIENTS.length].id,
  );
}

// ---------- session, wake lock and clean-up ----------
function saveSession() {
  if (state.solo) return;
  try {
    sessionStorage.setItem(
      SAVED_KEY,
      JSON.stringify({
        code: state.code,
        key: state.helperKey,
        name: state.name,
        ingredient: state.ingredient,
      }),
    );
  } catch (error) {}
}

async function keepAwake(on) {
  try {
    if (on && "wakeLock" in navigator && !state.wakeLock) {
      state.wakeLock = await navigator.wakeLock.request("screen");
      state.wakeLock.addEventListener("release", () => (state.wakeLock = null));
    } else if (!on && state.wakeLock) {
      await state.wakeLock.release();
      state.wakeLock = null;
    }
  } catch (error) {}
}

// stops listening and takes this phone out of the kitchen
function teardown() {
  if (state.unsubscribe) state.unsubscribe();
  if (state.stopConnection) state.stopConnection();
  clearTimeout(state.factTimer);
  clearTimeout(state.connectTimer);
  keepAwake(false);
  if (state.db && state.helperKey && state.kitchen)
    state.db.leaveKitchen(state.code, state.helperKey).catch(() => {});
  try {
    sessionStorage.removeItem(SAVED_KEY);
  } catch (error) {}
  $("#offline").hidden = true;
}

function resetToCode() {
  teardown();
  resetState();
  boxes.forEach((b) => (b.value = ""));
  setMessage("#code-message", "");
  showView("code");
  boxes[0].focus();
}

function setMessage(selector, text) {
  $(selector).textContent = text;
}

// ---------- opening ----------
function ensureDialog() {
  if (!dialog) {
    resetState();
    build();
  }
}

function openPlay(prefill = "") {
  ensureDialog();
  if (dialog.open) return;
  boxes.forEach((b) => (b.value = ""));
  setMessage("#code-message", "");
  setMessage("#pantry-message", "");
  [...cleanCode(prefill).slice(0, CODE_LENGTH)].forEach(
    (c, i) => (boxes[i].value = c),
  );
  try {
    $("#helper-name").value = localStorage.getItem("bakelabName") || "";
  } catch (error) {}
  showView("code");
  dialog.showModal();
  boxes[0].focus();
}

// after a refresh, rejoin with the SAME helper key so it isn't counted twice (spec §7.3.4)
async function restore() {
  let saved = null;
  try {
    saved = JSON.parse(sessionStorage.getItem(SAVED_KEY));
  } catch (error) {}
  if (!saved || !saved.code || !saved.key || !saved.ingredient) return false;
  const nav = performance.getEntriesByType("navigation")[0];
  const sameCode =
    (
      new URLSearchParams(window.location.search).get("code") || ""
    ).toUpperCase() === saved.code;
  if (!(nav && nav.type === "reload") && !sameCode) return false;
  try {
    const db = await import("./database.js");
    const kitchen = await db.getKitchen(saved.code);
    if (!kitchen) throw new Error("closed");
    ensureDialog();
    state.name = saved.name || "Helper";
    attach(db, saved.code, kitchen);
    state.helperKey = await db.joinKitchen(
      saved.code,
      state.name,
      saved.ingredient,
      saved.key,
    );
    dialog.showModal();
    await pick(saved.ingredient);
    return true;
  } catch (error) {
    try {
      sessionStorage.removeItem(SAVED_KEY);
    } catch (e) {}
    if (dialog && dialog.open) dialog.close();
    return false;
  }
}

document.querySelectorAll("[data-play]").forEach((link) =>
  link.addEventListener("click", (e) => {
    e.preventDefault();
    openPlay();
  }),
);

(async () => {
  if (await restore()) return;
  const params = new URLSearchParams(window.location.search);
  if (params.get("solo") === "1") {
    openPlay();
    startSolo();
  } else if (params.get("code")) {
    openPlay(params.get("code"));
  } else if (window.location.hash === "#play") {
    openPlay();
  }
})();
