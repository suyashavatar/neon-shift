import { normalize } from '../utils/math.js';

const MOVEMENT = new Set(['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowLeft', 'ArrowDown', 'ArrowRight']);
export class InputManager {
  constructor(app) {
    this.app = app;
    this.keys = new Set();
    this.touch = { x: 0, y: 0 };
    this.abort = new AbortController();
    const options = { signal: this.abort.signal };
    window.addEventListener('keydown', (event) => {
      if (event.code === 'Escape' && !event.repeat) {
        event.preventDefault();
        app.togglePause();
        return;
      }
      if (/INPUT|SELECT|TEXTAREA/.test(event.target.tagName)) return;
      if (MOVEMENT.has(event.code) && app.state === 'playing') {
        event.preventDefault();
        this.keys.add(event.code);
      }
      if (event.repeat) return;
      if (event.code === 'KeyP') app.togglePause();
      if (event.code === 'Space' && app.state === 'playing') { event.preventDefault(); app.pulse(); }
    }, options);
    window.addEventListener('keyup', (event) => this.keys.delete(event.code), options);
    window.addEventListener('blur', () => this.clear(), options);
  }
  vector() {
    if (this.app.state !== 'playing') return { x: 0, y: 0 };
    const has = (a, b) => this.keys.has(a) || this.keys.has(b);
    const x = Number(has('KeyD', 'ArrowRight')) - Number(has('KeyA', 'ArrowLeft'));
    const y = Number(has('KeyS', 'ArrowDown')) - Number(has('KeyW', 'ArrowUp'));
    return x || y ? normalize(x, y) : normalize(this.touch.x, this.touch.y);
  }
  clear() { this.keys.clear(); this.touch.x = 0; this.touch.y = 0; this.onClear?.(); }
  destroy() { this.abort.abort(); }
}
