import { colourToChannels, normalizeColour } from "../../backgrounds/colours";
import { normalizeGradient } from "../../backgrounds/gradients";
import type { SettingsStore, SettingsValues } from "../../contracts/preferences";
import { GAME_IDS } from "../../games/gameCatalog";
import {
  addedQuietTime,
  createQuietTimeId,
  MAX_QUIET_TIMES,
  nextQuietTimeDays,
  stepHour,
} from "../../screensaver/quietTime";
import { SCREENSAVER_PANELS } from "../../screensaver/screensaverSettings";
import { DEFAULT_SETTINGS } from "../../services/preferences/defaults";
import type { MutableStore } from "../../shared/state/createStore";
import type { SettingsActions, SettingsServices, ViewState } from "../types";

import { adjustDraftColour, draftBackground } from "./colourPicker";

export const createSettingsActions = (
  settings: SettingsStore,
  services: SettingsServices,
  view: MutableStore<ViewState>,
  transaction: (action: () => void) => void,
): SettingsActions => {
  const commit = (patch: Partial<SettingsValues>, after?: () => void) =>
    transaction(() => {
      settings.update(patch);
      after?.();
    });
  return {
    openColourPicker() {
      const hex = normalizeColour(settings.getSnapshot().customColour);
      transaction(() =>
        view.set({
          ...view.getSnapshot(),
          colourPicker: { kind: "solid", colour: colourToChannels(hex) },
        }),
      );
    },
    openGradientPicker() {
      const gradient = normalizeGradient(settings.getSnapshot().customGradient);
      transaction(() =>
        view.set({
          ...view.getSnapshot(),
          colourPicker: {
            kind: "gradient",
            colours: [colourToChannels(gradient.start), colourToChannels(gradient.end)],
            activeStop: 0,
            angle: gradient.angle,
          },
        }),
      );
    },
    setGradientStop(stop) {
      const current = view.getSnapshot();
      const draft = current.colourPicker;
      if (draft?.kind === "gradient") {
        transaction(() => view.set({ ...current, colourPicker: { ...draft, activeStop: stop } }));
      }
    },
    adjustGradientAngle(direction) {
      const current = view.getSnapshot();
      const draft = current.colourPicker;
      if (draft?.kind === "gradient") {
        const angle = (((draft.angle + direction) % 360) + 360) % 360;
        transaction(() => view.set({ ...current, colourPicker: { ...draft, angle } }));
      }
    },
    adjustColour(channel, direction) {
      const current = view.getSnapshot();
      const colour = current.colourPicker;
      if (colour) {
        transaction(() => view.set({ ...current, colourPicker: adjustDraftColour(colour, channel, direction) }));
      }
    },
    closeColourPicker(apply) {
      const colour = view.getSnapshot().colourPicker;
      if (!colour) {
        return;
      }
      transaction(() => {
        if (apply) {
          const preview = draftBackground(colour);
          const patch: Partial<SettingsValues> =
            preview.kind === "solid"
              ? { background: "custom", customColour: preview.colour, weatherPhoto: false }
              : { background: "custom-gradient", customGradient: preview.gradient, weatherPhoto: false };
          commit(patch, () => {
            services.applyBackground();
          });
        }
        view.set({ ...view.getSnapshot(), colourPicker: null });
      });
    },
    addQuietTime() {
      const current = settings.getSnapshot().quietTimes;
      if (current.length >= MAX_QUIET_TIMES) {
        return;
      }
      const id = createQuietTimeId(
        Date.now(),
        current.map((rule) => rule.id),
      );
      commit({ quietTimes: [...current, addedQuietTime(id)] });
    },
    cycleQuietTimeDays(id) {
      commit({
        quietTimes: settings
          .getSnapshot()
          .quietTimes.map((rule) => (rule.id === id ? { ...rule, days: nextQuietTimeDays(rule.days) } : rule)),
      });
    },
    removeQuietTime(id) {
      commit({ quietTimes: settings.getSnapshot().quietTimes.filter((rule) => rule.id !== id) });
    },
    setQuietTimeEnabled(id, enabled) {
      commit({
        quietTimes: settings.getSnapshot().quietTimes.map((rule) => (rule.id === id ? { ...rule, enabled } : rule)),
      });
    },
    stepQuietTimeHour(id, edge, direction) {
      const steps = Math.trunc(direction);
      if (steps === 0) {
        return;
      }
      commit({
        quietTimes: settings.getSnapshot().quietTimes.map((rule) => {
          if (rule.id !== id) {
            return rule;
          }
          const hour = stepHour(edge === "startHour" ? rule.startHour : rule.endHour, steps);
          if (edge === "startHour") {
            return { ...rule, startHour: hour };
          }
          return { ...rule, endHour: hour };
        }),
      });
    },
    setTheme: (theme) => commit({ theme }),
    setPerformanceMode: (performanceMode) => commit({ performanceMode }, services.applyBackground),
    setWeatherPhoto: (weatherPhoto) => commit({ weatherPhoto }, services.applyBackground),
    setScreensaverIdleMinutes: (screensaverIdleMinutes) => commit({ screensaverIdleMinutes }),
    setScreensaverPanel(panel, enabled) {
      const snapshot = settings.getSnapshot();
      const chosen = snapshot.screensaverPanels;
      const screensaverPanels = SCREENSAVER_PANELS.filter((id) => (id === panel ? enabled : chosen.includes(id)));
      if (panel === "games" && enabled && snapshot.screensaverGames.length === 0) {
        commit({ screensaverGames: [...GAME_IDS], screensaverPanels });
        return;
      }
      commit({ screensaverPanels });
    },
    setScreensaverGame(id, enabled) {
      if (!GAME_IDS.includes(id)) {
        return;
      }
      const snapshot = settings.getSnapshot();
      const screensaverGames = GAME_IDS.filter((gameId) =>
        gameId === id ? enabled : snapshot.screensaverGames.includes(gameId),
      );
      const chosen = snapshot.screensaverPanels;
      if (screensaverGames.length === 0) {
        commit({ screensaverGames, screensaverPanels: chosen.filter((panel) => panel !== "games") });
        return;
      }
      if (enabled && !chosen.includes("games")) {
        commit({
          screensaverGames,
          screensaverPanels: SCREENSAVER_PANELS.filter((panel) => panel === "games" || chosen.includes(panel)),
        });
        return;
      }
      commit({ screensaverGames });
    },
    setContinueWatching: (continueWatching) => commit({ continueWatching }),
    setContinueWatchingHeadingVisible: (showContinueWatchingHeading) => commit({ showContinueWatchingHeading }),
    toggleContinueApp(id) {
      const selected = settings.getSnapshot().continueWatchingApps;
      commit({
        continueWatchingApps: selected.includes(id) ? selected.filter((app) => app !== id) : [...selected, id],
      });
    },
    setBackground: (background) => commit({ background, weatherPhoto: false }, services.applyBackground),
    setWeatherVisible: (showWeather) => commit({ showWeather }),
    setLocationVisible: (weatherShowLocation) => commit({ weatherShowLocation }),
    setCalendarEnabled: (id, enabled) =>
      commit({
        calendars: settings
          .getSnapshot()
          .calendars.map((calendar) => (calendar.id === id ? { ...calendar, enabled } : calendar)),
      }),
    removeCalendar: (id) =>
      commit({ calendars: settings.getSnapshot().calendars.filter((calendar) => calendar.id !== id) }),
    setTempUnit: (tempUnit) => commit({ tempUnit }),
    setClockLayout: (layout) =>
      commit(
        layout === "classic" ? { clockLayout: "classic" } : { clockLayout: "custom", aeroClockStyle: layout },
        services.applyClock,
      ),
    setDateFormat: (dateFormat) => commit({ dateFormat }, services.applyClock),
    setDateVisible(showDate) {
      const { dateFormat } = settings.getSnapshot();
      commit(
        { showDate, dateFormat: showDate && dateFormat === "none" ? DEFAULT_SETTINGS.dateFormat : dateFormat },
        services.applyClock,
      );
    },
    setNumerals: (numerals) => commit({ numerals }, services.applyClock),
    setNetworkVisible: (showNetwork) => commit({ showNetwork }),
    setInputsHeadingVisible: (showInputsHeading) => commit({ showInputsHeading }),
    setLiveTvVisible: (showLiveTv) => commit({ showLiveTv }),
    setHomeCardColumns: (homeCardColumns) => commit({ homeCardColumns }, services.applyCardSize),
    setHomeAppLayout: (homeAppLayout) => commit({ homeAppLayout }, services.applyCardSize),
    setHdmiVisibility: (hideDisconnectedHdmi) => commit({ hideDisconnectedHdmi }),
    setHdmiKeepVisible: (port, keep) =>
      commit({ hdmiKeepVisible: { ...settings.getSnapshot().hdmiKeepVisible, [port]: keep } }),
    setTimeFormat: (format) =>
      commit(format === "none" ? { showTime: false } : { showTime: true, timeFormat: format }, services.applyClock),
    setTimeVisible: (showTime) => commit({ showTime }, services.applyClock),
    setTimeZone: (timeZone) => commit({ timeZone }, services.applyClock),
    setLocation: (weatherLocation) => commit({ weatherLocation }),
    setSpeed(direction) {
      const { MIN, MAX, STEP } = services.config.SPEED;
      const speed =
        Math.round(Math.max(MIN, Math.min(MAX, settings.getSnapshot().speed + direction * STEP)) * 100) / 100;
      commit({ speed }, () => services.applySpeed(speed));
    },
    saveInputName(port, value) {
      if ((settings.getSnapshot().inputNames[port] || "") === value) {
        return;
      }
      const { [port]: previousName, ...otherNames } = settings.getSnapshot().inputNames;
      const inputNames = value ? { ...otherNames, [port]: value } : otherNames;
      commit({ inputNames });
    },
    toggleApp(id) {
      const home = settings.getSnapshot().home;
      commit({ home: home.includes(id) ? home.filter((item) => item !== id) : [...home, id] });
    },
    openStore: services.openStore,
    useSamsungHome: services.useSamsungHome,
  };
};
