const screens = {
  login: document.getElementById("login-screen"),
  signup: document.getElementById("signup-screen"),
  forgot: document.getElementById("forgot-password-screen"),
};

function showScreen(name) {
  if (!screens[name]) {
    name = "login";
  }
  Object.entries(screens).forEach(([key, screen]) => {
    screen.hidden = key !== name;
  });
  document.querySelectorAll(".message").forEach((m) => (m.textContent = ""));
}

// switches between signup screen, login screen and forgot password screens
document.getElementById("show-signup").addEventListener("click", function () {
  window.location.hash = "signup";
});

document.getElementById("show-login").addEventListener("click", function () {
  window.location.hash = "login";
});
document
  .getElementById("forgot-password")
  .addEventListener("click", function () {
    // carry over the email they already typed
    document.getElementById("forgot-password-email").value =
      document.getElementById("login-email").value;
    window.location.hash = "forgot";
  });
document.getElementById("back-to-login").addEventListener("click", function () {
  window.location.hash = "login";
});
window.addEventListener("hashchange", function () {
  showScreen(window.location.hash.slice(1));
});
showScreen(window.location.hash.slice(1));

// shows password after pressing show
document.querySelectorAll("[data-password-target]").forEach((btn) => {
  btn.addEventListener("click", function () {
    const input = document.getElementById(btn.dataset.passwordTarget);
    const reveal = input.type === "password";
    input.type = reveal ? "text" : "password";
    btn.textContent = reveal ? "Hide" : "Show";
    btn.setAttribute("aria-label", reveal ? "Hide password" : "Show password");
  });
});

// load the Firebase code last. if it fails, the page still switches screens
import("./login.js").catch((error) => {
  console.log(`Could not load login.js: ${error}`);
  document.getElementById("login-message").textContent =
    "Log in is unavailable right now. Please try again later.";
});
