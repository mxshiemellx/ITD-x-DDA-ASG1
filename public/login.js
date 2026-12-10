// wiring for login.html (login, signup, forgot password)

import {
  createUser,
  logIn,
  sendPasswordReset,
  onUser,
  friendlyError,
} from "./auth.js";

const frmLogin = document.getElementById("login-form");
const frmSignup = document.getElementById("signup-form");

let busy = false;

function setMessage(id, text, ok = false) {
  const message = document.getElementById(id);
  message.textContent = text;
  message.classList.toggle("success", ok);
}

//disables button while acton() runs and puts it back
function runButton(button, label, action) {
  button.disabled = true;
  button.textContent = "Please wait...";
  busy = true;
  return action().finally(() => {
    button.disabled = false;
    button.textContent = label;
  });
}

onUser((currentUser) => {
  if (currentUser && !busy) {
    window.location.replace("index.html");
  }
});

frmLogin.addEventListener("submit", function (e) {
  e.preventDefault();
  const email = document.getElementById("login-email").value.trim();
  const password = document.getElementById("login-password").value;
  const remember = document.getElementById("remember").checked;
  setMessage("login-message", "");
  if (!email || !password) {
    setMessage("login-message", "Please enter your email and password");
    return;
  }
  runButton(document.getElementById("login-button"), "Log in", () =>
    logIn(email, password, remember)
      .then(() => {
        window.location.href = "index.html";
      })
      .catch((error) => {
        busy = false;
        setMessage("login-message", friendlyError(error));
      }),
  );
});

document
  .getElementById("forgot-password-form")
  .addEventListener("submit", function (e) {
    e.preventDefault();
    const email = document.getElementById("forgot-password-email").value.trim();
    const button = document.getElementById("forgot-password-submit-button");
    setMessage("forgot-password-message", "");
    if (!email) {
      setMessage("forgot-password-message", "Please enter your email.");
      return;
    }
    button.disabled = true;
    button.textContent = "Sending...";
    sendPasswordReset(email)
      .then(() =>
        setMessage(
          "forgot-password-message",
          "If that email has an account, a reset link is on its way.",
          true,
        ),
      )
      .catch((error) =>
        setMessage("forgot-password-message", friendlyError(error)),
      )
      .finally(() => {
        button.disabled = false;
        button.textContent = "Send reset link";
      });
  });

frmSignup.addEventListener("submit", function (e) {
  e.preventDefault();
  const email = document.getElementById("signup-email").value.trim();
  const username = document.getElementById("signup-username").value.trim();
  const password = document.getElementById("signup-password").value;
  const confirm = document.getElementById("confirm-signup-password").value;
  setMessage("signup-message", "");
  if (!email || !username || !password) {
    setMessage("signup-message", "Please fill in every field.");
    return;
  }
  if (username.length < 3 || username.length > 16) {
    setMessage("signup-message", "Username must be 3 to 16 characters.");
    return;
  }
  if (password.length < 8) {
    setMessage("signup-message", "Password must be at least 8 characters.");
    return;
  }
  if (password !== confirm) {
    setMessage("signup-message", "Passwords don't match.");
    return;
  }
  runButton(document.getElementById("signup-button"), "Create Account", () =>
    createUser(username, email, password)
      .then(() => {
        window.location.href = "index.html";
      })
      .catch((error) => {
        busy = false;
        console.error("Sign-up failed:", error);
        setMessage("signup-message", friendlyError(error));
      }),
  );
});
