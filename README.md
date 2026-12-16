# YURI vs YAOI Chess

A two-player real-time custom chess variant: **Queens' Army (Yuri / White)** vs **Kings' Army (Yaoi / Black)**. Two armies, four royals — capture both opposing royals to win, with **Enraged King** and **Heartbroken Queen** modifiers.

![Yuri vs Yaoi Chess Screenshot](docs/screenshot.png)

## Rules

### Board layout

Coordinates use standard chess coordinates: files `a`–`h` run left-to-right across the board, and ranks `1`–`8` run bottom-to-top in canonical engine coordinates (`a1` is bottom-left, `h8` is top-right). Internally, `shared/engine.js` represents squares as `{ r, c }`, where `r = 0` is rank 1 and `c = 0` is file `a`.

Each player sees their own army at the bottom:

- **Kings' Army orientation:** rank `8` at the bottom; displayed ranks top-to-bottom are `1 → 8`, displayed files left-to-right are `h → a`.
- **Queens' Army orientation:** rank `1` at the bottom; displayed ranks top-to-bottom are `8 → 1`, displayed files left-to-right are `a → h`.

- **Queens' Army (White / Yuri):** `WN` White Knight, `WP` White Pawn, `QW` white-colored Queen, `QB` black-colored Queen
- **Kings' Army (Black / Yaoi):** `BR` Black Rook, `BP` Black Pawn, `KW` white-colored King, `KB` black-colored King

Canonical initial position (`8` at top, `1` at bottom, files `a`–`h` left-to-right):

```text
8 BR BR BR KB KW BR BR BR
7 BP BP BP BP BP BP BP BP
6  .  .  .  .  .  .  .  .
5  .  .  .  .  .  .  .  .
4  .  .  .  .  .  .  .  .
3  .  .  .  .  .  .  .  .
2 WP WP WP WP WP WP WP WP
1 WN WN WN QB QW WN WN WN
  a  b  c  d  e  f  g  h
```

- Both Queens (`QW`, `QB`) belong to Queens' Army; their white/black tint is cosmetic (the two lovers).
- Both Kings (`KW`, `KB`) belong to Kings' Army; their white/black tint is cosmetic (the two lovers).
- Queens' Army moves first.

### Piece codes and movement

- `WN` — White Knight (moves as orthodox knight)
- `WP` — White Pawn (moves toward rank `8`; captures diagonally forward)
- `QW` / `QB` — Queens' Army Royals (move as orthodox queen; both belong to Queens' Army)
- `BR` — Black Rook (moves as orthodox rook)
- `BP` — Black Pawn (moves toward rank `1`; captures diagonally forward)
- `KW` / `KB` — Kings' Army Royals (move as orthodox king; both belong to Kings' Army)

All pieces move and capture as their orthodox counterparts. Kings and Queens can be captured directly like normal pieces (no check/checkmate blocking).

### Pawn promotion

- White Pawns (`WP`) reach rank `8` and promote **only to `WN` (White Knight)**.
- Black Pawns (`BP`) reach rank `1` and promote **only to `BR` (Black Rook)**.
- Promotion is forced (no choice dialog).

### Enraged King (Kings' Army buff)

Activates when either King (`KW` or `KB`) is captured by Queens' Army (`state.enragedKingActive` becomes `true`). The server emits `modifier_triggered` with `type: "ENRAGED_KING"` and `side: "KINGS_ARMY"`.

- The **surviving King** in Kings' Army becomes Enraged and moves/captures like an orthodox Queen (unlimited orthogonal and diagonal range).

### Heartbroken Queen (Queens' Army nerf)

Activates when either Queen (`QW` or `QB`) is captured by Kings' Army (`state.heartbrokenQueenActive` becomes `true`). The server emits `modifier_triggered` with `type: "HEARTBROKEN_QUEEN"` and `side: "QUEENS_ARMY"`.

- The **surviving Queen** in Queens' Army becomes Heartbroken and moves/captures at **half her usual range** — a maximum of **3 squares** in any orthogonal or diagonal direction.

### Victory conditions

A player wins by capturing **both opposing royals** (both `KW` + `KB` for Queens' Army, or both `QW` + `QB` for Kings' Army). The game ends immediately when both opposing royals have been captured.

- **Full Victory (`FULL_VICTORY`):** Win after capturing both opposing royals while both of your own royals are still alive.
- **Half Victory (`HALF_VICTORY`):** Win after capturing both opposing royals even though you lost one of your own royals earlier in the game.
- **Defeat:** Your opponent captures both of your royals.

### Online multiplayer flow

- **Create Private Match:** Generates a 4-character room code (e.g. `QK7M`) and invite link.
- **Join Match:** Enter the 4-character code or open the invite link.
- **Random side assignment:** When the second player joins, the server randomly assigns one player to `QUEENS_ARMY` (White) and the other to `KINGS_ARMY` (Black).
- **Rematch:** Both players click Rematch to reset the board and randomly re-assign sides.
- **Return to Home:** Leaves the room and returns to the lobby.
- If a player disconnects or leaves, the remaining player is notified and can return to the lobby.

The authoritative move, modifier, and status logic is in `shared/engine.js`.

## Tech stack

- **Frontend:** React, Vite, Tailwind CSS, Socket.IO Client
- **Backend:** Node.js, Express, Socket.IO
- **Game Engine:** Pure ESM module (`shared/engine.js`) with Node built-in tests (`node --test`)
- **Hosting:** Render.com

## Local development

Use two CMD windows from the repository root.

Window 1 — server:

```cmd
cd server
npm install
node index.js
```

Window 2 — client:

```cmd
cd client
npm install
npm run dev
```

Open the Vite URL printed by the client window (`http://localhost:5173`). Use two browser tabs to test a full game.

Run engine tests from the repo root:

```cmd
node --test
```

## Render deploy

1. Go to https://dashboard.render.com → **New +** → **Blueprint**.
2. Connect GitHub → select repo `yuri-yaoi-chess`.
3. Render reads `render.yaml` → click **Apply**.
4. Wait 2–3 min for the build log to show success.
5. Copy the `https://<service>.onrender.com` URL.
6. Test: open in two tabs → create room in tab 1 → copy link → join in tab 2 → play a few moves.

### Fallback manual deploy

If Blueprint fails: **New Web Service** → Root Directory empty → Build Command `npm run install:all && npm run build` → Start Command `npm start` → Env `NODE_ENV=production`.

## Post-deploy checklist

1. Production URL loads the React client.
2. Tab 1 creates a room and returns a 4-character room code.
3. Tab 2 joins the same room and both tabs receive `game_start` with opposite sides.
4. Moves update both tabs via `game_state`; Enraged King / Heartbroken Queen trigger at 1 captured royal.
5. `/socket.io/*` works and refreshing non-socket routes falls back to `index.html`.

## To Do

1. Pre moves - Pawns cant capture diagonally in it
2. Accounts and their ratings
3. Drag and Drop
4. Play with a random player
5. A chess bot for single player
6. Complete the animations for everything and then add some more lore
7. move coordinates and history

## License

MIT — see `LICENSE`.
