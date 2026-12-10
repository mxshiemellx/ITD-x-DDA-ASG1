import { INGREDIENTS } from "./ingredients.js";

const CODE_LENGTH = 4;
const INGREDIENT_IMAGE_NAMES = {
  pineapple: "pineapple_slice",
  egg: "eggs",
};
const MARKER_IMAGE_NAMES = {
  pineapple: "pineapple_slice",
};
let dialog = null;
let boxes = [];
let state = null;

const $ = (selector) => dialog.querySelector(selector);

function resetState() {
  state = {
    view: "code",
    code: "",
    solo: false,
    kitchen: null,
    helperKey: null,
    ingredient: null,
    db: null,
    unsubscribe: null,
    wasNeeded: false,
  };
}

function build() {
  dialog = document.createElement("dialog");
  dialog.setAttribute("aria-label", "Bake session");
  dialog.innerHTML = `
        <button type="button" class="dialog-close" aria-label="Close">x</button>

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
        <img class="marker-img" id="marker-img" alt="">
        <h2 id="marker-name"></h2>
        <p class="status" id="marker-status" role="status" aria-live="polite"></p>
        <p class="marker-fact" id="marker-fact" hidden></p>
        <div class="marker-actions">
          <button type="button" class="btn btn-ghost" id="switch">Switch ingredient</button>
          <button type="button" class="btn btn-ghost" id="leave">Leave session</button>
        </div>
        <p class="tip">Turn your screen brightness up so the chef's camera can see this clearly.</p>
      </div>
    </section>`;
  document.body.appendChild(dialog);

  buildCodeBoxes();
  buildCards();

  $(".dialog-close").addEventListener("click", () => dialog.close());
  $("#code-form").addEventListener("submit", submitCode);
  $("#solo").addEventListener("click", () => {
    state.solo = true;
    updatePantry();
    showView("pantry");
  });
  $("#prev").addEventListener("click", () => scrollTrack(-1));
  $("#next").addEventListener("click", () => scrollTrack(1));
  $("#track").addEventListener("keydown", (e) => {
    if (e.key === "ArrowRight") scrollTrack(1);
    if (e.key === "ArrowLeft") scrollTrack(-1);
  });
  $("#switch").addEventListener("click", () => showView("pantry"));
  $("#leave").addEventListener("click", () => dialog.close());
  dialog.addEventListener("close", cleanup);
}

function buildCodeBoxes() {
  const holder = $(".code-boxes");
  const clean = (text) => text.toUpperCase().replace(/[^A-Z0-9]/g, "");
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
      input.value = clean(input.value);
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
      const text = clean(e.clipboardData.getData("text")).slice(0, CODE_LENGTH);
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
            <div class="ing-art" style="--tint:${item.tint}">
                <span class="ing-initial">${item.name[0]}</span>
                <img alt="" src="images/ingredients/${imageName}.png">
                <span class="pill" hidden></span>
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
    .querySelectorAll("[data-view]")
    .forEach((s) => (s.hidden = s.dataset.view !== name));
  if (name === "marker") updateMarker();
}

function scrollTrack(direction) {
  const track = $("#track");
  track.scrollBy({
    left: direction * track.clientWidth * 0.7,
    behavior: "smooth",
  });
}

function updatePantry() {
  const k = state.kitchen;
  const finished = !state.solo && !k;
  $("#pantry-title").textContent = state.solo
    ? "Browse the pantry"
    : `Kitchen ${state.code}`;
  $("#pantry-sub").textContent = state.solo
    ? "Choose an ingredient to show its marker."
    : finished
      ? "This bake has finished. Thanks for helping!"
      : `Chef ${k.hostName || "-"} · Step ${k.step || 1} of ${k.totalSteps || 6}`;

  const helpers = k && k.helpers ? Object.entries(k.helpers) : [];
  dialog.querySelectorAll(".ing-card").forEach((card) => {
    const id = card.dataset.id;
    const used = k && k.used && k.used[id];
    const needed = k && k.needed === id;
    const pill = card.querySelector(".pill");
    pill.hidden = !(used || needed);
    pill.textContent = used ? "Added ✓" : "Needed now";
    pill.className = `pill ${used ? "pill-done" : "pill-needed"}`;

    const others = helpers
      .filter(([key, h]) => h.ingredient === id && key !== state.helperKey)
      .map(([, h]) => h.name);
    const withEl = card.querySelector(".ing-with");
    withEl.hidden = others.length === 0;
    withEl.textContent = others.length ? `With ${others.join(", ")}` : "";

    card.classList.toggle("is-mine", id === state.ingredient);
    card.querySelector("button").disabled = finished;
  });
}

function updateMarker() {
  const item = INGREDIENTS.find((i) => i.id === state.ingredient);
  if (!item) return;
  const k = state.kitchen;
  let text = "Waiting for the chef...";
  let mode = "idle";
  if (state.solo) {
    text = "Point the chef's camera at this marker.";
  } else if (!k) {
    text = "Bake finished! Thanks for helping.";
  } else if (k.used && k.used[item.id]) {
    text = "Added ✓";
    mode = "done";
  } else if (k.needed === item.id) {
    text = "The chef needs you!";
    mode = "needed";
  }

  $("#marker-name").textContent = item.name;
  $("#marker-status").textContent = text;
  $("#marker-status").dataset.mode = mode;
  $("#marker-fact").textContent = item.fact;
  $("#marker-fact").hidden = mode !== "done";
  const total = (k && k.totalSteps) || 6;
  $("#marker-progress").style.width = k
    ? `${Math.min(100, ((k.step || 1) / total) * 100)}%`
    : "0";

  if (mode === "needed" && !state.wasNeeded && navigator.vibrate) {
    navigator.vibrate([200, 100, 200]);
  }
  state.wasNeeded = mode === "needed";
}

function setMessage(id, text) {
  $(id).textContent = text;
}

async function submitCode(event) {
  event.preventDefault();
  const code = boxes.map((b) => b.value).join("");
  if (code.length < CODE_LENGTH) {
    setMessage("#code-message", "Enter all 4 characters of the code.");
    return;
  }
  const button = $("code-join");
  button.disabled = true;
  button.textContent = "Checking...";
  setMessage("#code-message", "");
  try {
    const db = await import("./database.js");
    const kitchen = await db.getKitchen(code);
    if (!kitchen) {
      setMessage(
        "#code-message",
        "We can't find that session. Check the code and try again.",
      );
      return;
    }
    state.db = db;
    state.code = code;
    state.kitchen = kitchen;
    state.unsubscribe = db.watchKitchen(code, onKitchen);
    updatePantry();
    showView("pantry");
  } catch (error) {
    console.log(`submitCode error: ${error}`);
    setMessage(
      "#code-message",
      "We can't reach the kitchen right now. Check your connection.",
    );
  } finally {
    button.disabled = false;
    button.textContent = "Join session";
  }
}

function onKitchen(kitchen) {
  state.kitchen = kitchen;
  updatePantry();
  if (state.view === "marker") updateMarker();
}

async function pick(id) {
  setMessage("#pantry-message", "");
  if (!state.solo) {
    const name = $("#helper-name").value.trim() || "Friend";
    try {
      localStorage.setItem("bakelabName", name);
    } catch (error) {}
    try {
      if (state.helperKey) {
        await state.db.switchIngredient(state.code, state.helperKey, id);
      } else {
        state.helperKey = await state.db.joinKitchen(state.code, name, id);
      }
    } catch (error) {
      console.log(`pick error: ${error}`);
      setMessage(
        "#pantry-message",
        "Couldn't join the kitchen. Check your connection and try again.",
      );
      return;
    }
  }
  state.ingredient = id;
  state.wasNeeded = false;
  const img = $("#marker-img");
  img.classList.remove("missing");
  img.removeAttribute("src");
  img.onerror = () => img.classList.add("missing");
  const markerName = MARKER_IMAGE_NAMES[id] || id;
  img.src = `markers/${markerName}_ar.png`;
  updatePantry();
  showView("marker");
}

function cleanup() {
  if (state.unsubscribe) state.unsubscribe();
  if (state.db && state.helperKey) {
    state.db
      .leaveKitchen(state.code, state.helperKey)
      .catch((error) => console.error(`leaveKitchen error: ${error}`));
  }
  resetState();
}

function openPlay() {
  if (!dialog) {
    resetState();
    build();
  }
  if (dialog.open) return;
  boxes.forEach((b) => (b.value = ""));
  setMessage("#code-message", "");
  setMessage("#pantry-message", "");
  try {
    $("#helper-name").value = localStorage.getItem("bakelabName") || "";
  } catch (error) {}
  showView("code");
  dialog.showModal();
  boxes[0].focus();
}

document.querySelectorAll("[data-play]").forEach((link) =>
  link.addEventListener("click", (e) => {
    e.preventDefault();
    openPlay();
  }),
);
if (window.location.hash === "#play") openPlay();
