/**
 * Renders transient, accessible toast notifications in #toast-root.
 */
export class ToastManager {
  /**
   * @param {HTMLElement} root
   * @param {import('../core/EventBus.js').EventBus} eventBus
   */
  constructor(root, eventBus) {
    this.root = root;
    this.eventBus = eventBus;
    this.unsub = this.eventBus.on('toast:show', (data) => this.show(data));
  }

  /**
   * Display a notification toast.
   * @param {{ title: string, message?: string, tone?: 'neon'|'cyan'|'amber'|'coral', durationMs?: number }} opts
   */
  show({ title, message = '', tone = 'neon', durationMs = 3400 }) {
    if (!this.root) return;
    while (this.root.children.length >= 3) {
      this.root.firstElementChild?.remove();
    }
    const item = document.createElement('div');
    item.className = 'toast-item';
    const borderColors = {
      neon: 'var(--accent-neon)',
      cyan: 'var(--accent-cyan)',
      amber: 'var(--accent-amber)',
      coral: 'var(--accent-coral)'
    };
    item.style.borderColor = borderColors[tone] || borderColors.neon;

    const strong = document.createElement('strong');
    strong.textContent = title;
    item.appendChild(strong);

    if (message) {
      const span = document.createElement('span');
      span.className = 'muted-copy';
      span.style.fontSize = '0.82rem';
      span.textContent = message;
      item.appendChild(span);
    }

    this.root.appendChild(item);
    window.setTimeout(() => {
      item.remove();
    }, durationMs);
  }

  destroy() {
    this.unsub();
  }
}
