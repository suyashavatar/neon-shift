import { clamp } from '../utils/math.js';

export class TouchControls {
  constructor(app) {
    this.app = app;
    this.element = document.querySelector('#joystick');
    this.stick = document.querySelector('#stick');
    this.pointer = null;
    this.abort = new AbortController();
    const options = { signal: this.abort.signal };
    this.element.addEventListener('pointerdown', (event) => {
      if (this.pointer !== null || app.state !== 'playing') return;
      event.preventDefault();
      this.pointer = event.pointerId;
      this.element.setPointerCapture(event.pointerId);
      this.move(event);
    }, options);
    this.element.addEventListener('pointermove', (event) => this.move(event), options);
    for (const name of ['pointerup', 'pointercancel', 'lostpointercapture']) {
      this.element.addEventListener(name, (event) => { if (event.pointerId === this.pointer) this.clear(); }, options);
    }
    document.querySelector('#pulse-button').addEventListener('pointerdown', (event) => {
      event.preventDefault();
      app.pulse();
    }, options);
    document.querySelector('#pulse-button').addEventListener('click', () => app.pulse(), options);
    app.input.onClear = () => this.clear();
    // A touch-capable laptop still defaults to keyboard/mouse. Activate the
    // mobile layout for a coarse primary pointer or an actual touch gesture.
    document.body.classList.toggle('touch', window.matchMedia('(pointer: coarse)').matches);
    window.addEventListener('pointerdown', (event) => {
      if (event.pointerType !== 'touch' || document.body.classList.contains('touch')) return;
      document.body.classList.add('touch');
      app.pause();
      app.game?.scale.refresh();
    }, { ...options, capture: true });
  }
  move(event) {
    if (event.pointerId !== this.pointer) return;
    const rect = this.element.getBoundingClientRect();
    let x = (event.clientX - rect.left - rect.width / 2) / 32;
    let y = (event.clientY - rect.top - rect.height / 2) / 32;
    const length = Math.hypot(x, y);
    if (length > 1) { x /= length; y /= length; }
    if (length < 0.15) { x = 0; y = 0; }
    this.app.input.touch.x = clamp(x, -1, 1);
    this.app.input.touch.y = clamp(y, -1, 1);
    this.stick.style.transform = `translate(${x * 29}px, ${y * 29}px)`;
  }
  clear() {
    if (this.pointer !== null && this.element.hasPointerCapture(this.pointer)) this.element.releasePointerCapture(this.pointer);
    this.pointer = null;
    this.app.input.touch.x = 0;
    this.app.input.touch.y = 0;
    this.stick.style.transform = '';
  }
  destroy() { this.clear(); this.abort.abort(); }
}
