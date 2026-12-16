# YURI vs YAOI Chess

A two-player real-time chess variant: Queens Army (Yuri) vs Kings Army (Yaoi), with Enraged King and Heartbroken Queen modifiers.

![YURI vs YAOI Chess Screenshot](docs/screenshot.png)

## Rules

## Board layout

Coordinates: rows `a`–`h` top-to-bottom, columns `1`–`8` left-to-right (`a1` top-left, `h8` bottom-right).

- **Queens' Army (White):** `WN` White Knight, `WP` White Pawn, `QW` white-colored Queen, `QB` black-colored Queen
- **Kings' Army (Black):** `BR` Black Rook, `BP` Black Pawn, `KW` white-colored King, `KB` black-colored King

```text
  1 2 3 4 5 6 7 8
a WN WN WN QB QW WN WN WN
b WP WP WP WP WP WP WP WP
c  .  .  .  .  .  .  .  .
d  .  .  .  .  .  .  .  .
e  .  .  .  .  .  .  .  .
f  .  .  .  .  .  .  .  .
g BP BP BP BP BP BP BP BP
h BR BR BR KB KW BR BR BR

### Piece codes

- Uppercase = Kings Army: `K` king, `Q` queen, `R` rook, `B` bishop, `N` knight, `P` pawn.
- Lowercase = Queens Army: `k` king, `q` queen, `r` rook, `b` bishop, `n` knight, `p` pawn.

### Movement and promotion

Standard chess movement and capture rules apply unless a modifier below changes them.

Promotion restrictions:

- Pawns promote on reaching the last rank.
- Promotion choices are `Q/R/B/N` only for Kings Army and `q/r/b/n` only for Queens Army.
- Pawns may never promote to a king.
- Queens Army pawns may not promote to `q` while the Queens Army queen is still on the board; choose `r/b/n` instead.

### Enraged King

Kings Army modifier. Activates when `enragedKingActive` flips from `false` to `true` in the engine state. The server emits `modifier_triggered` with `type: "ENRAGED_KING"` and `side: "KINGS_ARMY"`.

While active, the Kings Army king’s legal moves are extended as implemented in `shared/engine.js`; it still may not move into check.

### Heartbroken Queen

Queens Army modifier. Activates when `heartbrokenQueenActive` flips from `false` to `true` in the engine state. The server emits `modifier_triggered` with `type: "HEARTBROKEN_QUEEN"` and `side: "QUEENS_ARMY"`.

While active, Queens Army legal moves are extended as implemented in `shared/engine.js`.

### Victory

- Full victory: checkmate. The side that delivers checkmate wins.
- Half victory: stalemate. The side that stalemates the opponent receives a half victory.
- If a player leaves or disconnects, the remaining player is notified with `opponent_left` and the room resets for a new opponent.

The authoritative move and status logic is in `shared/engine.js`.

## Local development

Use two CMD windows.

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

Open the Vite URL printed by the client window. Use two browser tabs to test a full game.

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
3. Tab 2 joins the same room and both tabs receive `game_start`.
4. A few moves update both tabs via `game_state`.
5. `/socket.io/*` still works and non-socket routes fall back to `index.html` on refresh.

## License

MIT — see `LICENSE`.