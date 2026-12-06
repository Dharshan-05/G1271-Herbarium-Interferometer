/**
 * Subtle holographic screen transition flash on scene navigation.
 */
export class TransitionLayer {
  constructor(eventBus, store) {
    this.eventBus = eventBus;
    this.store = store;
    this.el = document.createElement('div');
    this.el.setAttribute('aria-hidden', 'true');
    Object.assign(this.el.style, {
      position: 'fixed',
      inset: '0',
      pointerEvents: 'none',
      zIndex: '50',
      background: 'radial-gradient(circle at center, rgba(41, 242, 255, 0.14), rgba(3, 7, 17, 0.4))',
      opacity: '0',
      transition: 'opacity 180ms ease'
    });
    document.body.appendChild(this.el);

    this.eventBus.on('scene:changed', () => {
      if (this.store.get().settings.reducedMotion) return;
      this.el.style.opacity = '1';
      requestAnimationFrame(() => {
        setTimeout(() => {
          this.el.style.opacity = '0';
        }, 60);
      });
    });
  }
}
