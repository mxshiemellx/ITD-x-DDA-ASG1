// turns login link into profile dropdown once someone is logged in.

const bar = document.querySelector(".navbar");
const onScroll = () => bar.classList.toggle("scrolled", window.scrollY > 8);
window.addEventListener("scroll", onScroll, { passive: true });
onScroll();

const slot = document.getElementById("nav-account");
const loginLink = slot.innerHTML;

function showProfile(user, username) {
  try {
    localStorage.setItem("bakelabName", username); //pre-fills the play pop up
  } catch (error) {}

  slot.innerHTML = `
        <div class="profile">
            <button type="button" class="profile-btn" aria-haspopup="true" aria-expanded="false">
                <span class="avatar"></span><span class="profile-name"></span>
            </button>
            <div class="profile-menu" hidden>
                <a href="account.html">My account</a>
                <a href="admin.html" data-admin hidden>Staff dashboard</a>
                <button type="button" id="nav-logout">Log out</button>
            </div>
        </div>`;
  slot.querySelector(".avatar").textContent = username[0].toUpperCase();
  slot.querySelector(".profile-name").textContent = username;

  const button = slot.querySelector(".profile-btn");
  const menu = slot.querySelector(".profile-menu");
  const setOpen = (open) => {
    menu.hidden = !open;
    button.setAttribute("aria-expanded", String(open));
  };

  button.addEventListener("click", () => setOpen(menu.hidden));
  document.addEventListener("click", (e) => {
    if (!slot.contains(e.target)) setOpen(false);
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && !menu.hidden) {
      setOpen(false);
      button.focus();
    }
  });
  // admins also get a link to the staff dashboard (admins/{uid} is readable by its owner)
  import("./database.js")
    .then(({ isAdmin }) => isAdmin(user.uid))
    .then((admin) => {
      const link = slot.querySelector("[data-admin]");
      if (link) link.hidden = !admin;
    })
    .catch(() => {});

  slot.querySelector("#nav-logout").addEventListener("click", () => {
    import("./auth.js")
      .then(({ logOut }) => logOut())
      .then(() => (window.location.href = "index.html"));
  });
}

import("./auth.js")
  .then(({ onUser, ensurePlayer }) => {
    onUser((user) => {
      if (!user) {
        slot.innerHTML = loginLink;
        return;
      }
      // show a name straight away, then swap in the username saved in the database,
      // which is the name Unity shows too (accounts made in the game have no displayName)
      const fallback = user.displayName || user.email.split("@")[0];
      showProfile(user, fallback);
      ensurePlayer(user)
        .then((player) => {
          if (player && player.username && player.username !== fallback)
            showProfile(user, player.username);
        })
        .catch(() => {});
    });
  })
  .catch((error) => console.log(`nav: could not load auth.js: ${error}`));
