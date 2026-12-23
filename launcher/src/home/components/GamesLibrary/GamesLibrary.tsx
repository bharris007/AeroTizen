import { GAMES } from "../../../games/gameCatalog";
import { useTranslation } from "../../../shared/i18n/useTranslation";
import type { HomeEnvironment } from "../../types";
import { GamePosterCard } from "../GamePosterCard/GamePosterCard";

import styles from "./GamesLibrary.module.css";

export const GamesLibrary = ({ env, shown }: { env: HomeEnvironment; shown: boolean }) => {
  const { t } = useTranslation();
  return (
    <section
      class={styles.library}
      data-games-library
      hidden={!shown}
      aria-label={t("home.games")}
      aria-hidden={!shown}
    >
      {GAMES.map((game) => (
        <GamePosterCard key={game.id} env={env} game={game} registered={shown} />
      ))}
    </section>
  );
};
