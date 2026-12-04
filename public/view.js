// view.js switches between login and sign up.

document.getElementById("show-signup").addEventListener("click", showSignup);

document.getElementById("show-login").addEventListener("click", showLogin);

function showSignup() {
  document.getElementById("login-screen").hidden = true;
  document.getElementById("signup-screen").hidden = false;
}

function showLogin() {
  document.getElementById("login-screen").hidden = false;
  document.getElementById("signup-screen").hidden = true;
}
