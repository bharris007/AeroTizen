import type { AppsService } from "../../contracts/apps";
import type { BackgroundBridge, BackgroundPreview } from "../../contracts/backgrounds";
import type { ChristmasControls } from "../../contracts/christmas";
import type { ContinueWatchingService } from "../../contracts/continueWatching";
import type { LauncherStartup, UiDiagnostics } from "../../contracts/diagnostics";
import type { EagleControls } from "../../contracts/eagle";
import type { FamilyCalendarService } from "../../contracts/familyCalendar";
import type { FamilyForecastService } from "../../contracts/familyForecast";
import type { FireplaceControls } from "../../contracts/fireplace";
import type { HomeWatcherService } from "../../contracts/homeWatcher";
import type { InputsService } from "../../contracts/inputs";
import type { ClockService, HomeBridge, LauncherConfig, SettingsBridge } from "../../contracts/launcher";
import type { NativeNavigation, NativeNavigationCommands } from "../../contracts/nativeNavigation";
import type { PlatformOverrides } from "../../contracts/platformOverrides";
import type { SettingsService } from "../../contracts/preferences";
import type { RadarMapService } from "../../contracts/radarMap";
import type { ScoutsBridge } from "../../contracts/scouts";
import type { NetworkService, WeatherService } from "../../contracts/status";
import type { TrailerControls } from "../../contracts/trailer";
import type { Translate } from "../../shared/i18n/createTranslations";

import type { AppsTizen } from "./createAppsPlatform";
import type { HomeWatcherTizen } from "./createHomeWatcherPlatform";
import type { InputsTizen } from "./createInputsPlatform";
import type { NativeNavigationTizen } from "./createNativeNavigation";
import type { StremioTizen } from "./createStremioContinueWatchingProvider";

// Shared runtime used by app composition and the Tizen adapters.
export interface LauncherRuntime {
  applyBackground(): void;
  apps: AppsService;
  clock: ClockService;
  config: LauncherConfig;
  continueWatching: ContinueWatchingService;
  familyCalendar: FamilyCalendarService;
  familyForecast: FamilyForecastService;
  hideToast(): void;
  homeScreen?: HomeBridge;
  homewatch: HomeWatcherService & Partial<NativeNavigationCommands>;
  inputs: InputsService;
  nativeNavigation: NativeNavigation;
  network: NetworkService;
  platforms?: PlatformOverrides;
  radarMap: RadarMapService;
  settings: SettingsService;
  settingsUi?: SettingsBridge;
  tizen?: (AppsTizen & HomeWatcherTizen & InputsTizen & StremioTizen & NativeNavigationTizen) | null;
  toast(message: string): void;
  translate: Translate;
  weather: WeatherService;
}

export interface LauncherPlatform {
  backgrounds: BackgroundBridge;
  previewBackground(preview: BackgroundPreview | null): void;
}

declare global {
  interface Window {
    AeroBuildInfo?: Record<string, unknown>;
    AeroDiagnostics: UiDiagnostics;
    AeroStartup: LauncherStartup;
    AeroTizen: LauncherRuntime;
    Backgrounds: LauncherPlatform["backgrounds"];
    Christmas?: ChristmasControls;
    Eagle?: EagleControls;
    Fireplace?: FireplaceControls;
    Scouts?: ScoutsBridge;
    Trailer?: TrailerControls;
  }
}
