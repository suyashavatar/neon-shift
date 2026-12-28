# NEON SHIFT — verification record

## Completed checks

| Check | Result |
| --- | --- |
| `npm test` | 20 unit tests passed |
| `npm run test:e2e` | 20 Chromium browser tests passed |
| Browser suite using `PLAYWRIGHT_CHANNEL=msedge` | 20 Edge browser tests passed |
| `npm run test:production` | Release built; 2 production browser tests passed |
| Dependency installation/audit | 0 reported vulnerabilities |
| Root production preview | Canvas and menu rendered; no console errors observed |

Production tests serve the actual `dist/` output under
`/arcade/neon-shift/`, not Vite's source modules.

### Coverage

- WASD movement, arrow movement after restart, normalized input.
- Arena boundaries and consistent 30/60 FPS simulation clocks.
- Orb pickup/scoring, hazard warnings and activation, collision/death.
- All phase labels, advance warning, actual inverted movement, speed ramp,
  slower Drift acceleration, transition protection.
- Shield absorption, actual Magnet attraction/collection, Pulse clearing/cooldown.
- Pause, protected countdown resume, focus/visibility loss, resize.
- All settings controls, instructions, navigation and completed-run restart.
- Best score and preferences across refresh; corrupt and blocked storage.
- Touch joystick, simultaneous two-finger movement/Pulse, cancellation.
- Small portrait, landscape, and compact desktop layouts.
- Bounded particle/audio/hazard pools.
- Twelve completed-run/restart cycles with stable non-pooled scene object counts
  and three collision handlers after queue registration.
- Five minutes of actual simulation steps through all four phases, checking
  bounded pools and valid arena positions. Protection is enabled for this soak:
  it tests stability, not fairness or a human's ability to survive five minutes.
- Real production gameplay/UI, persisted preferences, relative nested assets,
  no external requests, and no production `window.__NEON__` inspection bridge.

## Issues resolved during implementation

- Updated build chunk configuration for Vite 8's Rolldown backend.
- Added height-aware desktop sizing and compact rails to keep the arena/HUD
  visible in short desktop windows.
- Unified gameplay rules and Arcade Physics on one bounded fixed-step clock.
- Reset input on pause, focus loss, pointer cancellation and orientation changes.
- Added complete scene/pool recreation checks for restarts.
- Distinguished queued Phaser colliders from registered colliders in tests.
- Excluded legitimate pooled collectible/hazard objects from static-object leak
  assertions.
- Isolated production test output and its preview port from normal development.
- Supported Vite's separate preview test mount while a normal preview is open.

## Not yet certified

- Physical iOS/Android devices, Firefox and Safari.
- Hardware listening/mixing and low-end-device frame-rate profiling.
- Heap retention over hours of play.
- CrazyGames/Poki submission and SDK compliance.
- A formal proof that every possible future trajectory remains escapable.

Spawn fairness uses conservative separation, warnings, hazard caps, authored
patterns and a bounded reachability check. Additional human balance testing,
particularly during Inversion and Drift, remains necessary before publication.
