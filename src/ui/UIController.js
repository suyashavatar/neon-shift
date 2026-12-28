import { HUD } from './HUD.js';
import { formatTime } from '../utils/math.js';

export class UIController {
  constructor(app) {
    this.app = app;
    this.hud = new HUD();
    this.overlay = document.querySelector('#overlay');
    this.abort = new AbortController();
    document.addEventListener('click', (event) => {
      const button = event.target.closest('[data-action]');
      if (!button) return;
      event.preventDefault();
      app.action(button.dataset.action);
    }, { signal: this.abort.signal });
    this.overlay.addEventListener('keydown', (event) => {
      if (event.key !== 'Tab') return;
      const focusable = [...this.overlay.querySelectorAll('button:not(:disabled), input, select, [tabindex="0"]')];
      if (!focusable.length) return;
      const first = focusable[0], last = focusable.at(-1);
      if (event.shiftKey && document.activeElement === first) { last.focus(); event.preventDefault(); }
      else if (!event.shiftKey && document.activeElement === last) { first.focus(); event.preventDefault(); }
    }, { signal: this.abort.signal });
    this.overlay.addEventListener('change', (event) => {
      const setting = event.target.dataset.setting;
      if (!setting) return;
      app.updateSetting(setting, event.target.type === 'checkbox' ? event.target.checked : event.target.value);
    }, { signal: this.abort.signal });
  }
  show(content, style = '') {
    this.overlay.hidden = false;
    this.overlay.className = `overlay ${style}`;
    this.overlay.innerHTML = `<div class="screen">${content}</div>`;
    this.overlay.setAttribute('role', 'dialog');
    this.overlay.setAttribute('aria-modal', 'true');
    this.overlay.setAttribute('aria-label', this.app.state === 'gameover' ? 'Run results' : `${this.app.state} screen`);
    document.querySelector('#pause-button').disabled = this.app.state !== 'playing';
    document.querySelector('#pulse-button').disabled = true;
    this.overlay.querySelector('button:not(:disabled)')?.focus({ preventScroll: true });
  }
  hide() {
    this.overlay.hidden = true;
    document.querySelector('#pause-button').disabled = false;
  }
  menu() {
    this.show(`<span class="eyebrow">ENTER THE ARENA</span><h2>ONE CORE.<br /><span>ENDLESS PRESSURE.</span></h2><span class="title-rule"></span><p class="lead">Dodge the danger. Collect the energy.<br />Adapt when the arena shifts.</p><button class="primary" data-action="play">LET'S PLAY <span>→</span></button><div class="menu-links"><button data-action="help">HOW TO PLAY</button><button data-action="settings">SETTINGS</button></div><p class="micro">EASY TO START. HARD TO STOP.</p>`);
  }
  paused() {
    this.show('<span class="eyebrow">TAKE A BREATH</span><h2>CORE <span>ON HOLD.</span></h2><p>Your run is right where you left it.</p><button class="primary" data-action="resume">RESUME →</button><button class="secondary" data-action="restart">RESTART RUN</button><div class="menu-links"><button data-action="settings">SETTINGS</button><button data-action="home">MAIN MENU</button></div>', 'paused');
  }
  results(result) {
    this.show(`<span class="eyebrow">SIGNAL LOST / RUN COMPLETE</span><h2>ONE MORE <span>SHIFT?</span></h2><div class="result-score">${String(result.score).padStart(5, '0')}</div><p>${result.isBest ? '<span class="new-best">✦ NEW PERSONAL BEST</span>' : `PERSONAL BEST · ${result.best}`}</p><div class="run-stats"><div><span>SURVIVAL</span><strong>${formatTime(result.time)}</strong></div><div><span>ENERGY ORBS</span><strong>${result.orbs}</strong></div></div><button class="primary" data-action="restart">TRY AGAIN <span>↻</span></button><button class="secondary" data-action="home">MAIN MENU</button>`, 'paused');
  }
  loading() { this.show('<span class="eyebrow">INITIALIZING CORE</span><h2>NEON <span>SHIFT</span></h2><p>Charging the arena…</p>'); }
  help() {
    this.show(`<span class="eyebrow">QUICK BRIEFING</span><h2>FIND YOUR <span>FLOW.</span></h2><div class="help-list"><div><b>MOVE</b> with WASD / arrow keys, or the touch joystick.</div><div><b>COLLECT</b> mint energy orbs for +25 points. Survive for +10 points per second.</div><div><b>AVOID</b> pink shards and marked pulse zones. Rings show where danger is about to activate.</div><div><b>ADAPT</b> every 20 seconds: Blue = normal, Red = reversed controls, Yellow = faster hazards, Purple = inertia.</div><div><b>POWER UP</b> with a blue Shield (one hit, 10s) or purple Magnet (8s).</div><div><b>PULSE</b> with Space / the touch button to clear nearby danger. Recharges in 10 seconds.</div><div><b>PAUSE</b> with Escape / P. Switching tabs pauses automatically.</div></div><button class="primary" data-action="back">GOT IT <span>→</span></button>`, 'modal');
    this.overlay.querySelector('.screen').classList.add('compact');
  }
  settings() {
    const settings = this.app.settings;
    const toggle = (key, label, description) => `<label class="settings-row"><span>${label}<small>${description}</small></span><input type="checkbox" data-setting="${key}" ${settings[key] ? 'checked' : ''} /></label>`;
    this.show(`<span class="eyebrow">MAKE IT YOURS</span><h2>CORE <span>SETTINGS.</span></h2>${toggle('sound', 'Sound', 'Master sound on / off')}${toggle('music', 'Background music', 'Original ambient sequence')}${toggle('reducedMotion', 'Reduced motion', 'Less motion, trails, and screen shake')}${toggle('leftHanded', 'Left-handed touch', 'Swap movement and Pulse controls')}<label class="settings-row"><span>Visual effects<small>Lower detail for slower devices</small></span><select data-setting="quality" aria-label="Visual effects"><option value="high" ${settings.quality === 'high' ? 'selected' : ''}>High</option><option value="low" ${settings.quality === 'low' ? 'selected' : ''}>Low</option></select></label><p class="settings-note">${this.app.storage.available ? 'Settings are stored only on this device.' : 'Storage unavailable: settings last for this session only.'}<br />No accounts. No tracking. Just the next run.</p><button class="primary" data-action="back">DONE <span>→</span></button>`, 'modal');
    this.overlay.querySelector('.screen').classList.add('compact');
  }
  countdown(value) {
    this.show(`<span class="eyebrow">RECONNECTING CORE</span><div class="countdown-number">${value}</div><p>Get ready.</p>`, 'countdown');
  }
  syncSettings() {
    const settings = this.app.settings;
    document.body.classList.toggle('left-handed', settings.leftHanded);
    document.body.classList.toggle('reduced-motion', settings.reducedMotion);
    document.body.classList.toggle('low-effects', settings.quality === 'low');
    document.querySelector('#touch-controls').classList.toggle('left-handed', settings.leftHanded);
    const sound = document.querySelector('[data-action="sound"]');
    sound.textContent = settings.sound ? '♫' : '♪̸';
    sound.setAttribute('aria-pressed', String(settings.sound));
    sound.setAttribute('aria-label', settings.sound ? 'Mute sound' : 'Enable sound');
    const checkbox = this.overlay.querySelector('[data-setting="sound"]');
    if (checkbox) checkbox.checked = settings.sound;
  }
  destroy() { this.abort.abort(); }
}
