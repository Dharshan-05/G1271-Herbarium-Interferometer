/**
 * Lightweight decoupled event bus for communication between physics simulation,
 * UI screens, audio synthesizer, particle effects, and persistence systems.
 */

export class EventBus {
  constructor() {
    /** @type {Map<string, Set<Function>>} */
    this.listeners = new Map();
  }

  /**
   * Subscribe to an event channel.
   * @param {string} event
   * @param {Function} handler
   * @returns {() => void} Unsubscribe callback
   */
  on(event, handler) {
    if (!this.listeners.has(event)) {
      this.listeners.set(event, new Set());
    }
    const set = this.listeners.get(event);
    set.add(handler);
    return () => this.off(event, handler);
  }

  /**
   * Subscribe to an event channel for a single emission.
   * @param {string} event
   * @param {Function} handler
   * @returns {() => void}
   */
  once(event, handler) {
    const wrapper = (payload) => {
      this.off(event, wrapper);
      handler(payload);
    };
    return this.on(event, wrapper);
  }

  /**
   * Remove a specific listener from an event channel.
   * @param {string} event
   * @param {Function} handler
   */
  off(event, handler) {
    const set = this.listeners.get(event);
    if (!set) return;
    set.delete(handler);
    if (set.size === 0) {
      this.listeners.delete(event);
    }
  }

  /**
   * Emit an event with an optional payload.
   * @param {string} event
   * @param {*} [payload]
   */
  emit(event, payload) {
    const set = this.listeners.get(event);
    if (!set) return;
    for (const handler of [...set]) {
      handler(payload);
    }
  }

  /**
   * Clear all registered event listeners.
   */
  clear() {
    this.listeners.clear();
  }
}
