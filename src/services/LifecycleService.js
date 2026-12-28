export class LifecycleService {
  constructor(app) {
    document.body.classList.toggle('embedded', window.self !== window.top);
    this.abort = new AbortController();
    const options = { signal: this.abort.signal };
    const interrupt = () => {
      app.input.clear();
      if (app.state === 'countdown') app.cancelCountdown();
      else app.pause();
    };
    document.addEventListener('visibilitychange', () => { if (document.hidden) interrupt(); }, options);
    window.addEventListener('blur', interrupt, options);
    window.addEventListener('pagehide', interrupt, options);
    window.addEventListener('resize', () => {
      interrupt();
      app.game?.scale.refresh();
    }, options);
    this.observer = new ResizeObserver(() => app.game?.scale.refresh());
    this.observer.observe(document.querySelector('#game'));
  }
  destroy() { this.abort.abort(); this.observer.disconnect(); }
}
