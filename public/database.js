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

// players
export function createPlayer(userId, username) {
  return set(ref(db, `players/${userId}`), {
    username: username,
    createAt: Date.now(),
    totalBakes: 0,
    bestStars: 0,
  }).catch((error) => logError("createPlayer", error));
}

// returns player's data or null if no record
export function readPlayer(userId) {
  return get(ref(db, `players/${userId}`))
    .then((snapshot) => (snapshot.exists() ? snapshot.val() : null))
    .catch((error) => logError("readPlayer", error));
}

// returns the kitchen or null if no record
export function getKitchen(code) {
  return get(ref(db, `kitchen/${code}`))
    .then((snapshot) => (snapshot.exists() ? snapshot.val() : null))
    .catch((error) => logError("getKitchen", error));
}

//live updates and returns an unsubscribe function
export function watchKitchen(code, callback) {
  return onValue(
    ref(db, `kitchen/${code}`),
    (snapshot) => callback(snapshot.exists() ? snapshot.val() : null),
    (error) => console.log(`watchKitchen error: ${error}`),
  );
}

export function joinKitchen(code, name, ingredient) {
  const helperRef = push(ref(db, `kitchen/${code}/helpers`));
  return set(helperRef, {
    name: name,
    ingredient: ingredient,
    joinedAt: Date.now(),
  })
    .then(() => helperRef.key)
    .catch((error) => logError("joinKitchen", error));
}

export function switchIngredient(code, helperKey, ingredients) {
  return update(ref(db, `kitchen/${code}/helpers/${helperKey}`), {
    ingredient: ingredient,
  }).catch((error) => logError("switchIngredient", error));
}

export function leaveKitchen(code, helperKey) {
  return remove(ref(db, `kitchen?${code}/helpers/${helperKey}`)).catch(
    (error) => logError("leaveKitchen", error),
  );
}
