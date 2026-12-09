import { createUser, friendlyError, logIn, sendPasswordReset } from "./auth.js";

const loginScreen = document.getElementById("login-screen");
const signupScreen = document.getElementById("signup-screen");
const forgotPasswordScreen = document.getElementById("forgot-password-screen");
const loginForm = document.getElementById("login-form");
const signupForm = document.getElementById("signup-form");
const forgotPasswordForm = document.getElementById("forgot-password-form");
const loginMessage = document.getElementById("login-message");
const signupMessage = document.getElementById("signup-message");
const forgotPasswordMessage = document.getElementById(
  "forgot-password-message",
);

// switches between signup screen, login screen and forgot password screens
document.getElementById("show-signup").addEventListener("click", () => {
  loginScreen.hidden = true;
  signupScreen.hidden = false;
  forgotPasswordScreen.hidden = true;
});

document.getElementById("show-login").addEventListener("click", () => {
  loginScreen.hidden = false;
  signupScreen.hidden = true;
  forgotPasswordScreen.hidden = true;
});

document.getElementById("forgot-password").addEventListener("click", () => {
  loginScreen.hidden = true;
  signupScreen.hidden = true;
  forgotPasswordScreen.hidden = false;
});

document
  .getElementById("show-login-from-forgot")
  .addEventListener("click", () => {
    loginScreen.hidden = false;
    signupScreen.hidden = true;
    forgotPasswordScreen.hidden = true;
  });

// makes the login button responsive
loginForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  const submitButton = loginForm.querySelector('button[type="submit"]');
  loginMessage.textContent = "";
  loginMessage.classList.remove("success");
  submitButton.disabled = true;

  try {
    await logIn(
      loginForm.elements.email.value.trim(),
      loginForm.elements.password.value,
      document.getElementById("remember").checked,
    );
    loginMessage.textContent = "Logged in successfully.";
    loginMessage.classList.add("success");
  } catch (error) {
    loginMessage.textContent = friendlyError(error);
  } finally {
    submitButton.disabled = false;
  }
});

// makes the signup button responsive
signupForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  const password = signupForm.elements.password.value;
  const confirmPassword = signupForm.elements.confirmpassword.value;
  signupMessage.textContent = "";
  signupMessage.classList.remove("success");

  if (password !== confirmPassword) {
    signupMessage.textContent = "Passwords do not match.";
    signupForm.elements.confirmpassword.focus();
    return;
  }

  const submitButton = signupForm.querySelector('button[type="submit"]');
  submitButton.disabled = true;

  try {
    await createUser(
      signupForm.elements.email.value.trim(),
      password,
      signupForm.elements.username.value.trim(),
    );
    signupMessage.textContent = "Account created successfully.";
    signupMessage.classList.add("success");
  } catch (error) {
    signupMessage.textContent = friendlyError(error);
  } finally {
    submitButton.disabled = false;
  }
});

//makes the forgot password screen responsive
forgotPasswordForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  const submitButton = forgotPasswordForm.querySelector(
    'button[type="submit"]',
  );
  forgotPasswordMessage.textContent = "";
  forgotPasswordMessage.classList.remove("success");
  submitButton.disabled = true;

  try {
    await sendPasswordReset(forgotPasswordForm.elements.email.value.trim());
    forgotPasswordMessage.textContent =
      "Sent a reset password link to your email.";
    forgotPasswordMessage.classList.add("success");
  } catch (error) {
    forgotPasswordMessage.textContent = friendlyError(error);
  } finally {
    submitButton.disabled = false;
  }
});

//allows passwords to show and hide
document.querySelectorAll("[data-password-target]").forEach((button) => {
  button.addEventListener("click", () => {
    const input = document.getElementById(button.dataset.passwordTarget);
    const showPassword = input.type === "password";
    input.type = showPassword ? "text" : "password";
    button.textContent = showPassword ? "Hide" : "Show";
    button.setAttribute(
      "aria-label",
      `${showPassword ? "Hide" : "Show"} password`,
    );
  });
});
