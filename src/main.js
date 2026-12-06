import './styles/reset.css';
import './styles/tokens.css';
import './styles/typography.css';
import './styles/surfaces.css';
import './styles/controls.css';
import './styles/screens.css';
import './styles/responsive.css';

import { GRAPHICS_QUALITY, OVERLAYS, SCREENS } from './config/constants.js';
import { EventBus } from './core/EventBus.js';
import { StateStore } from './core/StateStore.js';
import { SceneManager } from './core/SceneManager.js';
import { BotanicalBackdrop } from './ui/BotanicalBackdrop.js';
import { ToastManager } from './ui/ToastManager.js';
import { AudioEngine } from './audio/AudioEngine.js';
import { LabAmbience } from './audio/LabAmbience.js';
import { SoundEffects } from './audio/SoundEffects.js';
import { ParticleSystem } from './fx/ParticleSystem.js';
import { SaveSystem } from './persistence/SaveSystem.js';
import { ProgressionManager } from './progression/ProgressionManager.js';
import { AchievementSystem } from './progression/AchievementSystem.js';

import { TransitionLayer } from './components/TransitionLayer.js';
import { MainMenuScreen } from './screens/MainMenuScreen.js';
import { LevelSelectScreen } from './screens/LevelSelectScreen.js';
import { ChamberIntroScreen } from './screens/ChamberIntroScreen.js';
import { GameplayScreen } from './screens/GameplayScreen.js';
import { CampaignCompleteScreen } from './screens/CampaignCompleteScreen.js';
import { SettingsScreen } from './screens/SettingsScreen.js';
import { AchievementsScreen } from './screens/AchievementsScreen.js';
import { HowToPlayScreen } from './screens/HowToPlayScreen.js';
import { PauseOverlay } from './screens/PauseOverlay.js';
import { LevelCompleteOverlay } from './screens/LevelCompleteOverlay.js';
import { GameOverOverlay } from './screens/GameOverOverlay.js';
import { ResetConfirmOverlay } from './screens/ResetConfirmOverlay.js';

function applyDisplayPreferences(settings) {
  document.body.classList.toggle('reduced-motion', Boolean(settings.reducedMotion));
  document.body.classList.toggle('gfx-low', settings.graphicsQuality === GRAPHICS_QUALITY.LOW);
}

/**
 * Bootstrap application singletons, register all screens and modals,
 * and mount the laboratory shell.
 */
function bootstrap() {
  const eventBus = new EventBus();
  const store = new StateStore(eventBus);
  const saveSystem = new SaveSystem();
  const saved = saveSystem.load();
  store.updateSettings(saved.settings);
  store.setProgress(saved.progress);

  new ProgressionManager(store, eventBus, saveSystem);
  new AchievementSystem(store, eventBus, saveSystem);

  const screenRoot = document.getElementById('screen-root');
  const overlayRoot = document.getElementById('overlay-root');
  const toastRoot = document.getElementById('toast-root');
  const bgCanvas = document.getElementById('bg-lab-canvas');

  const sceneManager = new SceneManager(eventBus, store, screenRoot, overlayRoot);
  const backdrop = new BotanicalBackdrop(bgCanvas, store);
  const audioEngine = new AudioEngine(store, eventBus);
  new LabAmbience(audioEngine, eventBus);
  new SoundEffects(audioEngine, eventBus);
  const particleSystem = new ParticleSystem(eventBus, store);
  new TransitionLayer(eventBus, store);
  new ToastManager(toastRoot, eventBus);

  const deps = { sceneManager, store, eventBus, particles: particleSystem };

  sceneManager.registerScreen(SCREENS.MAIN_MENU, new MainMenuScreen(deps));
  sceneManager.registerScreen(SCREENS.LEVEL_SELECT, new LevelSelectScreen(deps));
  sceneManager.registerScreen(SCREENS.CHAMBER_INTRO, new ChamberIntroScreen(deps));
  sceneManager.registerScreen(SCREENS.GAMEPLAY, new GameplayScreen(deps));
  sceneManager.registerScreen(SCREENS.CAMPAIGN_COMPLETE, new CampaignCompleteScreen(deps));
  sceneManager.registerScreen(SCREENS.SETTINGS, new SettingsScreen(deps));
  sceneManager.registerScreen(SCREENS.ACHIEVEMENTS, new AchievementsScreen(deps));
  sceneManager.registerScreen(SCREENS.HOW_TO_PLAY, new HowToPlayScreen(deps));

  sceneManager.registerOverlay(OVERLAYS.PAUSE, new PauseOverlay(deps));
  sceneManager.registerOverlay(OVERLAYS.LEVEL_COMPLETE, new LevelCompleteOverlay(deps));
  sceneManager.registerOverlay(OVERLAYS.GAME_OVER, new GameOverOverlay(deps));
  sceneManager.registerOverlay(OVERLAYS.RESET_CONFIRM, new ResetConfirmOverlay(deps));

  applyDisplayPreferences(store.get().settings);
  eventBus.on('settings:changed', (settings) => {
    applyDisplayPreferences(settings);
    backdrop.resize();
  });

  backdrop.start();

  const savedProgress = store.get().progress;
  const targetScreen = savedProgress.lastScreen || SCREENS.MAIN_MENU;
  const restoredLevelId = Math.max(1, Math.min(savedProgress.unlockedLevel || 1, savedProgress.currentLevelId || 1));

  if (targetScreen === SCREENS.GAMEPLAY || targetScreen === SCREENS.CHAMBER_INTRO) {
    sceneManager.navigate(targetScreen, { levelId: restoredLevelId });
  } else if (targetScreen === SCREENS.CAMPAIGN_COMPLETE && savedProgress.campaignCompleted) {
    sceneManager.navigate(SCREENS.CAMPAIGN_COMPLETE);
  } else if (targetScreen === SCREENS.LEVEL_SELECT) {
    sceneManager.navigate(SCREENS.LEVEL_SELECT);
  } else {
    sceneManager.navigate(SCREENS.MAIN_MENU);
  }
}

bootstrap();
