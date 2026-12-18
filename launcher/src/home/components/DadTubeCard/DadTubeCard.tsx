import { memo } from "preact/compat";

import { useTranslation } from "../../../shared/i18n/useTranslation";
import type { HomeEnvironment } from "../../types";
import { HomeAppCard } from "../HomeAppCard/HomeAppCard";

import styles from "./DadTubeCard.module.css";

export const DadTubeCard = memo(
  ({
    env,
    headerPinned = false,
    registered,
  }: {
    env: HomeEnvironment;
    headerPinned?: boolean;
    registered: boolean;
  }) => {
    const { t } = useTranslation();
    const id = env.runtime.config.DADTUBE_ID;
    const name = t("common.dadtube");
    return (
      <HomeAppCard
        env={env}
        id={id}
        registered={registered}
        className={styles.card}
        title={name}
        headerPinned={headerPinned}
      >
        <svg class={styles.logo} viewBox="0 0 40 28" aria-hidden="true" focusable="false">
          <rect width="40" height="28" rx="8" fill="#ff1f3d" />
          <path d="M16 8.5v11l9.5-5.5z" fill="#fff" />
        </svg>
        <span class={styles.name}>{name}</span>
      </HomeAppCard>
    );
  },
);
