# BakeLab AR × KELE: the website

ITD x DDA ASG1 · Made by Adam Clark and Isaiah Tsai

BakeLab AR is a phone AR game where you bake KELE's golden pineapple balls or open-faced pineapple tarts on any real table. One phone is the kitchen: it places a 3D worktable with a bowl, pot, tray and oven. The ingredients are image cards: printed, or shown on friends' phones through our website. Point the camera at a card and its 3D ingredient appears. Drag it into the bowl, hold to stir the jam, then slide the tray into the oven and take it out in the golden zone. Finish quickly and cleanly and you earn up to 3 stars, a spot on the live leaderboard, and a new page in your recipe book.

Behind the game is Firebase. Accounts work in the game and on the website, every bake is saved, the leaderboard and announcements update live, and friends can join your live kitchen from the website with a 4-character code. Their phone then shows the exact ingredient card you need next.

Pineapple tarts are usually a Chinese New Year snack. KELE wants them to be a Singapore icon all year round, and to teach people what they're buying. BakeLab turns that into something you play, not just read.

> BakeLab is a student concept inspired by [KELE](https://kele.sg). It is not affiliated with KELE.

- **Live site:** https://ajxit-itdxdda.web.app
- **Unity game repo:** https://github.com/adamjcc/ITD_DDA_ASG1
- **Google Drive (APK, videos, walkthrough PDF):** https://tinyurl.com/itd-dda-asg1

## Contents

1. [About the application](#about-the-application)
2. [Features](#features)
3. [Content displayed](#content-displayed)
4. [Wireframes and user flow](#wireframes-and-user-flow)
5. [How it syncs with the Unity game](#how-it-syncs-with-the-unity-game)
6. [Tech and project structure](#tech-and-project-structure)
7. [Setup, run and deploy](#setup-run-and-deploy)
8. [Images](#images)
9. [Sample data and database export](#sample-data-and-database-export)
10. [Testing and demo video guide](#testing-and-demo-video-guide)
11. [Research and design decisions](#research-and-design-decisions)
12. [External assets, libraries and attributions](#external-assets-libraries-and-attributions)
13. [Original work](#original-work)
14. [Web feature checklist](#web-feature-checklist)
15. [Submission checklist](#submission-checklist)
16. [Known limitations](#known-limitations)
17. [Credits and licence](#credits-and-licence)

---

## About the application

### What it is

A website with two jobs:

1. **A pantry for the game.** It lets friends join a live baking session from their phone browser and act as the ingredients.
2. **A home for the brand.** It teaches the recipe, shows a live leaderboard, and sends people to KELE's real shop.

### What the application is catering for

| Who                        | What they need                                             | How the website meets it                                                      |
| -------------------------- | ---------------------------------------------------------- | ----------------------------------------------------------------------------- |
| **Friends joining a bake** | Join in seconds, with nothing to install                   | A 4-character code, no account needed, and it works in any phone browser      |
| **The chef (game player)** | Helpers who can find and show the right ingredient quickly | Cards light up live when an ingredient is needed, with a one-tap switch       |
| **New players**            | To know what they are about to do                          | A Learn page with the six steps of each recipe, matching the game's recipes   |
| **Returning players**      | To see their progress                                      | A leaderboard and an account page with best stars, best time and recent bakes |
| **KELE (the brand)**       | More attention and customers                               | The site is branded around KELE and links straight to its shop                |

---

## Features

| Page                                | What it does                                                                                                                                            |
| ----------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Home** (`index.html`)             | Intro, how a bake works, a **live leaderboard** with a tab per recipe (balls, tarts) and a live **announcement strip**, both read from Firebase         |
| **Learn** (`learn.html`)            | The six steps of each recipe (tabs; `?recipe=open_tart` opens the tarts), loaded live from the database so they match the game (fallback: `recipes.js`) |
| **Play** (pop-up on every page)     | Enter the 4-character kitchen code, browse the pantry carousel, pick an ingredient, and show its marker full screen. It updates live as the chef plays  |
| **Shop**                            | Links out to [kele.sg](https://kele.sg)                                                                                                                 |
| **Log in / Sign up** (`login.html`) | Email and password accounts shared with the Unity game, plus forgot password                                                                            |
| **Account** (`account.html`)        | Profile, best stats and recent bakes, saved by the game                                                                                                 |

**Inside the Play pop-up**

- Code boxes accept only the allowed characters (no `I`, `L`, `O`, `0`, `1`) and show clear error messages.
- Pantry cards show live states: **Needed now**, **Added ✓**, a **×N** used count, and 📷 when the chef's camera can see that ingredient.
- The marker screen shows a progress bar, the current step and whether the chef is stirring or baking. A toast offers a one-tap switch when another ingredient is needed, and the phone vibrates on Android when yours is needed.
- A fun fact appears for 4 seconds after your ingredient is added.
- The screen stays awake, and a "Reconnecting…" banner appears if the connection drops.
- Refreshing the page rejoins as the same helper, so you are never counted twice.
- **Just show markers** works with no code and no database, for testing and guests.
- `?code=K7QM` or `?solo=1` in the URL opens the pop-up directly. `pantry.html` redirects to it.

---

## Content displayed

| Content                                                                      | Where it comes from                                           | Shown on                            |
| ---------------------------------------------------------------------------- | ------------------------------------------------------------- | ----------------------------------- |
| Recipe name, steps, instructions, ingredient chips                           | `recipes/{golden_ball, open_tart}` (fallback in `recipes.js`) | Learn                               |
| Ingredient names, steps, descriptions                                        | `ingredients.js` (built in)                                   | Play pop-up cards                   |
| Ingredient fun facts                                                         | `ingredients/{id}/fact` (fallback in `ingredients.js`)        | Play pop-up cards and marker screen |
| Live kitchen state: step, needed, added, used, in view, helpers, result      | `kitchens/{code}`                                             | Play pop-up                         |
| Top 10 bakers: rank, name, stars, time, score                                | `leaderboard/{golden_ball, open_tart}`                        | Home                                |
| Announcement text                                                            | `config`                                                      | Home                                |
| Username, email, best stats, recent bakes                                    | `players/{uid}` (email comes from Firebase Auth)              | Account page, navbar                |
| "How a bake works" and the KELE story (since 1983, Jurong West to Chinatown) | Written for this site                                         | Home                                |
| Ingredient card art, AR markers, KELE logo                                   | Image files in the repo                                       | Pop-up, navbar                      |
| Shop                                                                         | Link to [kele.sg](https://kele.sg)                            | Navbar and Home                     |

---

## Wireframes and user flow

Low-fidelity layouts for each screen. The final visuals use the palette and fonts listed under [Design system](#design-system).

### Home (desktop)

```
┌──────────────────────────────────────────────────────────────┐
│  New: bake to unlock the recipe book!        (live strip)    │
├──────────────────────────────────────────────────────────────┤
│ ╭──────────────────────────────────────────────────────────╮ │
│ │ Learn  ▶ Play        [ KELE logo ]      Shop ↗   Login   │ │  floating navbar
│ ╰──────────────────────────────────────────────────────────╯ │
│                                                              │
│  BAKELAB AR × KELE                        ╭──────────────╮   │
│  Bake KELE's Golden Pineapple Balls       │  hatched     │   │
│  in AR. Your friends are the pantry.      │  tart art    │   │
│                                           ╰──────────────╯   │
│  [ Play now ]  [ Learn the steps ]        ┌─ Kitchen code ─┐ │
│                                           │ [K][7][Q][M]   │ │
│                                           └────────────────┘ │
├──────────────────────────────────────────────────────────────┤
│  How a bake works                                            │
│  ① Place your kitchen ② Friends open the pantry ③ Drag in    │
├──────────────────────────────────────────────────────────────┤
│  Top bakers (live)                                           │
│  #  │ Baker │ Stars │ Time │ Score                            │
├──────────────────────────────────────────────────────────────┤
│  The real thing: since 1983 …               [ Shop KELE ↗ ]  │
└──────────────────────────────────────────────────────────────┘
```

On phones the navbar becomes a logo on top with the four links in one row underneath, and every section stacks into one column.

### Learn

```
┌──────────────────────────────────────────┐
│  LEARN                                   │
│  Six steps to Golden Pineapple Ball      │
│  note: traditional home method           │
│                                          │
│  ① Prepare the pineapple                 │
│  │   [Pineapple Slice] [Drag into bowl]  │
│  ② Cook the jam                          │
│  │   [Sugar] [Spices] [Hold to stir]     │
│  ③ Rub in the butter  … ④ … ⑤ … ⑥ Bake   │
│                                          │
│  [ Start a bake session ]                │
└──────────────────────────────────────────┘
```

### Play pop-up: four screens

```
 1. ENTER CODE                 2. PANTRY CAROUSEL
┌───────────────────────────┐ ┌────────────────────────────────────────┐
│                         × │ │ THE PANTRY                      [←][→] │
│ BAKE SESSION              │ │ Kitchen K7QM                           │
│ Enter your 4-character    │ │ amy's kitchen · Step 3 of 6 · Rub in   │
│ code                      │ │ the butter                             │
│ [K] [7] [Q] [M]           │ │ ┌───────┐ ┌───────┐ ┌───────┐ ┌─────┐ │
│ Your name  [__________]   │ │ │Needed │ │Added ✓│ │       │ │ ×1  │ │
│ (error message here)      │ │ │ photo │ │ photo │ │ photo │ │photo│ │
│ [   Join kitchen     ]    │ │ │Butter │ │Flour  │ │Sugar  │ │ …   │ │
│ Just show markers         │ │ │[Choose]│ │[Choose]│ │[Choose]│ │     │ │
└───────────────────────────┘ │ └───────┘ └───────┘ └───────┘ └─────┘ │
                              └────────────────────────────────────────┘

 3. MARKER SCREEN              4. THE END
┌───────────────────────────┐ ┌───────────────────────────┐
│ ▓▓▓▓▓▓░░░░░░  progress    │ │ Bake finished!            │
│ Step 3 of 6 · Rub in butter│ │ amy finished the bake.    │
│ [Sugar is needed. Tap]    │ │ ★★☆ · 2:41 · 840 points   │
│  ┌─────────────────────┐  │ │ [See leaderboard] [Leave] │
│  │     AR MARKER       │  │ │                           │
│  │ (plain white card)  │  │ │ or, if the chef left:     │
│  └─────────────────────┘  │ │ The kitchen has closed.   │
│  ‹     Butter      ›      │ │ Thanks for helping!       │
│  ★ The chef needs this!   │ │ [Join another]            │
│  📷 The chef can see it    │ └───────────────────────────┘
│ [All ingredients] [Leave] │
└───────────────────────────┘
```

### Log in and Account

```
 LOG IN / SIGN UP / FORGOT              ACCOUNT
┌──────────────┬────────────────┐      ┌──────────────────────────────┐
│ gold pattern │ Log in         │      │ (A) amy                      │
│              │ Email  [____]  │      │     amy@example.com          │
│ BakeLab      │ Password [___] │      │ ┌──────┬──────┬──────┐       │
│ ┌──────────┐ │ Forgot?        │      │ │Bakes │Stars │ Time │ …     │
│ │ welcome  │ │ [ Log in ]     │      │ └──────┴──────┴──────┘       │
│ │ message  │ │ New here?      │      │ Recent bakes                 │
│ └──────────┘ │ Sign up        │      │ Date │ Stars │ Time │ Score  │
└──────────────┴────────────────┘      └──────────────────────────────┘
```

When logged in, the navbar's **Login** link becomes an avatar menu with **My account** and **Log out**.

### User flows

**Join a bake (helper)**

```
Press Play (any page)
      │
      ▼
Enter 4-character code ──► wrong format ──► "Codes are 4 letters or numbers"
      │                └──► not found ────► "We can't find kitchen …"
      ▼
Pantry carousel (live) ◄───────────────────────────────┐
      │ choose an ingredient (added as a helper)       │ All ingredients
      ▼                                                │
Marker screen (live) ──────────────────────────────────┘
      │  needed ─► pulses and vibrates · added ─► fact for 4 s
      ▼
Bake finished (results)   or   Kitchen closed (join another)
```

**Accounts**

```
Login ──► Log in ───────────────────────► Home (avatar menu)
  │  └──► Forgot password ─► email sent        ├─► My account
  └─────► Sign up ─► login + players/{uid} ──► └─► Log out
```

### A bake from start to finish (who does what)

| #   | Who          | Action                                   | Database                                                             |
| --- | ------------ | ---------------------------------------- | -------------------------------------------------------------------- |
| 1   | Chef (Unity) | Places the kitchen and gets a code       | Creates `kitchens/{code}`                                            |
| 2   | Helper (web) | Enters the code                          | Reads `kitchens/{code}`                                              |
| 3   | Helper (web) | Chooses an ingredient                    | Adds `helpers/{id}`: name, ingredient                                |
| 4   | Chef (Unity) | Starts a step                            | Updates `step`, `needed`                                             |
| 5   | Helper (web) | Card pulses and the phone vibrates       | Live read                                                            |
| 6   | Chef (Unity) | Scans the marker, drags it into the bowl | Updates `inView`, then `added` and `used`                            |
| 7   | Helper (web) | Sees "Added ✓" and a fun fact            | Live read                                                            |
| 8   | Chef (Unity) | Finishes the bake                        | Sets `status: finished` and `result`, saves the bake and leaderboard |
| 9   | Chef (Unity) | Leaves the results screen                | Removes `kitchens/{code}`                                            |
| 10  | Helper (web) | Sees the results, or "kitchen closed"    | Live read                                                            |

### Design system

| Token                | Value                          | Used for                    |
| -------------------- | ------------------------------ | --------------------------- |
| Pineapple            | `#F6C94D`                      | Buttons, highlights, avatar |
| Pastry cream         | `#F3E6C9`                      | Navbar, soft backgrounds    |
| Warm cream           | `#F7F3E9`                      | Page background             |
| Golden crust         | `#C9823D`                      | Hover, focus and accents    |
| Pandan               | `#76915C` (`#4F6A3B` for text) | Success states              |
| Jam red              | `#A94C42`                      | "Needed" states             |
| Ink charcoal         | `#252536`                      | Text                        |
| Headings / body font | Bricolage Grotesque / DM Sans  | Everywhere                  |

All colours are variables at the top of `style.css`. Accessibility: the pop-up uses the native `<dialog>` element, messages use `aria-live`, buttons have visible focus rings, and animations switch off for people who prefer reduced motion.

---

## How it syncs with the Unity game

```
 Unity (chef)                         Firebase                        Website (helpers)
 ─────────────                        ────────                        ─────────────────
 creates kitchens/{code}  ───────────►  kitchens/{code}  ──────────►  reads and listens live
 updates step, needed,                    ├─ hostName, step,            shows the pantry and
 added, used, inView                      │  totalSteps, status,        marker screen
                                          │  needed{}, added{},
 reads helpers to show   ◄───────────     │  used{}, inView{}, result
 who is in the kitchen                    └─ helpers/{id}               writes name + ingredient
                                             { name, ingredient,       (and removes itself on
                                               joinedAt }              leave or disconnect)
```

- **Only the game creates and edits a kitchen.** The website only reads it and adds or removes its own helper entry.
- **Ingredient ids are fixed** and must match everywhere (database rules, Unity, marker file names): `pineapple_slice`, `spices`, `sugar`, `flour`, `butter`, `egg`.
- The kitchen's `step` counts from 0, so the website shows `step + 1`.
- `needed`, `added` and `inView` are maps like `{ "butter": true }`. `used` is a map of counts.
- Accounts are shared: a player created on the website can log in to the game and the other way round. The website creates `players/{uid}` with the same fields as the game (`username`, `createdAt`, `totalBakes`, `bestStars`, `bestTimeSec`, `bestScore`, `lastBakeAt`) and only reads them afterwards. The game writes stats and `recent` bakes.

### Database paths used by the website

| Path                           | Website access              | Used for                             |
| ------------------------------ | --------------------------- | ------------------------------------ |
| `players/{uid}`                | create at sign-up, read own | Account page, username in the navbar |
| `players/{uid}/recent`         | read own                    | Recent bakes                         |
| `kitchens/{code}`              | read (live)                 | The pantry                           |
| `kitchens/{code}/helpers/{id}` | create, update, remove      | Joining a kitchen                    |
| `leaderboard/{recipeId}`       | read (live)                 | Home page leaderboard (one tab each) |
| `config`                       | read (live)                 | Announcement strip                   |
| `ingredients/{id}`             | read                        | Fun facts on cards                   |
| `recipes/{recipeId}`           | read                        | Learn page                           |

---

## Tech and project structure

- Plain **HTML, CSS and JavaScript** (ES modules). There is no build step and no framework.
- **Firebase Authentication** (email and password) and **Firebase Realtime Database**, loaded from the Firebase CDN (SDK `13.4.0`).
- Fonts: Bricolage Grotesque and DM Sans from Google Fonts.

```
├── index.html            Home page
├── learn.html            Recipe steps (a tab per recipe)
├── recipes.js            The two recipes: names, built-in steps, the recipe tabs
├── login.html            Log in, sign up and forgot password (one page, three screens)
├── account.html          Player profile
├── pantry.html           Redirects to the Play pop-up (keeps old links working)
├── style.css             All styles (palette variables are at the top)
├── config.js             Your Firebase web config (see Setup)
├── config.example.js     Template for config.js
│
├── database.js           All Realtime Database reads and writes
├── auth.js               Sign up, log in, log out, password reset
├── ingredients.js        The six ingredient ids, names and fallback facts
├── play.js               The Play pop-up (code entry, pantry carousel, marker screen)
├── nav.js                Navbar profile dropdown (Log out and My account)
├── home.js               Live leaderboard and announcement strip
├── learn.js              Loads the live recipe
├── account.js            Fills in the account page
├── login.js              Wires up the log in, sign up and forgot password forms
├── view.js               Switches between the login screens (no Firebase needed)
│
├── images/
│   ├── kele logo transparent.png
│   └── ingredients/      Card art: pineapple_slice.png, spices.png, sugar.png, flour.png, butter.png, egg.png
└── markers/              AR markers, same file names as above (see "Images")
```

The scripts are split by job: `database.js` is the only file that talks to the database, `auth.js` is the only file that talks to Firebase Auth, and each page has its own small script that connects them to the HTML. Firebase is loaded last, so buttons, screens and the pop-up still open if Firebase fails to load.

---

## Setup, run and deploy

### 1. Firebase config

Create `config.js` next to `index.html` (copy `config.example.js`):

```js
export const firebaseConfig = {
  apiKey: "AIzaSyDVol54toDb7MTF5CgDNYHYFvbAtKhYJyQ",
  authDomain: "ajxit-itdxdda.firebaseapp.com",
  databaseURL:
    "https://ajxit-itdxdda-default-rtdb.asia-southeast1.firebasedatabase.app/",
  projectId: "ajxit-itdxdda",
  storageBucket: "ajxit-itdxdda.firebasestorage.app",
  messagingSenderId: "565793685108",
  appId: "1:565793685108:android:a03827632c82ffc0785b21",
};
```

### 2. Firebase console

1. **Authentication → Sign-in method:** turn on **Email/Password**.
2. **Authentication → Settings → Authorized domains:** add your deployed domain (for example `yourname.github.io`). Without this, sign-in and reset emails fail on the live site.
3. **Realtime Database → Rules:** use the shared rules from the Firebase spec. The website relies on these:
   - public read of `kitchens/{code}`, `config`, `ingredients`, `recipes` and `leaderboard`
   - helpers may write only under `kitchens/{code}/helpers/{id}`, and only while the kitchen exists
   - each player may read and write only their own `players/{uid}`

### 3. Run locally

Browsers block ES modules on `file://`, so run a local server from the project folder:

```bash
npx serve
# or
python -m http.server 8000
```

Then open `http://localhost:3000` (or `:8000`).

### 4. Deploy

Any static host works (GitHub Pages, Firebase Hosting, Netlify). Upload every file above, including `config.js`, `images/` and `markers/`. All paths are relative, so the site also works from a project sub-path such as `yourname.github.io/bakelab/`.

---

## Images

- **Card art** goes in `images/ingredients/`, named by ingredient id (for example `pineapple_slice.png`). A wide cut-out photo around 800 × 420 px works well. If an image is missing, the card shows a coloured tile with a letter instead.
- **Markers** go in `markers/`, with the same file names. These must be the **exact images from Unity's marker library**. Do not resize, recolour or crop them, or the chef's camera may not recognise them.
- The navbar logo is `images/kele logo transparent.png`. Renaming it without spaces (for example `kele-logo.png`) is safer on some hosts. Update the `src` in each page's navbar if you do.

---

## Sample data and database export

**To export:** Firebase console → Realtime Database → Data tab → the ⋮ menu → **Export JSON**. Save it as `DDA_Asg1_<ProjectName>_Database.json`.

**Make sure the export includes sample data for:**

| Node                     | What to include                                                                                                 |
| ------------------------ | --------------------------------------------------------------------------------------------------------------- |
| `players`                | At least two players, one of them with `recent` bakes                                                           |
| `leaderboard/{recipeId}` | 3 to 5 entries per recipe (`golden_ball`, `open_tart`): `username`, `bestStars`, `bestTimeSec`, `score`         |
| `config`                 | `announcement` text and `announcementOn: true`                                                                  |
| `ingredients`            | All six ingredients with a `fact`                                                                               |
| `recipes/{recipeId}`     | `golden_ball` and `open_tart`: `name`, `enabled` and the six `steps`                                            |
| `admins`                 | Our two admin accounts (AdminStaff11 and AdamJC123), so the dashboard works straight after an import            |
| `kitchens`               | One sample kitchen (see below), added just before exporting, because real kitchens are deleted when a bake ends |

Example player:

```json
"players": {
  "<uid>": {
    "username": "amy", "createdAt": 1765400000000,
    "totalBakes": 3, "bestStars": 3, "bestTimeSec": 161, "bestScore": 840, "lastBakeAt": 1765480000000,
    "recent": { "-Nabc": { "stars": 3, "timeSec": 161, "score": 840, "completedAt": 1765480000000 } }
  }
}
```

---

## Testing and demo video guide

### Testing the sync without Unity

1. **Accounts:** sign up on the site, then check that `players/{uid}` appears in the Firebase console with your username.
2. **Fake kitchen:** in the console, add this at `kitchens/K7QM`:

   ```json
   {
     "hostUid": "test",
     "hostName": "amy",
     "recipeId": "golden_ball",
     "status": "baking",
     "step": 2,
     "totalSteps": 6,
     "stepTitle": "Rub in the butter",
     "action": "add",
     "waitingFor": "",
     "needed": { "butter": true },
     "added": { "flour": true },
     "used": { "pineapple_slice": 1 },
     "inView": { "butter": true }
   }
   ```

3. Press **Play**, enter `K7QM`, and choose Butter. The marker screen should pulse as "needed". Change `needed` or `added` in the console and watch the cards update live.
4. A wrong code such as `ZZZZ` should say "We can't find kitchen ZZZZ".
5. Close the tab and check that your entry under `helpers` disappears.
6. Delete `kitchens/K7QM` while joined. The pop-up should say the kitchen has closed.

### Key Firebase interactions to show in the demo video

Show the website and the Firebase console side by side so each change is visible in real time:

1. **Sign up** on the website, then show the new user in Authentication and the new `players/{uid}` node.
2. **Log in**, then show the avatar menu and the account page with data from the database.
3. **Forgot password:** show the reset email arriving.
4. **Join a kitchen:** enter the code and pick an ingredient, then show the new entry under `helpers`.
5. **Live updates:** have the game (or the console) change `needed` and `added`, and show the card pulsing, then "Added ✓" with the fun fact.
6. **Leaderboard and announcement:** change a score or the announcement text in the console and show the home page updating without a refresh.
7. **Leave:** close the pop-up and show the helper disappearing from the database.
8. **Finish:** show the results screen, then the kitchen being removed.

---

### Brand research

- **KELE** is a Singapore pineapple tart bakery that has been baking since 1983. It began in Jurong West and later moved to Chinatown. Its shop is known for a bright yellow storefront with a giant pineapple, and it sells tarts and golden pineapple balls ([Singapore National Heritage Board heritage business registry](https://www.nhb.gov.sg/what-we-do/our-work/sector-development/heritage-businesses/sg-heritage-business-registry/chinatown/kele); [kele.sg](https://kele.sg)).
- This shaped the **pineapple gold, pastry cream and golden crust palette**, the pineapple cross-hatch pattern used on the hero art and login panel, and the choice of the Golden Pineapple Ball as the game recipe.
- The **Shop** link and the "The real thing" section send players from the game to KELE's real products.

### Logo colour exploration

We compared several palettes on the BakeLab wordmark. Palettes with contrasting colours looked playful but less recognisable. We chose a **tonal "Jam and butter" palette** (`#F4B02A`, `#EE862A`, `#D44E2D`, `#A3302C`, small text `#5E1D1A`), where "Baké" uses the lighter tones and "Lab" the deeper ones, so the brand reads the same everywhere.

### Technical decisions

| Decision                                                                             | Why                                                                                                      |
| ------------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------- |
| Realtime Database listeners (`onValue`) for the pantry, leaderboard and announcement | The data changes many times per bake and must update on every phone without refreshing                   |
| `onDisconnect().remove()` on the helper entry                                        | If a helper's tab closes or their signal drops, they disappear from the chef's kitchen automatically     |
| Reusing the helper key after a refresh (stored in `sessionStorage`)                  | A page refresh should not count as a second helper                                                       |
| Kitchen code alphabet without `I`, `L`, `O`, `0`, `1`                                | These characters look alike and cause typing mistakes. The code boxes also reject them                   |
| Shared ingredient ids and marker file names                                          | The database rules, Unity and the website all use the same ids, so nothing needs translating             |
| Marker images shown unmodified on a white card                                       | Cropping or recolouring a marker can stop the chef's camera tracking it                                  |
| Firebase loaded last, with built-in fallbacks                                        | The page switches screens, opens the pop-up and shows the recipe even if Firebase is slow or blocked     |
| Code split into `database.js`, `auth.js` and one small script per page               | Each file has one job, which keeps the project easy to read and mark                                     |
| `serverTimestamp()` for website-written times                                        | The server's clock is more reliable than a phone's                                                       |
| Screen Wake Lock and vibration                                                       | The marker screen must stay on and bright for the camera, and a buzz tells a helper when it's their turn |

### Technical references

- [Firebase Realtime Database documentation](https://firebase.google.com/docs/database)
- [Firebase Authentication documentation](https://firebase.google.com/docs/auth)
- [MDN: `<dialog>` element](https://developer.mozilla.org/en-US/docs/Web/HTML/Element/dialog)
- [MDN: Screen Wake Lock API](https://developer.mozilla.org/en-US/docs/Web/API/Screen_Wake_Lock_API)

---

## External assets, libraries and attributions

| Item                                                      | Used for                             | Source                                      | Licence                   |
| --------------------------------------------------------- | ------------------------------------ | ------------------------------------------- | ------------------------- |
| Firebase JavaScript SDK 13.4.0                            | Authentication and Realtime Database | Google, loaded from `gstatic.com`           | Apache 2.0                |
| Bricolage Grotesque                                       | Headings                             | Google Fonts                                | SIL Open Font Licence 1.1 |
| DM Sans                                                   | Body text                            | Google Fonts                                | SIL Open Font Licence 1.1 |
| Ingredient card photos (`images/ingredients/`)            | Pantry cards                         | [Add the source and licence for each photo] | [Add]                     |
| AR marker images (`markers/`)                             | Marker screen                        | The team's Unity project                    | [Team]                    |
| Browser features: `<dialog>`, Screen Wake Lock, Vibration | Pop-up, screen stays on, buzz        | Built into modern browsers                  | Not applicable            |

No other third-party code, frameworks or packages are used.

---

## Original work

| Item                                            | Notes                                                                                                             |
| ----------------------------------------------- | ----------------------------------------------------------------------------------------------------------------- |
| BakeLab wordmark logo                           | Original artwork by [isaiah]. Recoloured to the "Jam and butter" palette for the site                             |
| Website design                                  | Layout, floating navbar, Play pop-up, pantry cards, marker screen, login and account pages, and the colour system |
| Pineapple cross-hatch pattern                   | Drawn in CSS, with no image file                                                                                  |
| "How a bake works", Learn and story copy        | Written for this project                                                                                          |
| All HTML, CSS and JavaScript in this repository | Written for this project (see the AI assistance note above)                                                       |
| Wireframes and flow diagrams                    | Created for this readme                                                                                           |

---

## Web feature checklist

Tick or untick these after your own testing.

**Accounts**

- [x] Sign up (creates the login and `players/{uid}`)
- [x] Log in, with "Keep me logged in"
- [x] Forgot password (reset email)
- [x] Log out
- [x] Profile dropdown in the navbar
- [x] Account page showing data from the database

**Pantry and live sync**

- [x] Join a kitchen with a validated 4-character code
- [x] Pantry carousel of ingredient cards
- [x] Helper added, switched and removed in the database
- [x] Live card states: needed, added, used count, chef can see it
- [x] Marker screen with progress, step text and swap toast
- [x] Fun fact when an ingredient is added
- [x] Finished results and "kitchen closed" screens
- [x] Reconnecting banner, wake lock and vibration
- [x] Refresh keeps the same helper
- [x] Solo mode ("Just show markers")

**Content**

- [x] Learn page with the live recipe
- [x] Live leaderboard
- [x] Live announcement strip
- [x] Shop link to kele.sg

**Quality**

- [x] Responsive layout for phones, tablets and desktop
- [x] Firebase config set up in `config.js`
- [x] Hosted externally (bonus): [tick when deployed]
- [x] Admin dashboard (`admin.html`): live stats, kitchens baking now (close / clear stale), recent bakes and a star chart, announcement editor, ingredient fact editing, voucher lookup (Mark used / Undo), and players list where admins can make other players admins. Only accounts in `admins/{uid}` get in; a "Staff dashboard" link appears in the profile menu for them
- [x] KELE vouchers on the account page (`vouchers/{uid}`): $5 for a first bake and $3 for a first 3-star bake, earned in the game, with their codes and Ready / Used status

---

## Submission checklist

| #   | File                             | What it is                                                |
| --- | -------------------------------- | --------------------------------------------------------- |
| 1   | `DDA_Asg1_GithubLink.txt`        | Link to this repository (and the live website, if hosted) |
| 2   | `DDA_Asg1_BakeLab_Web.zip`       | Zip of this website                                       |
| 3   | `DDA_Asg1_BakeLab_Video.mp4`     | Real-time demo (see the video guide above)                |
| 4   | `DDA_Asg1_BakeLab_Database.json` | JSON export with sample data                              |
| 5   | `DDA_Asg1_Readme.pdf`            | This readme exported as a PDF                             |
| 6   | `DDA_Asg1_FeatureChecklist.pdf`  | The completed feature checklist                           |

---

## Known limitations

- The website never starts a bake. Kitchens are always created by the Unity game.
- A phone is counted as a helper only once it picks an ingredient, not when it enters the code.
- Usernames are 3 to 16 characters but are not checked for uniqueness.
- Vouchers are a concept reward: staff mark them used on the dashboard, but they aren't linked to KELE's tills.
- Wake lock and vibration depend on the phone's browser (vibration is Android only).

---

## Credits and licence

- Website: Isaiah Tsai
- Unity game and Firebase rules: Adam Clark
- Inspired by [KELE](https://kele.sg), the Singapore pineapple tart bakery.
