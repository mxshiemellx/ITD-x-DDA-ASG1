import {
  getAuth,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut,
  onAuthStateChanged,
  setPersistence,
  browserLocalPersistence,
  browserSessionPersistence,
  sendPasswordResetEmail,
  updateProfile,
} from "https://www.gstatic.com/firebasejs/13.4.0/firebase-auth.js";

import { app, createPlayer } from "./database.js";

const auth = getAuth(app);

export function onUser(callback) {
  return onAuthStateChanged(auth, callback);
}

export function friendlyError(error) {
  switch (error.code) {
    case "auth/invalid-credential":
    case "auth/wrong-password":
    case "auth/user-not-found":
      return "Email or password is incorrect.";
    case "auth/invalid-email":
      return "Enter a valid email address.";
    case "auth/email-already-in-use":
      return "An account with that email already exists. Try logging in.";
    case "auth/weak-password":
      return "Choose a stronger password (at least 8 characters).";
    case "auth/operation-not-allowed":
      return "Email and password sign-in is not enabled for this project.";
    case "auth/too-many-requests":
      return "Too many attempts. Wait a few minutes and try again.";
    case "auth/network-request-failed":
      return "Can't reach the server. Check your connection.";
    case "PERMISSION_DENIED":
      return "Firebase Realtime Database denied the profile write. Check the rules for /players/{uid}.";
    default:
      return "Something went wrong. Try again.";
  }
}

// create player (signup)
export function createUser(username, email, password) {
  return createUserWithEmailAndPassword(auth, email, password)
    .then((userCredential) => {
      const user = userCredential.user;
      return updateProfile(user, { displayName: username }).then(() =>
        createPlayer(user.uid, username),
      );
    });
}

// read player (login, logout)
export function logIn(email, password, remember) {
  return setPersistence(
    auth,
    remember ? browserLocalPersistence : browserSessionPersistence,
  ).then(() => signInWithEmailAndPassword(auth, email, password));
}

export function logOut() {
  return signOut(auth);
}

// update (forgot password)
export function sendPasswordReset(email) {
  return sendPasswordResetEmail(auth, email);
}
