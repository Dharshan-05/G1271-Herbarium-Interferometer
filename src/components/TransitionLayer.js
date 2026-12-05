/**
 * Subtle holographic transition overlay triggered cleanly on screen changes.
 */
export class TransitionLayer {
  constructor(eventBus, store) {
    this.store = store;
    this.el = document.createElement('div');
    this.el.className = 'transition-layer';
    this.el.setAttribute('aria-hidden', 'true');
    document.body.appendChild(this.el);

    this.unsub = eventBus.on('scene:navigated', () => this.pulse());
  }

  pulse() {
    if (this.store.get().settings.reducedMotion) return;
    this.el.classList.add('is-active');
    window.setTimeout(() => {
      this.el.classList.remove('is-active');
    }, 150);
  }

  destroy() {
    this.unsub();
    this.el.remove();
  }
}
