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
  startAt,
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
// Live top scores for one recipe ("golden_ball" or "open_tart"). Returns a function that
// stops listening, so the home page can switch recipes without two listeners running.
export function watchLeaderboard(recipeId, callback, onError, count = 10) {
  const q = query(
    ref(db, `leaderboard/${recipeId}`),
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

// ---------- vouchers (Unity awards them, spec: vouchers/{uid}/{voucherId}) ----------
// the player's KELE vouchers, newest first
export function getVouchers(userId) {
  return get(ref(db, `vouchers/${userId}`))
    .then((snapshot) =>
      toArray(snapshot).sort((a, b) => (b.earnedAt || 0) - (a.earnedAt || 0)),
    )
    .catch((error) => logError("getVouchers", error));
}

// ---------- admin dashboard (admin.html). The rules only let admins do these. ----------
// true if admins/{uid} exists. every user may read their own admins entry
export function isAdmin(userId) {
  return get(ref(db, `admins/${userId}`))
    .then((snapshot) => snapshot.val() === true)
    .catch(() => false);
}

// live watchers. each returns an unsubscribe function
function watchValue(path, callback, onError) {
  return onValue(
    ref(db, path),
    (snapshot) => callback(snapshot.val() || {}),
    onError,
  );
}

export const watchKitchens = (callback, onError) =>
  watchValue("kitchens", callback, onError);
export const watchPlayers = (callback, onError) =>
  watchValue("players", callback, onError);
export const watchAdmins = (callback, onError) =>
  watchValue("admins", callback, onError);
export const watchAllVouchers = (callback, onError) =>
  watchValue("vouchers", callback, onError);
export const watchConfig = (callback, onError) =>
  watchValue("config", callback, onError);
export const watchIngredients = (callback, onError) =>
  watchValue("ingredients", callback, onError);

// the latest bakes, newest first
export function watchBakes(callback, onError, count = 50) {
  const q = query(ref(db, "bakes"), orderByChild("completedAt"), limitToLast(count));
  return onValue(q, (snapshot) => callback(toArray(snapshot).reverse()), onError);
}

// every bake since a time (ms), for "bakes today"
export function watchBakesSince(since, callback, onError) {
  const q = query(ref(db, "bakes"), orderByChild("completedAt"), startAt(since));
  return onValue(q, (snapshot) => callback(toArray(snapshot)), onError);
}

export function saveAnnouncement(text, on) {
  return update(ref(db, "config"), {
    announcement: text,
    announcementOn: on,
  }).catch((error) => logError("saveAnnouncement", error));
}

export function saveIngredientFact(id, fact) {
  return set(ref(db, `ingredients/${id}/fact`), fact).catch((error) =>
    logError("saveIngredientFact", error),
  );
}

export function closeKitchen(code) {
  return remove(ref(db, `kitchens/${code}`)).catch((error) =>
    logError("closeKitchen", error),
  );
}

// make someone an admin (true) or take it away (false removes the entry)
export function setAdmin(userId, makeAdmin) {
  const adminRef = ref(db, `admins/${userId}`);
  return (makeAdmin ? set(adminRef, true) : remove(adminRef)).catch((error) =>
    logError("setAdmin", error),
  );
}

// counter staff: mark a voucher used, or undo a mistake
export function setVoucherRedeemed(userId, voucherId, redeemed) {
  const stampRef = ref(db, `vouchers/${userId}/${voucherId}/redeemedAt`);
  return (redeemed ? set(stampRef, Date.now()) : remove(stampRef)).catch(
    (error) => logError("setVoucherRedeemed", error),
  );
}
