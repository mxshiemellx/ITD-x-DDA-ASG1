// learn.js — learn.html: the six steps of each recipe, with a tab per recipe. It shows the
// built-in steps (recipes.js) straight away, then the live ones from recipes/{id}, so the
// steps here are always the ones the game uses, and nothing breaks if Firebase is slow.
// learn.html?recipe=open_tart opens on the tarts.

import { nameOf } from "./ingredients.js";
import { RECIPES, setUpRecipeTabs } from "./recipes.js";

// Back: return to the page you came from on this site (keeps your scroll spot), else go home.
document.getElementById("back-link").addEventListener("click", (event) => {
  const cameFromHere = document.referrer.startsWith(window.location.origin);
  if (cameFromHere && window.history.length > 1) {
    event.preventDefault();
    window.history.back();
  }
});

const ACTION_LABELS = {
  add: "Drag into the bowl",
  stir: "Hold to stir",
  bake: "Take it out when golden",
};

function stepItem(step) {
  const item = document.createElement("li");
  const title = document.createElement("h3");
  const text = document.createElement("p");
  const chips = document.createElement("div");
  chips.className = "chips";
  title.textContent = step.title;
  text.textContent = step.instruction;
  (step.ingredients || []).forEach((id) => {
    const chip = document.createElement("span");
    chip.className = "chip";
    chip.textContent = nameOf(id);
    chips.appendChild(chip);
  });
  if (ACTION_LABELS[step.action]) {
    const chip = document.createElement("span");
    chip.className = "chip action";
    chip.textContent = ACTION_LABELS[step.action];
    chips.appendChild(chip);
  }
  item.append(title, text, chips);
  return item;
}

const list = document.getElementById("steps");
const title = document.getElementById("recipe-title");
const live = {}; // recipeId -> steps already loaded from Firebase
let shown = "golden_ball";

function showSteps(recipeId, steps) {
  list.innerHTML = "";
  steps.filter(Boolean).forEach((step) => list.appendChild(stepItem(step)));
  title.textContent = `Six steps to ${RECIPES[recipeId].name.toLowerCase()}`;
}

function pick(recipeId) {
  shown = recipeId;
  showSteps(recipeId, live[recipeId] || RECIPES[recipeId].steps);
  history.replaceState(null, "", `?recipe=${recipeId}`); // so the link can be shared

  if (live[recipeId]) return;
  import("./database.js")
    .then(({ getRecipe }) => getRecipe(recipeId))
    .then((recipe) => {
      if (!recipe || recipe.enabled === false || !recipe.steps) return;
      live[recipeId] = Array.isArray(recipe.steps)
        ? recipe.steps
        : Object.values(recipe.steps);
      if (shown === recipeId) showSteps(recipeId, live[recipeId]); // still on this tab?
    })
    .catch(() => {}); // keep the built-in steps
}

const startRecipe = new URLSearchParams(window.location.search).get("recipe");
setUpRecipeTabs(document.getElementById("recipe-tabs"), startRecipe, pick);
