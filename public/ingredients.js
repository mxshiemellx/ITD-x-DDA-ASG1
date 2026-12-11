// ingredients.js — the six pantry ingredients. Ids match the spec (§1) exactly, because the
// database rules reject any other id and the marker image file names must match too.
// The facts here are the fallback; the live ones come from ingredients/{id}/fact in the database.
export const INGREDIENTS = [
  {
    id: "pineapple_slice",
    name: "Pineapple Slice",
    step: "Step 1",
    role: "Drag it into the bowl",
    tint: "#f6c94d",
    fact: "KELE cooks its pineapple jam slowly so it stays golden, not brown.",
  },
  {
    id: "spices",
    name: "Spices",
    step: "Step 2",
    role: "Add with the sugar, then stir",
    tint: "#e2b27a",
    fact: "A little cinnamon and clove give pineapple jam its warm smell.",
  },
  {
    id: "sugar",
    name: "Sugar",
    step: "Step 2",
    role: "Add with the spices, then stir",
    tint: "#f3e6c9",
    fact: "Sugar thickens the jam as the pineapple juice cooks away.",
  },
  {
    id: "flour",
    name: "Flour",
    step: "Step 3",
    role: "Add with the butter",
    tint: "#ebe3cf",
    fact: "Low-protein flour keeps the pastry short and crumbly.",
  },
  {
    id: "butter",
    name: "Butter",
    step: "Step 3",
    role: "Add with the flour",
    tint: "#f8dd8a",
    fact: "Cold butter rubbed into flour makes the melt-in-the-mouth crust.",
  },
  {
    id: "egg",
    name: "Egg",
    step: "Steps 4 and 5",
    role: "The dough, then the egg wash",
    tint: "#f1d9b5",
    fact: "An egg-yolk wash is what makes the tops shine gold.",
  },
];

export const nameOf = (id) =>
  (INGREDIENTS.find((i) => i.id === id) || {}).name || id;
