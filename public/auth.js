import {
  getAuth,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut,
  onAuthStateChanged,
  sendPasswordResetEmail,
  sendEmailVerification,
  updateProfile,
} from "https://www.gstatic.com/firebasejs/13.4.0/firebase-auth.js";

import { app, createPlayer, updatePlayer, deletePlayer } from "./database.js";

const auth = getAuth(app);

function logError(error) {
  console.log(`ErrorCode: ${error.code}, Message: ${error.message}`);
}

export function onUser(callback) {
  return onAuthStateChanged(auth, (currentUser) => {
    if (currentUser) {
      console.log(
        `(OnAuthStateChanged) Current user is logged in: ${currentUser.email} :: ${currentUser.uid}`,
      );
    }
    callback(currentUser);
  });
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
    case "auth/too-many-requests":
      return "Too many attempts. Wait a few minutes and try again.";
    case "auth/requires-recent-login":
      return "For security, please log in again and retry.";
    case "auth/network-request-failed":
      return "Can't reach the server. Check your connection.";
    default:
      return "Something went wrong. Try again.";
  }
}

export function createUser(email, password, displayName) {
  console.log("creating the user");
  return createUserWithEmailAndPassword(auth, email, password)
    .then((userCredential) => {
      const user = userCredential.user;
      console.log("user is now signed in");
      return updateProfile(user, { displayName: displayName }).then(() =>
        createPlayer(user.uid, displayName, email),
      );
    })
    .catch((error) => {
      logError(error);
      throw error;
    });
}
