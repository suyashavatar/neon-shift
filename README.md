# NEON SHIFT

A playable, original HTML5 arcade survival game built with **Phaser 3,
JavaScript, Vite, HTML and CSS**. No accounts, backend, advertising SDK,
analytics, or external assets are required.

**Play online:** https://suyashavatar.github.io/neon-shift/

**Source:** https://github.com/suyashavatar/neon-shift

## Start locally

Use Node.js 24 LTS (minimum supported project version: 22.12).

```sh
npm install
npm run dev
```

Open the address Vite prints, normally `http://localhost:5173`.
On Windows PowerShell, use `npm.cmd` / `npx.cmd` if execution policy blocks
the `npm.ps1` wrapper; no execution-policy changes are necessary.

## Production build

```sh
npm run build
npm run preview
```

The complete deployable output is **`dist/`**. Upload its contents to a static
HTML5 host. The entry point is `dist/index.html`. Keep `assets/` and `icon.svg`
alongside it, including `THIRD_PARTY_NOTICES.txt`. Assets use relative paths and support subdirectory hosting.
Serve over HTTP(S), rather than opening the HTML with `file://`.

### GitHub Pages

The workflow in `.github/workflows/deploy.yml` tests, builds, and publishes the
game when changes are pushed to `main`, or when run manually from GitHub Actions.
It uses Node.js 24, the committed lockfile, and immutable action revisions.

In the repository's **Settings → Pages**, select **GitHub Actions** as the
publishing source. The workflow uploads only `dist/`, not development files or
`node_modules/`. The game uses relative asset paths, so a project URL such as
`https://YOUR-USERNAME.github.io/neon-shift/` works without changing the Vite base.

After publication, updates are made by committing and pushing source changes to
`main`. A failed test/build prevents that version from replacing the live game.
GitHub provides static hosting and HTTPS; no always-on local server is required.

Only `dist/` is needed by a publishing platform. Do not upload `node_modules/`,
tests, development tools, or a project ZIP containing those directories.

## Play

- **WASD / arrow keys:** move; diagonal movement is normalized.
- **Touch:** joystick to move, Pulse button to activate the ability.
- **Space:** Pulse clears hazards within 175 arena units; 10-second cooldown.
- **Escape / P:** pause; resume includes a short countdown.
- **Mint orbs:** +25 points. Active survival earns +10 points per second.
- **Shield:** absorbs one hit, expires after 10 seconds, with a one-second
  post-hit grace period.
- **Magnet:** attracts nearby orbs for 8 seconds.

The fixed 720 × 720 arena scales without changing its physical geometry.
Phases cycle every 20 seconds, with a three-second advance warning:

| Phase | Effect |
| --- | --- |
| Blue / Stable | Normal movement |
| Red / Inversion | Both keyboard and joystick movement are reversed |
| Yellow / Surge | Hazard speed ramps to 135% |
| Purple / Drift | Increased inertia; release to brake |

Transitions suppress new hazards, clear nearby danger, and provide brief
visible protection. Warning rings and trajectories precede hazards.
Difficulty rises gradually and is capped; escalation pauses during phase
warnings and transition grace.

## Architecture

- `src/app/`: application flow and Phaser initialization.
- `src/scenes/`: boot, asset generation, menu background, and arena simulation.
- `src/entities/`: player entity.
- `src/systems/`: input, spawning, collisions, collectibles, power-ups, abilities,
  difficulty, phases, and pooled visual effects.
- `src/content/`: original textures, hazard patterns, phase definitions.
- `src/state/`: run data and validated settings.
- `src/ui/`: DOM menus, HUD, and touch controls.
- `src/services/`: storage, synthesized audio, browser lifecycle.
- `src/services/platform/`: standalone adapter and isolated future SDK contract.
- `src/config/`: dimensions and balance values.
- `src/utils/`: seeded randomness, geometry, bounded reachability search.

Menus use HTML/CSS over Phaser. Pause and results remain overlays on the actual
arena rather than reconstructing the last frame in a separate results scene.

Gameplay and Arcade Physics share one bounded 60 Hz simulation clock. No
wall-clock time is counted while paused. Large frame stalls pause the game.

## Automated tests

```sh
npx playwright install chromium
npm test
npm run test:e2e
npm run test:production
```

`test:production` builds the real release and runs browser checks with the Vite
preview mounted at `/arcade/neon-shift/`. It verifies relative assets, functional
gameplay/UI, persisted preferences, no runtime inspection hook, and no external
requests. Production output remains in `dist/`.

Tests can use installed Edge instead of the downloaded Chromium:

```powershell
$env:PLAYWRIGHT_CHANNEL = 'msedge'
npm.cmd run test:e2e
```

The development browser suite covers movement, collisions, collection, phases,
abilities, audio graph activation, persistence, resize, focus loss, multitouch,
portrait/landscape controls, pool caps, a five-minute simulated stability soak,
and twelve completed-run/restart cycles.

The stability soak intentionally grants protection; it is **not** evidence
that arbitrary player movement can always survive. Spawn safety is tested
separately using conservative candidate checks and a short-horizon space-time
search. This is not a formal guarantee for every possible future trajectory.

Tests use a development-only `window.__NEON__` inspection bridge. A normal
production build removes it.

## Manual desktop checks

1. Start a run; test WASD and arrows, including diagonals and boundaries.
2. Collect orbs, Shield, and Magnet. Use Pulse and check its cooldown.
3. Survive into each phase; verify visual and audio warnings.
4. Pause and resume. Switch tabs and resize: neither should resume automatically.
5. Die, restart, and refresh; verify the best score remains.
6. Check settings, keyboard menu navigation, muted audio, reduced motion, and
   low-effects mode.

## Test on a phone or tablet

1. Run `npm run dev`; the server binds to all interfaces.
2. Put the phone and development computer on the same trusted Wi-Fi network.
3. Open the **Network** address Vite prints, using the computer's LAN IP.
   Allow the development server through the firewall for the private network
   only if necessary.
4. Test the joystick while tapping Pulse with a second finger.
5. Rotate portrait ↔ landscape, then resume explicitly.
6. Test small screens, browser toolbar changes, left-handed mode, mute,
   backgrounding/returning, and repeated runs.
7. Repeat against a production preview or HTTPS staging deployment before
   submitting to a platform.

## Saving and privacy

Only a versioned best score and settings record is written to LocalStorage,
under `neon-shift:v1`. Invalid data is ignored. If storage is blocked or full,
the game uses memory for the current session. No identifiers or gameplay events
are transmitted. Clearing site data removes the saved best.

Scores are local and editable by the device owner; they are not authoritative
online leaderboard records.

## Publishing and future SDK work

`StandaloneAdapter` intentionally performs no network operations. Future
platform adapters can implement initialization, loading completion, and
gameplay lifecycle notifications without coupling the simulation to an SDK.
Failures are isolated from standalone gameplay.

Before integrating CrazyGames or Poki:

- Review the platform's current official technical and SDK requirements.
- Verify iframe sizing, safe areas, focus, audio, hosting paths and load time.
- Preserve pause/input reset around platform interruptions.
- Add interstitials only at approved completed-run boundaries.
- Add an optional rewarded revive only with explicit user choice, approval,
  one-time reward handling, nearby hazard clearing and protected resume.
- Complete applicable privacy, consent and age-related reviews before adding
  any tracking or advertising.
- Verify title availability and review licenses; see `ASSETS.md`.

No advertisement request, tracking integration, or rewarded revive is included.

## Known validation limits

- Automated browser validation covers Chromium and installed Edge; real iOS
  Safari, Firefox, and low-end Android performance need release-device testing.
- Mobile tests are browser emulation, not physical-device certification.
- Audio graph scheduling is tested; hardware listening/mixing still needs review.
- Fairness guards use authored patterns, caps, and a 2.4-second search horizon.
  Further human balance testing remains important, particularly Inversion/Drift.
- Repeated restarts and pool bounds are tested; this is not a full heap-leak
  audit or a guarantee of 60 FPS on every device.
