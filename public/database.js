// Import the functions you need from the SDKs you need
import { initializeApp } from "https://www.gstatic.com/firebasejs/13.4.0/firebase-app.js";
import {
  getDatabase,
  ref,
  push,
  get,
  set,
  update,
  remove,
  onValue,
  onDisconnect,
  serverTimestamp,
  query,
  orderByChild,
  limitToLast,
} from "https://www.gstatic.com/firebasejs/13.4.0/firebase-database.js";
import { firebaseConfig } from "./config.js";

// Initialize Firebase
const app = initializeApp(firebaseConfig);
const db = getDatabase(app);

export { app };

function logError(name, error) {
  console.log(`${name} error: ${error}`);
  throw error;
}

// turns the children of a snapshot into [{ id, ...data }], oldest first
function toArray(snapshot) {
  const items = [];
  snapshot.forEach((child) => {
    items.push({ id: child.key, ...child.val() });
  });
  return items;
}

// players
// Same fields, in the same shape, that Unity's PlayerProfile writes, so one account
// works on both. The web uses serverTimestamp() for times (spec §1).
export function createPlayer(userId, username) {
  return set(ref(db, `players/${userId}`), {
    username: username,
    createdAt: serverTimestamp(),
    totalBakes: 0,
    bestStars: 0,
    bestTimeSec: 0,
    bestScore: 0,
    lastBakeAt: 0,
  }).catch((error) => logError("createPlayer", error));
}

// returns player's data or null if no record
export function readPlayer(userId) {
  return get(ref(db, `players/${userId}`))
    .then((snapshot) => (snapshot.exists() ? snapshot.val() : null))
    .catch((error) => logError("readPlayer", error));
}

// the player's latest bakes, newest first (Unity writes these under players/{uid}/recent)
export function getRecentBakes(userId, count = 10) {
  const q = query(
    ref(db, `players/${userId}/recent`),
    orderByChild("completedAt"),
    limitToLast(count),
  );
  return get(q)
    .then((snapshot) => toArray(snapshot).reverse())
    .catch((error) => logError("getRecentBakes", error));
}

// ---------- leaderboard, config, content (public reads) ----------
// live top bakers, highest score first. returns an unsubscribe function
export function watchLeaderboard(callback, onError, count = 10) {
  const q = query(
    ref(db, "leaderboard/golden_ball"),
    orderByChild("score"),
    limitToLast(count),
  );
  return onValue(
    q,
    (snapshot) => {
      const rows = [];
      snapshot.forEach((child) => {
        rows.push({ uid: child.key, ...child.val() });
      });
      callback(rows.reverse()); // the query sorts lowest first
    },
    onError,
  );
}

// live announcement text, or "" when it is switched off
export function watchAnnouncement(callback, onError) {
  return onValue(
    ref(db, "config"),
    (snapshot) => {
      const config = snapshot.val() || {};
      callback(
        config.announcementOn && config.announcement ? config.announcement : "",
      );
    },
    onError,
  );
}

export function getIngredients() {
  return get(ref(db, "ingredients"))
    .then((snapshot) => (snapshot.exists() ? snapshot.val() : null))
    .catch((error) => logError("getIngredients", error));
}

export function getRecipe(recipeId = "golden_ball") {
  return get(ref(db, `recipes/${recipeId}`))
    .then((snapshot) => (snapshot.exists() ? snapshot.val() : null))
    .catch((error) => logError("getRecipe", error));
}

// returns the kitchen or null if no record
export function getKitchen(code) {
  return get(ref(db, `kitchens/${code}`))
    .then((snapshot) => (snapshot.exists() ? snapshot.val() : null))
    .catch((error) => logError("getKitchen", error));
}

//live updates and returns an unsubscribe function
export function watchKitchen(code, callback) {
  return onValue(
    ref(db, `kitchens/${code}`),
    (snapshot) => callback(snapshot.exists() ? snapshot.val() : null),
    (error) => console.log(`watchKitchen error: ${error}`),
  );
}
// true / false whenever the connection to Firebase changes
export function watchConnection(callback) {
  return onValue(ref(db, ".info/connected"), (snapshot) =>
    callback(snapshot.val() === true),
  );
}

// add this phone as a helper (spec §7.3.4). check getKitchen first.
// pass existingKey after a page refresh so it isn't counted as a second helper.
// onDisconnect removes the helper if the tab closes or the signal drops. returns the key
export function joinKitchen(code, name, ingredient, existingKey) {
  const helperRef = existingKey
    ? ref(db, `kitchens/${code}/helpers/${existingKey}`)
    : push(ref(db, `kitchens/${code}/helpers`));
  return onDisconnect(helperRef)
    .remove()
    .then(() =>
      update(helperRef, {
        name: name,
        ingredient: ingredient,
        joinedAt: serverTimestamp(),
      }),
    )
    .then(() => helperRef.key)
    .catch((error) => logError("joinKitchen", error));
}

export function switchIngredient(code, helperKey, ingredient) {
  return update(ref(db, `kitchens/${code}/helpers/${helperKey}`), {
    ingredient: ingredient,
  }).catch((error) => logError("switchIngredient", error));
}

export function leaveKitchen(code, helperKey) {
  const helperRef = ref(db, `kitchens/${code}/helpers/${helperKey}`);
  return onDisconnect(helperRef)
    .cancel()
    .then(() => remove(helperRef))
    .catch((error) => logError("leaveKitchen", error));
}
