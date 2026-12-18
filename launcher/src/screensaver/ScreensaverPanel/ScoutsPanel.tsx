import { useEffect } from "preact/hooks";

import type { ScoutsClient } from "../../scouts/createScoutsClient";
import { trailModel } from "../../scouts/trail";
import { TrailScene } from "../../scouts/TrailScene/TrailScene";
import { useStore } from "../../shared/hooks/useStore";
import type { Translate } from "../../shared/i18n/createTranslations";

import styles from "./ScoutsPanel.module.css";

const clockLabel = (language: string) =>
  new Intl.DateTimeFormat(language, { hour: "numeric", minute: "2-digit" }).format(new Date());

export const ScoutsPanel = ({
  client,
  translate,
  youthIndex,
}: {
  client: ScoutsClient;
  translate: Translate;
  youthIndex: number;
}) => {
  useEffect(() => {
    void client.refresh();
  }, [client]);
  const data = useStore(client);
  const trails = trailModel(data.progress, data.pins);
  const trail = trails[youthIndex] ?? trails[trails.length - 1] ?? null;
  const language = document.documentElement.lang || "en";
  return (
    <div class={styles.slide} data-scouts-trail data-youth={trail?.youthId ?? ""} data-youth-index={youthIndex}>
      {trail ? <TrailScene focusedKey={null} t={translate} trail={trail} variant="panorama" /> : null}
      <div class={styles.top}>
        <p class={styles.title}>{translate("scouts.title")}</p>
        <p class={styles.pack}>{translate("scouts.pack")}</p>
        <p class={styles.clock}>{clockLabel(language)}</p>
      </div>
      {trail ? null : <p class={styles.empty}>{translate("scouts.notSynced")}</p>}
    </div>
  );
};
