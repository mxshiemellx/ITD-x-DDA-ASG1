// Import the functions you need from the SDKs you need
import { initializeApp } from "https://www.gstatic.com/firebasejs/13.4.0/firebase-app.js";
import { getAuth } from "https://www.gstatic.com/firebasejs/13.4.0/firebase-auth.js";
import {
  getDatabase,
  ref,
  child,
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
const auth = getAuth(app);
const db = getDatabase(app);

document.getElementById("signup-button").addEventListener("click", signup);

function signup() {
  const email = document.getElementById("signup-email").value;
  const username = document.getElementById("signup-username").value;
  const password = document.getElementById("signup-password").value;
  const confirmpassword = document.getElementById(
    "confirm-signup-password",
  ).value;
  console.log(email, username, password, confirmpassword);
}

// turns a snapshot of {id: data} into an array of [{id: ...data}]
function toArray(snapshot) {
  const items = [];
  snapshot.forEach((child) => {
    items.push({ id: child.key, ...child.val() });
  });
  return items;
}

export function createPlayer(userId, displayName, email) {
  const currentTimestamp = new Date().getTime();
  let playerData = {
    active: true,
    createdOn: currentTimestamp,
    displayName: displayName,
    email: email,
    lastLoggedIn: currentTimestamp,
    updatedOn: currentTimestamp,
    userName: email.split("@")[0],
  };
  return set(ref(db, `players/${userId}`), playerData)
    .then(() => console.log(`createPlayer: saved ${userId}`))
    .catch((error) => {
      console.error(`createPlayer error: ${error}`);
      throw error;
    });
}

export function readPlayer(userId) {
  return get(ref(db, `players/${userId}`))
    .then((snapshot) => {
      if (snapshot.exists()) {
        return { id: snapshot.key, ...snapshot.val() };
      }
      return null;
    })
    .catch((error) => {
      console.error(`readPlayer error: ${error}`);
      throw error;
    });
}

export function getPlayerData(callback) {
  const playersRef = ref(db, "players");
  return onValue(playersRef, (snapshot) => {
    if (snapshot.exists()) {
      try {
        callback(toArray(snapshot));
      } catch (error) {
        console.error(`getPlayerData callback error: ${error}`);
      }
    }
  });
}
