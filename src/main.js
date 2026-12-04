import './styles/reset.css';
import './styles/tokens.css';
import './styles/typography.css';
import './styles/surfaces.css';
import './styles/controls.css';
import './styles/screens.css';
import './styles/responsive.css';

import { SCREENS } from './config/constants.js';
import { EventBus } from './core/EventBus.js';
import { StateStore } from './core/StateStore.js';
import { SceneManager } from './core/SceneManager.js';

/**
 * Bootstrap application singletons and mount the initial laboratory shell.
 */
function bootstrap() {
  const eventBus = new EventBus();
  const store = new StateStore(eventBus);
  const screenRoot = document.getElementById('screen-root');
  const overlayRoot = document.getElementById('overlay-root');
  const sceneManager = new SceneManager(eventBus, store, screenRoot, overlayRoot);

  // Temporary placeholder screen until Phase 3 mounts full screens
  sceneManager.registerScreen(SCREENS.MAIN_MENU, {
    mount(root) {
      root.innerHTML = `<section class="panel-glass" style="margin:auto;padding:2rem;text-align:center;">
        <h1>G1271 – Herbarium Interferometer</h1>
        <p>Laboratory core initialized.</p>
      </section>`;
    },
    unmount() {}
  });

  sceneManager.navigate(SCREENS.MAIN_MENU);
}

bootstrap();
