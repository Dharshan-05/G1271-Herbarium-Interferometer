import { OVERLAYS, SCREENS } from '../config/constants.js';

/**
 * Coordinates screen lifecycle transitions and modal overlays while ensuring
 * clean teardown of listeners and timers when switching views.
 */
export class SceneManager {
  /**
   * @param {import('./EventBus.js').EventBus} eventBus
   * @param {import('./StateStore.js').StateStore} store
   * @param {HTMLElement} screenRoot
   * @param {HTMLElement} overlayRoot
   */
  constructor(eventBus, store, screenRoot, overlayRoot) {
    this.eventBus = eventBus;
    this.store = store;
    this.screenRoot = screenRoot;
    this.overlayRoot = overlayRoot;
    this.screens = new Map();
    this.overlays = new Map();
    this.currentScreenInstance = null;
    this.currentOverlayInstance = null;
    this._previousFocus = null;
  }

  /**
   * Register a screen controller factory or instance by screen ID.
   * @param {string} screenId
   * @param {object} controller
   */
  registerScreen(screenId, controller) {
    this.screens.set(screenId, controller);
  }

  /**
   * Register an overlay modal controller by overlay ID.
   * @param {string} overlayId
   * @param {object} controller
   */
  registerOverlay(overlayId, controller) {
    this.overlays.set(overlayId, controller);
  }

  /**
   * Navigate to a primary screen, unmounting the previous screen cleanly.
   * @param {string} screenId
   * @param {object} [params]
   */
  navigate(screenId, params = {}) {
    if (!Object.values(SCREENS).includes(screenId)) {
      throw new Error(`Unknown screen ID: ${screenId}`);
    }

    this.closeOverlay();

    if (this.currentScreenInstance?.unmount) {
      this.currentScreenInstance.unmount();
    }

    this.screenRoot.innerHTML = '';
    this.store.patch({ activeScreen: screenId });

    const controller = this.screens.get(screenId);
    if (controller) {
      this.currentScreenInstance = controller;
      controller.mount(this.screenRoot, params);
    }

    this.eventBus.emit('scene:navigated', { screenId, params });
  }

  /**
   * Open a modal overlay above the active screen.
   * @param {string} overlayId
   * @param {object} [params]
   */
  openOverlay(overlayId, params = {}) {
    this.closeOverlay();
    if (overlayId === OVERLAYS.NONE) return;

    this._previousFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    this.store.patch({ activeOverlay: overlayId });
    const controller = this.overlays.get(overlayId);
    if (controller) {
      this.currentOverlayInstance = controller;
      this.overlayRoot.classList.add('is-open');
      this.overlayRoot.setAttribute('aria-hidden', 'false');
      controller.mount(this.overlayRoot, params);
      const firstFocusable = this.overlayRoot.querySelector('button, [href], input, select, [tabindex]');
      if (firstFocusable instanceof HTMLElement) {
        firstFocusable.focus();
      }
    }
    this.eventBus.emit('overlay:opened', { overlayId, params });
  }

  /**
   * Close any active modal overlay.
   */
  closeOverlay() {
    if (this.currentOverlayInstance?.unmount) {
      this.currentOverlayInstance.unmount();
    }
    this.currentOverlayInstance = null;
    this.overlayRoot.innerHTML = '';
    this.overlayRoot.classList.remove('is-open');
    this.overlayRoot.setAttribute('aria-hidden', 'true');
    if (this.store.get().activeOverlay !== OVERLAYS.NONE) {
      this.store.patch({ activeOverlay: OVERLAYS.NONE });
    }
    if (this._previousFocus && document.contains(this._previousFocus)) {
      this._previousFocus.focus();
    }
    this._previousFocus = null;
  }
}
