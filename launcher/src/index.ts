import version from "../version.txt?raw";

import { bindLauncherKeys } from "./app/bindLauncherKeys";
import { createLauncherApp } from "./app/createLauncherApp";
import { createLauncherInputScopes } from "./app/createLauncherInputScopes";
import { launcherRuntime as runtime } from "./app/initializeLauncherRuntime";
import { mountToast } from "./app/mountToast";
import { startLauncherBoot } from "./app/startLauncherBoot";
import type { BackgroundState } from "./backgrounds/createBackgrounds";
import { mountBackgrounds } from "./backgrounds/mountBackgrounds";
import { createChristmasKeyHandler } from "./christmas/createChristmasKeyHandler";
import { mountChristmas } from "./christmas/mountChristmas";
import type { AppsService } from "./contracts/apps";
import type { ContinueWatchingService } from "./contracts/continueWatching";
import type { FamilyCalendarService } from "./contracts/familyCalendar";
import type { FamilyForecastService } from "./contracts/familyForecast";
import type { HomeWatcherService } from "./contracts/homeWatcher";
import type { InputsService } from "./contracts/inputs";
import type { ClockService } from "./contracts/launcher";
import type { NativeNavigation } from "./contracts/nativeNavigation";
import type { SettingsService } from "./contracts/preferences";
import type { RadarMapService } from "./contracts/radarMap";
import type { NetworkService, WeatherService } from "./contracts/status";
import { createEagleKeyHandler } from "./eagle/createEagleKeyHandler";
import { mountEagle } from "./eagle/mountEagle";
import { createFireplaceKeyHandler } from "./fireplace/createFireplaceKeyHandler";
import { mountFireplace } from "./fireplace/mountFireplace";
import { createTrailerKeyHandler } from "./games/createTrailerKeyHandler";
import { mountTrailer } from "./games/mountTrailer";
import { mountHome } from "./home/index";
import { createInputPlaybackKeyHandler } from "./inputs/createInputPlaybackKeyHandler";
import { mountInputPlayback } from "./inputs/mountInputPlayback";
import { createAppsPlatform } from "./platform/tizen/createAppsPlatform";
import { createCalendarPlatform } from "./platform/tizen/createCalendarPlatform";
import { createClockPlatform } from "./platform/tizen/createClockPlatform";
import { createContinueWatchingPlatform } from "./platform/tizen/createContinueWatchingPlatform";
import { createDadTubeOverlay } from "./platform/tizen/createDadTubeOverlay";
import { createHomeWatcherPlatform } from "./platform/tizen/createHomeWatcherPlatform";
import { createInputsPlatform } from "./platform/tizen/createInputsPlatform";
import { createNativeNavigation } from "./platform/tizen/createNativeNavigation";
import { createNetworkPlatform } from "./platform/tizen/createNetworkPlatform";
import { createSamsungContinueWatchingProvider } from "./platform/tizen/createSamsungContinueWatchingProvider";
import { createStremioContinueWatchingProvider } from "./platform/tizen/createStremioContinueWatchingProvider";
import { createWeatherPlatform } from "./platform/tizen/createWeatherPlatform";
import { defaultTemperatureUnit } from "./platform/tizen/defaultTemperatureUnit";
import { createScoutsKeyHandler } from "./scouts/createScoutsControls";
import { mountScouts } from "./scouts/mountScouts";
import { createScreensaverTimings, parseScreensaverTestMode } from "./screensaver/createScreensaverControls";
import { screensaverOptions } from "./screensaver/screensaverSettings";
import { startScreensaver } from "./screensaver/startScreensaver";
import { CALENDAR_RELAY_URL } from "./services/calendar/calendarRelay";
import { createFamilyCalendar } from "./services/calendar/createFamilyCalendar";
import { createAppsService } from "./services/createAppsService";
import { createClockService } from "./services/createClockService";
import { createContinueWatchingService } from "./services/createContinueWatchingService";
import { createHomeWatcherService } from "./services/createHomeWatcherService";
import { createInputsService } from "./services/createInputsService";
import { createLauncherUpdates } from "./services/createLauncherUpdates";
import { createNetworkService } from "./services/createNetworkService";
import { createSettingsService } from "./services/createSettingsService";
import { createWeatherService } from "./services/createWeatherService";
import { createFamilyForecast } from "./services/family/createFamilyForecast";
import { FRANKLIN_TIME_ZONE, resolveFamilyLocation } from "./services/family/familyLocation";
import { createRadarMap } from "./services/radar/createRadarMap";
import { mountSettings } from "./settings/index";
import { appCatalog } from "./shared/apps/appCatalog";

const dadTubeOverlay = createDadTubeOverlay(window);

const createPlatform = <Platform>(create: () => Platform, override?: (platform: Platform) => Platform) => {
  const platform = create();
  return override?.(platform) ?? platform;
};

const backgroundHost = document.getElementById("background-root");
const home = document.getElementById("home-root");
const settingsHost = document.getElementById("settings-root");
const toastHost = document.getElementById("toast-root");
const weatherPhotoHost = document.getElementById("weather-photo-root");
const fireplaceHost = document.getElementById("fireplace-root");
const christmasHost = document.getElementById("christmas-root");
const eagleHost = document.getElementById("eagle-root");
const trailerHost = document.getElementById("trailer-root");
const scoutsHost = document.getElementById("scouts-root");
const inputPlaybackHost = document.getElementById("input-playback-root");
const screensaverHost = document.getElementById("screensaver-root");
if (
  !backgroundHost ||
  !home ||
  !settingsHost ||
  !toastHost ||
  !weatherPhotoHost ||
  !fireplaceHost ||
  !christmasHost ||
  !eagleHost ||
  !trailerHost ||
  !scoutsHost ||
  !inputPlaybackHost ||
  !screensaverHost
) {
  throw new Error("Launcher mount points are missing.");
}
const hotData = import.meta.hot
  ? (import.meta.hot.data as {
      backgrounds?: BackgroundState;
      apps?: AppsService;
      clock?: ClockService;
      continueWatching?: ContinueWatchingService;
      inputs?: InputsService;
      homewatch?: HomeWatcherService;
      nativeNavigation?: NativeNavigation;
      network?: NetworkService;
      preferences?: SettingsService;
      familyCalendar?: FamilyCalendarService;
      familyForecast?: FamilyForecastService;
      radarMap?: RadarMapService;
      stopBoot?: () => void;
      weather?: WeatherService;
    })
  : undefined;
const homewatch =
  hotData?.homewatch ||
  createHomeWatcherService({
    appId: runtime.config.APP_ID,
    catalog: appCatalog,
    now: () => Date.now(),
    platform: createHomeWatcherPlatform(window),
    timers: window,
  });
runtime.homewatch = homewatch;
const nativeNavigation =
  hotData?.nativeNavigation ||
  createPlatform(() => createNativeNavigation(window), runtime.platforms?.nativeNavigation);
runtime.nativeNavigation = nativeNavigation;
runtime.homewatch = { ...runtime.homewatch, ...nativeNavigation.commands };
nativeNavigation.start();
const clock =
  hotData?.clock ||
  createClockService({
    platform: createClockPlatform(window, () => runtime.settings?.getSnapshot().numerals ?? "latn"),
    now: () => Date.now(),
    timers: window,
  });
runtime.clock = clock;
const settings =
  hotData?.preferences ||
  createSettingsService({
    defaults: runtime.config.DEFAULTS,
    storageKey: runtime.config.STORAGE_KEY,
    storage: {
      getItem: (key) => localStorage.getItem(key),
      setItem: (key, value) => localStorage.setItem(key, value),
    },
    speedRange: runtime.config.SPEED,
    locale: {
      timeFormat: clock.defaultTimeFormat,
      tempUnit: () =>
        defaultTemperatureUnit(navigator.languages?.length ? navigator.languages : [navigator.language], Intl),
    },
  });
runtime.settings = settings;
if (!hotData?.preferences) {
  settings.load();
}
const apps =
  hotData?.apps ||
  createAppsService({
    catalog: appCatalog,
    config: runtime.config,
    navigate: (url) => dadTubeOverlay.open(url),
    platform: createPlatform(() => createAppsPlatform(window), runtime.platforms?.apps),
    storage: {
      getItem: (key) => localStorage.getItem(key),
      setItem: (key, value) => localStorage.setItem(key, value),
    },
  });
runtime.apps = apps;
const inputs =
  hotData?.inputs ||
  createInputsService({
    platform: createPlatform(() => createInputsPlatform(window), runtime.platforms?.inputs),
    settings,
    timers: window,
    translate: (key, values) => runtime.translate(key, values),
    toast: (message) => runtime.toast(message),
  });
runtime.inputs = inputs;
const network =
  hotData?.network ||
  createNetworkService({
    platform: createNetworkPlatform(window),
    settings,
    timers: window,
  });
runtime.network = network;
const weather =
  hotData?.weather ||
  createWeatherService({
    platform: createWeatherPlatform(window),
    settings,
    clock,
    storage: {
      getItem: (key) => localStorage.getItem(key),
      setItem: (key, value) => localStorage.setItem(key, value),
    },
    now: () => Date.now(),
    timers: window,
  });
runtime.weather = weather;
const familyForecast =
  hotData?.familyForecast ||
  createFamilyForecast({
    clock,
    now: () => Date.now(),
    platform: createWeatherPlatform(window),
    settings,
    timers: window,
  });
runtime.familyForecast = familyForecast;
const radarMap =
  hotData?.radarMap ||
  createRadarMap({
    platform: createWeatherPlatform(window),
    timers: window,
  });
runtime.radarMap = radarMap;
const familyCalendar =
  hotData?.familyCalendar ||
  createFamilyCalendar({
    now: () => Date.now(),
    platform: createCalendarPlatform(window),
    random: (bytes) => {
      window.crypto.getRandomValues(bytes);
    },
    relayUrl: CALENDAR_RELAY_URL,
    settings,
    storage: {
      getItem: (key) => localStorage.getItem(key),
      setItem: (key, value) => localStorage.setItem(key, value),
    },
    timeZone: () => resolveFamilyLocation(settings.getSnapshot().weatherLocation).timezone || FRANKLIN_TIME_ZONE,
    timers: window,
  });
runtime.familyCalendar = familyCalendar;
const continueWatching =
  hotData?.continueWatching ||
  runtime.continueWatching ||
  createContinueWatchingService({
    apps: runtime.apps,
    clock,
    elapsed: () => performance.now(),
    now: () => Date.now(),
    platform: createContinueWatchingPlatform(window),
    providers: [
      createStremioContinueWatchingProvider({
        catalog: appCatalog,
        runtime,
        createRequest: () => new XMLHttpRequest(),
        timers: window,
      }),
      createSamsungContinueWatchingProvider({
        catalog: appCatalog,
        runtime,
        createRequest: () => new XMLHttpRequest(),
        now: () => Date.now(),
      }),
    ],
    settings,
    timers: window,
  });
runtime.continueWatching = continueWatching;
const backgrounds = mountBackgrounds(
  backgroundHost,
  weatherPhotoHost,
  runtime,
  weather,
  hotData && hotData.backgrounds,
);
window.Backgrounds = backgrounds.bridge;
const platform = { backgrounds: backgrounds.bridge, previewBackground: backgrounds.previewBackground };
const toast = mountToast(toastHost);
const fireplace = mountFireplace(fireplaceHost, (key, values) => runtime.translate(key, values));
const previousFireplace = window.Fireplace;
window.Fireplace = fireplace.bridge;
const christmas = mountChristmas(christmasHost, (key, values) => runtime.translate(key, values));
const previousChristmas = window.Christmas;
window.Christmas = christmas.bridge;
const eagle = mountEagle(eagleHost, (key, values) => runtime.translate(key, values));
const previousEagle = window.Eagle;
window.Eagle = eagle.bridge;
const trailer = mountTrailer(trailerHost, (key, values) => runtime.translate(key, values));
const previousTrailer = window.Trailer;
window.Trailer = trailer.bridge;
const scouts = mountScouts(scoutsHost, (key, values) => runtime.translate(key, values), runtime.config.KEY);
const previousScouts = window.Scouts;
window.Scouts = scouts.bridge;
const previousCommands = {
  applyBackground: runtime.applyBackground,
  toast: runtime.toast,
  hideToast: runtime.hideToast,
};
Object.assign(runtime, toast.bridge, { applyBackground: backgrounds.apply });
const disposeInputPlayback = mountInputPlayback(inputPlaybackHost, {
  inputs,
  applyBackground: backgrounds.apply,
  suspendBackground: backgrounds.bridge.suspend,
});
const dispose = () => {
  disposeInputPlayback();
  Object.assign(runtime, previousCommands);
  window.Fireplace = previousFireplace;
  fireplace.dispose();
  window.Christmas = previousChristmas;
  christmas.dispose();
  window.Eagle = previousEagle;
  eagle.dispose();
  window.Trailer = previousTrailer;
  trailer.dispose();
  window.Scouts = previousScouts;
  scouts.dispose();
  toast.dispose();
  backgrounds.dispose();
};

let disposeApp: (() => void) | undefined;
let disposeScreensaver: (() => void) | undefined;
let unbindKeys: (() => void) | undefined;
try {
  const app = createLauncherApp(
    runtime,
    platform,
    { home, settings: settingsHost },
    { home: mountHome, settings: mountSettings },
    createLauncherUpdates(version.trim()),
    settings,
  );
  disposeApp = app.dispose;
  const inputScopes = createLauncherInputScopes({
    christmas: createChristmasKeyHandler(runtime.config.KEY, christmas.bridge),
    eagle: createEagleKeyHandler(runtime.config.KEY, eagle.bridge),
    trailer: createTrailerKeyHandler(runtime.config.KEY, trailer.bridge),
    scouts: createScoutsKeyHandler(scouts.bridge),
    fireplace: createFireplaceKeyHandler(runtime.config.KEY, fireplace.bridge),
    home: app.home,
    inputs: createInputPlaybackKeyHandler(runtime.config.KEY, inputs),
    settings: app.settings,
  });
  unbindKeys = bindLauncherKeys(document, runtime.config.KEY, inputScopes);
  // After a long quiet spell the launcher rotates through weather, calendar, countdown, one trail
  // slide per scout, radar, and the selected game posters between those screens. Quiet Time hours
  // leave Home on screen. It never starts over a video, the eagle cam, a trailer, the fireplace or another app.
  const screensaverTest = parseScreensaverTestMode(window.location.search);
  disposeScreensaver = startScreensaver({
    environment: {
      runtime,
      scouts: scouts.client,
      translate: (key, values) => runtime.translate(key, values),
      translations: app.translations,
    },
    host: screensaverHost,
    isBlocked: () =>
      document.hidden ||
      dadTubeOverlay.isOpen() ||
      eagle.bridge.isOpen() ||
      trailer.bridge.isOpen() ||
      fireplace.bridge.isOpen() ||
      inputs.getSnapshot().playback !== "idle",
    onOptionsChange: settings.subscribe,
    options: () => screensaverOptions(settings.getSnapshot(), screensaverTest.idleMs),
    scoutsSlideCount: () => scouts.client.getSnapshot().progress.youth.length,
    timings: createScreensaverTimings(screensaverTest.panelMs),
  }).dispose;
  const stopBoot = hotData?.stopBoot ?? startLauncherBoot(window, runtime, window.AeroStartup);
  if (import.meta.hot && hotData) {
    if (hotData.backgrounds) {
      runtime.applyBackground();
    }
    import.meta.hot.accept();
    import.meta.hot.prune(stopBoot);
    import.meta.hot.dispose(() => {
      hotData.backgrounds = backgrounds.getState();
      hotData.apps = apps;
      hotData.inputs = inputs;
      hotData.homewatch = homewatch;
      hotData.nativeNavigation = nativeNavigation;
      hotData.clock = clock;
      hotData.preferences = settings;
      hotData.network = network;
      hotData.familyCalendar = familyCalendar;
      hotData.familyForecast = familyForecast;
      hotData.radarMap = radarMap;
      hotData.weather = weather;
      hotData.continueWatching = continueWatching;
      hotData.stopBoot = stopBoot;
      disposeScreensaver?.();
      unbindKeys?.();
      app.dispose();
      dispose();
    });
  }
} catch (error) {
  disposeScreensaver?.();
  unbindKeys?.();
  disposeApp?.();
  dispose();
  throw error;
}
