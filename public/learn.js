// learn.js — learn.html: shows the live recipe from recipes/golden_ball, so the steps
// here are always the same ones the game uses. The page already holds the same steps
// as a fallback, so nothing breaks if Firebase is slow or offline.

import { nameOf } from "./ingredients.js";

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

import("./database.js")
  .then(({ getRecipe }) => getRecipe("golden_ball"))
  .then((recipe) => {
    if (!recipe || recipe.enabled === false || !recipe.steps) return;
    const steps = Array.isArray(recipe.steps)
      ? recipe.steps
      : Object.values(recipe.steps);
    const list = document.getElementById("steps");
    list.innerHTML = "";
    steps.filter(Boolean).forEach((step) => list.appendChild(stepItem(step)));
    if (recipe.name)
      document.getElementById("recipe-title").textContent =
        `Six steps to ${recipe.name}`;
  })
  .catch(() => {}); // keep the built-in steps
