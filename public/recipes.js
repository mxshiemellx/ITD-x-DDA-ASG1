// recipes.js — the two recipes the game can bake. The ids match the game and the database
// (recipes/{id}, leaderboard/{id}). The steps here are the same as the game's built-in copies
// (Resources/Data/*.json), so the Learn page still works if Firebase is slow or offline.

export const RECIPES = {
  golden_ball: {
    name: "Golden pineapple balls",
    short: "pineapple balls",
    steps: [
      { title: "Prepare the pineapple", instruction: "Drag the pineapple slice into the bowl.", ingredients: ["pineapple_slice"], action: "add" },
      { title: "Cook the jam", instruction: "Add sugar and spices, then hold to stir.", ingredients: ["sugar", "spices"], action: "stir" },
      { title: "Rub in the butter", instruction: "Add flour and butter to make a crumbly mix.", ingredients: ["flour", "butter"], action: "add" },
      { title: "Make the dough", instruction: "Add the first egg to bind the crumbs into a dough.", ingredients: ["egg"], action: "add" },
      { title: "Egg wash", instruction: "Add the second egg to glaze the pineapple balls.", ingredients: ["egg"], action: "add" },
      { title: "Bake", instruction: "Put the tray in the oven and take it out when golden.", ingredients: [], action: "bake" },
    ],
  },
  open_tart: {
    name: "Open-faced pineapple tarts",
    short: "pineapple tarts",
    steps: [
      { title: "Cook the jam", instruction: "Add the pineapple, sugar and spices, then hold to stir until thick.", ingredients: ["pineapple_slice", "sugar", "spices"], action: "stir" },
      { title: "Rub in the butter", instruction: "Add flour and butter, and rub them into fine crumbs.", ingredients: ["flour", "butter"], action: "add" },
      { title: "Make the pastry", instruction: "Add the first egg to press the crumbs into a soft pastry.", ingredients: ["egg"], action: "add" },
      { title: "Cut the tart cases", instruction: "Dust the table with flour, roll out the pastry and cut the cases.", ingredients: ["flour"], action: "add" },
      { title: "Fill and glaze", instruction: "Spoon jam onto each case, then brush the rims with the second egg.", ingredients: ["egg"], action: "add" },
      { title: "Bake", instruction: "Put the tray in the oven and take it out when the rims are golden.", ingredients: [], action: "bake" },
    ],
  },
};

// "pineapple tarts" for a kitchen's recipeId; older kitchens have none, and they were all balls.
export function shortNameOf(recipeId) {
  return (RECIPES[recipeId] || RECIPES.golden_ball).short;
}

// The "Pineapple balls / Pineapple tarts" tabs (index.html and learn.html). Calls onPick(id)
// with the chosen recipe, once now for the starting tab and again on every switch.
export function setUpRecipeTabs(tabs, startId, onPick) {
  const buttons = tabs.querySelectorAll("[data-recipe]");

  function pick(recipeId) {
    buttons.forEach((button) => {
      button.setAttribute("aria-selected", String(button.dataset.recipe === recipeId));
    });
    onPick(recipeId);
  }

  buttons.forEach((button) => {
    button.addEventListener("click", () => pick(button.dataset.recipe));
  });
  pick(RECIPES[startId] ? startId : "golden_ball");
}
