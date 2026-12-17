import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "preact/hooks";

import type { LauncherRuntime } from "../../../platform/tizen/launcherRuntime";
import { enforceSingleRadarMap } from "../../../services/radar/enforceSingleRadarMap";
import { loadRadarImage, RADAR_LOAD_WATCHDOG_MS, releaseRadarImage } from "../../../services/radar/radarImageLoader";
import type { TimelineEntry } from "../../../services/radar/radarTimeline";
import {
  baseMapImageUrl,
  boundedRadarImageSize,
  nexradSingleImageUrl,
  RADAR_MAX_VIEWPORT_HEIGHT,
  RADAR_MAX_VIEWPORT_WIDTH,
  radarImagePlacement,
  radarMarkerPercent,
  radarOverlay,
  radarViewportBbox,
  rainViewerSingleImageUrl,
  referenceMapImageUrl,
  referenceOverlaySize,
  transportationMapImageUrl,
} from "../../../services/radar/rainViewer";
import { useStore } from "../../../shared/hooks/useStore";
import { useTranslation } from "../../../shared/i18n/useTranslation";
import text from "../../../shared/styles/text.module.css";

import styles from "./FamilyRadarMap.module.css";

const MEASURE_ATTEMPTS = 2;
const REFERENCE_LOAD_TIMEOUT_MS = 6000;

const shortPlaceName = (label: string) => {
  const comma = label.indexOf(",");
  return comma > 0 ? label.slice(0, comma).trim() : label.trim();
};

// Live-only single-image radar: 1 basemap + 1 reference overlay + 1 latest radar frame.
// The catalog refreshes every 10 minutes and the newest image is swapped in place.
// No playback, no history, no Lite toggle. Zoom/pan, load timeout, and Try again stay.
export const FamilyRadarMap = ({
  chrome = "card",
  enabled,
  entries,
  env,
  isolated = false,
  frameIndex,
  label,
  latitude,
  longitude,
  placeLatitude,
  placeLongitude,
  updated = "",
  zoom,
}: {
  chrome?: "card" | "full";
  enabled: boolean;
  entries: readonly TimelineEntry[];
  env: { runtime: Pick<LauncherRuntime, "radarMap"> };
  frameIndex: number;
  // Not part of the one-map-per-document rule that Home enforces, so a second map (the
  // screensaver's) neither removes nor is removed by the Home radar nodes.
  isolated?: boolean;
  label: string;
  latitude: number;
  longitude: number;
  placeLatitude?: number;
  placeLongitude?: number;
  updated?: string;
  zoom: number;
}) => {
  const { t } = useTranslation();
  const map = useStore(env.runtime.radarMap);
  const [size, setSize] = useState({ height: 0, width: 0 });
  const [baseReady, setBaseReady] = useState(false);
  const [referenceReady, setReferenceReady] = useState(false);
  const [roadsReady, setRoadsReady] = useState(false);
  const [initialTimedOut, setInitialTimedOut] = useState(false);
  const [radarFailed, setRadarFailed] = useState(false);
  const [retryGeneration, setRetryGeneration] = useState(0);
  const [display, setDisplay] = useState<{ frameId: string | null; ready: boolean; src: string }>({
    frameId: null,
    ready: false,
    src: "",
  });

  const frameRef = useRef<HTMLDivElement>(null);
  const baseImgRef = useRef<HTMLImageElement>(null);
  const referenceImgRef = useRef<HTMLImageElement>(null);
  const roadsImgRef = useRef<HTMLImageElement>(null);
  const radarImgRef = useRef<HTMLImageElement>(null);
  const radarSrcRef = useRef("");
  const radarLoadedRef = useRef(false);
  const displayRef = useRef(display);
  displayRef.current = display;
  const radarCancelRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    if (!enabled) {
      return;
    }
    return env.runtime.radarMap.watch();
  }, [enabled, env.runtime.radarMap]);

  useLayoutEffect(() => {
    const node = frameRef.current;
    if (node && !isolated) {
      enforceSingleRadarMap(node);
    }
  });

  useLayoutEffect(() => {
    const node = frameRef.current;
    if (!node || !enabled) {
      return;
    }
    let attempts = 0;
    let frameId = 0;
    const measure = () => {
      const width = Math.min(RADAR_MAX_VIEWPORT_WIDTH, node.clientWidth);
      const height = Math.min(RADAR_MAX_VIEWPORT_HEIGHT, node.clientHeight);
      setSize((current) => (current.width === width && current.height === height ? current : { height, width }));
      if ((width === 0 || height === 0) && attempts < MEASURE_ATTEMPTS) {
        attempts += 1;
        frameId = window.requestAnimationFrame(measure);
      }
    };
    measure();
    window.addEventListener("resize", measure);
    return () => {
      window.removeEventListener("resize", measure);
      window.cancelAnimationFrame(frameId);
    };
  }, [enabled, zoom]);

  const overlay = radarOverlay(zoom, latitude, longitude);
  const nexrad = overlay.kind === "nexrad";
  const imageSize = useMemo(() => boundedRadarImageSize(size.width, size.height), [size.height, size.width]);
  const bbox = useMemo(
    () => (enabled ? radarViewportBbox(latitude, longitude, zoom, size.width, size.height) : null),
    [enabled, latitude, longitude, size.height, size.width, zoom],
  );
  const baseSrc = useMemo(() => {
    if (!enabled || !bbox || imageSize.width <= 0 || imageSize.height <= 0) {
      return "";
    }
    return baseMapImageUrl(bbox, imageSize);
  }, [bbox, enabled, imageSize]);
  const overlaySize = useMemo(() => referenceOverlaySize(size.width, size.height), [size.height, size.width]);
  const referenceSrc = useMemo(() => {
    if (!enabled || !bbox || overlaySize.width <= 0 || overlaySize.height <= 0) {
      return "";
    }
    return referenceMapImageUrl(bbox, overlaySize);
  }, [bbox, enabled, overlaySize]);
  const roadsSrc = useMemo(() => {
    if (!enabled || !bbox || imageSize.width <= 0 || imageSize.height <= 0) {
      return "";
    }
    return transportationMapImageUrl(bbox, imageSize);
  }, [bbox, enabled, imageSize]);

  const placement = useMemo(
    () =>
      bbox
        ? radarImagePlacement(overlay, bbox)
        : { heightPercent: 100, leftPercent: 0, topPercent: 0, widthPercent: 100 },
    [bbox, overlay],
  );

  const entrySrc = useCallback(
    (entry: TimelineEntry | null) => {
      if (!entry || !bbox || imageSize.width <= 0 || imageSize.height <= 0) {
        return "";
      }
      if (entry.nexrad) {
        return nexradSingleImageUrl(entry.nexrad, bbox, imageSize);
      }
      if (entry.path && map.host) {
        return rainViewerSingleImageUrl(map.host, entry.path, overlay.rvZoom, latitude, longitude);
      }
      return "";
    },
    [bbox, imageSize, latitude, longitude, map.host, overlay.rvZoom],
  );

  const clampedIndex = entries.length === 0 ? 0 : Math.max(0, Math.min(entries.length - 1, frameIndex));
  const activeEntry = entries[clampedIndex] ?? null;
  const activeSrc = enabled ? entrySrc(activeEntry) : "";
  const viewKey = [
    latitude.toFixed(4),
    longitude.toFixed(4),
    zoom,
    imageSize.width,
    imageSize.height,
    overlay.kind,
  ].join(":");

  const clearRadar = useCallback(() => {
    if (radarCancelRef.current) {
      const stop = radarCancelRef.current;
      radarCancelRef.current = null;
      stop();
    }
    releaseRadarImage(radarImgRef.current);
    radarSrcRef.current = "";
    radarLoadedRef.current = false;
  }, []);

  const previousViewRef = useRef(viewKey);
  useLayoutEffect(() => {
    const viewChanged = previousViewRef.current !== viewKey;
    previousViewRef.current = viewKey;
    if (!enabled || viewChanged) {
      clearRadar();
      setInitialTimedOut(false);
      setRadarFailed(false);
      setDisplay({ frameId: null, ready: false, src: "" });
    }
  }, [clearRadar, enabled, viewKey]);

  useEffect(
    () => () => {
      clearRadar();
      releaseRadarImage(baseImgRef.current);
      const reference = referenceImgRef.current;
      if (reference) {
        reference.removeAttribute("src");
      }
      const roads = roadsImgRef.current;
      if (roads) {
        roads.removeAttribute("src");
      }
    },
    [clearRadar],
  );

  useEffect(() => {
    const image = baseImgRef.current;
    if (!enabled || !baseSrc || !image) {
      setBaseReady(false);
      releaseRadarImage(image);
      return;
    }
    setBaseReady(false);
    let active = true;
    const cancel = loadRadarImage(image, baseSrc, {
      onSettled(loaded) {
        if (active) {
          setBaseReady(loaded);
        }
      },
    });
    return () => {
      active = false;
      cancel();
      releaseRadarImage(image);
    };
  }, [baseSrc, enabled, retryGeneration]);

  // Load the reference overlay outside the 1-in-flight radar queue so it cannot stall the frame.
  useEffect(() => {
    const image = referenceImgRef.current;
    if (!enabled || !referenceSrc || !image) {
      setReferenceReady(false);
      if (image) {
        image.removeAttribute("src");
      }
      return;
    }
    setReferenceReady(false);
    let settled = false;
    const finish = (loaded: boolean) => {
      if (!settled) {
        settled = true;
        setReferenceReady(loaded);
      }
    };
    const onLoad = () => finish(image.naturalWidth > 0);
    const onError = () => finish(false);
    image.addEventListener("load", onLoad);
    image.addEventListener("error", onError);
    image.setAttribute("src", referenceSrc);
    if (image.complete && image.naturalWidth > 0) {
      finish(true);
    }
    const timer = window.setTimeout(() => finish(false), REFERENCE_LOAD_TIMEOUT_MS);
    return () => {
      settled = true;
      window.clearTimeout(timer);
      image.removeEventListener("load", onLoad);
      image.removeEventListener("error", onError);
      image.removeAttribute("src");
    };
  }, [enabled, referenceSrc, retryGeneration]);

  // Major roads load outside the radar queue so they cannot stall the frame.
  useEffect(() => {
    const image = roadsImgRef.current;
    if (!enabled || !roadsSrc || !image) {
      setRoadsReady(false);
      if (image) {
        image.removeAttribute("src");
      }
      return;
    }
    setRoadsReady(false);
    let settled = false;
    const finish = (loaded: boolean) => {
      if (!settled) {
        settled = true;
        setRoadsReady(loaded);
      }
    };
    const onLoad = () => finish(image.naturalWidth > 0);
    const onError = () => finish(false);
    image.addEventListener("load", onLoad);
    image.addEventListener("error", onError);
    image.setAttribute("src", roadsSrc);
    if (image.complete && image.naturalWidth > 0) {
      finish(true);
    }
    const timer = window.setTimeout(() => finish(false), REFERENCE_LOAD_TIMEOUT_MS);
    return () => {
      settled = true;
      window.clearTimeout(timer);
      image.removeEventListener("load", onLoad);
      image.removeEventListener("error", onError);
      image.removeAttribute("src");
    };
  }, [enabled, roadsSrc, retryGeneration]);

  // Load or swap the single latest radar image in place.
  useEffect(() => {
    if (!enabled || initialTimedOut || !activeEntry || !activeSrc) {
      return;
    }
    const current = displayRef.current;
    if (current.ready && current.src === activeSrc) {
      return;
    }
    const image = radarImgRef.current;
    if (!image) {
      return;
    }
    if (radarSrcRef.current === activeSrc && radarLoadedRef.current) {
      setRadarFailed(false);
      setInitialTimedOut(false);
      setDisplay({ frameId: activeEntry.id, ready: true, src: activeSrc });
      return;
    }
    if (radarSrcRef.current === activeSrc) {
      releaseRadarImage(image);
    }
    radarSrcRef.current = activeSrc;
    radarLoadedRef.current = false;
    let active = true;
    const cancel = loadRadarImage(image, activeSrc, {
      onSettled(loaded) {
        if (radarCancelRef.current === cancel) {
          radarCancelRef.current = null;
        }
        if (!active) {
          return;
        }
        radarLoadedRef.current = loaded;
        if (loaded) {
          setRadarFailed(false);
          setInitialTimedOut(false);
          setDisplay({ frameId: activeEntry.id, ready: true, src: activeSrc });
        } else if (!displayRef.current.ready) {
          setRadarFailed(true);
        }
      },
    });
    radarCancelRef.current = cancel;
    return () => {
      active = false;
      if (radarCancelRef.current === cancel) {
        radarCancelRef.current = null;
      }
      cancel();
    };
  }, [activeEntry, activeSrc, enabled, initialTimedOut, retryGeneration, viewKey]);

  // 8s from open/retry/pan (not from size flicker) so a hung image cannot sit forever.
  // Keep any basemap that already arrived; only abort the stalled radar request.
  useEffect(() => {
    if (!enabled) {
      setInitialTimedOut(false);
      return;
    }
    const timer = window.setTimeout(() => {
      if (displayRef.current.ready) {
        return;
      }
      if (radarCancelRef.current) {
        const stop = radarCancelRef.current;
        radarCancelRef.current = null;
        stop();
      }
      setInitialTimedOut(true);
    }, RADAR_LOAD_WATCHDOG_MS);
    return () => window.clearTimeout(timer);
  }, [enabled, latitude, longitude, retryGeneration, zoom]);

  const retryLoad = () => {
    setRadarFailed(false);
    setInitialTimedOut(false);
    setRetryGeneration((current) => current + 1);
  };

  const marker = useMemo(
    () => radarMarkerPercent(placeLatitude ?? latitude, placeLongitude ?? longitude, bbox),
    [bbox, latitude, longitude, placeLatitude, placeLongitude],
  );

  const statusText = (() => {
    if (display.ready) {
      return "";
    }
    if (initialTimedOut || radarFailed || (!nexrad && map.status === "unavailable")) {
      return t("family.radarUnavailable");
    }
    return t("family.radarLoading");
  })();

  const catalogStatus = (() => {
    if (display.ready) {
      return "ready";
    }
    if (initialTimedOut || radarFailed) {
      return "unavailable";
    }
    if (nexrad || map.frames.length > 0) {
      return "ready";
    }
    return map.status;
  })();

  const placementStyle = {
    height: placement.heightPercent.toFixed(3) + "%",
    left: placement.leftPercent.toFixed(3) + "%",
    top: placement.topPercent.toFixed(3) + "%",
    width: placement.widthPercent.toFixed(3) + "%",
  };
  const markerChip = label ? shortPlaceName(label) : "";

  return (
    <div
      class={styles.map}
      ref={frameRef}
      data-family-radar-map={isolated ? undefined : true}
      data-radar-isolated={isolated ? true : undefined}
      data-radar-chrome={chrome}
      data-family-radar-status={catalogStatus}
      data-radar-frame={activeEntry?.time}
      data-radar-source={overlay.kind}
      data-radar-zoom={zoom}
      data-radar-renderer="single-image"
      data-radar-image-size={imageSize.width + "x" + imageSize.height}
    >
      {enabled ? (
        <div class={styles.layers} aria-hidden="true">
          <div class={styles.basemap}>
            <img
              ref={baseImgRef}
              class={styles.basemapImage}
              alt=""
              draggable={false}
              decoding="async"
              data-radar-basemap
              data-visible={baseReady ? "true" : "false"}
            />
          </div>
          <div class={styles.atmosphere} />
          <div class={styles.roads}>
            <img
              ref={roadsImgRef}
              class={styles.roadsImage}
              alt=""
              draggable={false}
              decoding="async"
              data-radar-roads
              data-visible={roadsReady ? "true" : "false"}
            />
          </div>
          <div class={styles.radarStage}>
            <img
              ref={radarImgRef}
              class={styles.radarImage}
              style={placementStyle}
              alt=""
              draggable={false}
              decoding="async"
              data-radar-slot="0"
              data-visible={display.ready ? "true" : "false"}
            />
          </div>
          <div class={styles.vignette} />
          <div class={styles.reference}>
            <img
              ref={referenceImgRef}
              class={styles.referenceImage}
              alt=""
              draggable={false}
              decoding="async"
              data-radar-reference
              data-visible={referenceReady ? "true" : "false"}
            />
          </div>
          {marker.visible ? (
            <div
              class={styles.marker}
              data-family-radar-marker
              style={{ left: marker.leftPercent + "%", top: marker.topPercent + "%" }}
            >
              <span class={styles.markerHalo} />
              <span class={styles.markerDot} />
              {chrome === "full" && markerChip ? <span class={styles.markerLabel}>{markerChip}</span> : null}
            </div>
          ) : null}
        </div>
      ) : null}
      <div class={styles.header}>
        {label ? <div class={styles.place + " " + text.truncate}>{label}</div> : null}
        {chrome === "full" && updated ? <div class={styles.headerMeta}>{updated}</div> : null}
        {chrome === "full" ? (
          <div
            class={styles.legend}
            role="img"
            aria-label={t("family.radarLegend")}
            data-family-radar-legend
            data-radar-palette={overlay.kind}
          >
            <div class={styles.legendBar} />
            <div class={styles.legendScale}>
              <span>{t("family.radarLight")}</span>
              <span>{t("family.radarModerate")}</span>
              <span>{t("family.radarHeavy")}</span>
            </div>
          </div>
        ) : null}
      </div>
      <p class={styles.credit}>{t(nexrad ? "family.radarCreditNexrad" : "family.radarCredit")}</p>
      {statusText ? (
        <div class={styles.statusWrap}>
          <p class={styles.status}>{statusText}</p>
          {initialTimedOut || radarFailed || (!nexrad && map.status === "unavailable") ? (
            <button
              type="button"
              class={styles.retry}
              data-family-radar-retry
              onClick={(event) => {
                event.stopPropagation();
                retryLoad();
              }}
            >
              {t("family.radarRetry")}
            </button>
          ) : null}
        </div>
      ) : null}
    </div>
  );
};
