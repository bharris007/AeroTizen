import { gameComingSoon, type GameEntry, gameKey } from "../../../games/gameCatalog";
import { useTranslation } from "../../../shared/i18n/useTranslation";
import type { HomeEnvironment } from "../../types";
import { HomeControl } from "../HomeControl/HomeControl";

import styles from "./GamePosterCard.module.css";

export const GamePosterCard = ({
  env,
  game,
  registered,
}: {
  env: HomeEnvironment;
  game: GameEntry;
  registered: boolean;
}) => {
  const { t } = useTranslation();
  const title = t(game.titleKey);
  const comingSoon = gameComingSoon(game);
  return (
    <HomeControl
      env={env}
      controlKey={gameKey(game.id)}
      registered={registered}
      className={styles.card}
      title={comingSoon ? t("games.comingSoonLabel", { name: title }) : title}
      dataAttributes={{ "data-game": game.id }}
    >
      <span class={styles.frame}>
        <img class={styles.poster} src={game.poster} alt="" data-game-poster={game.id} />
        {comingSoon ? (
          <span class={styles.comingSoon} data-coming-soon aria-hidden="true">
            {t("games.comingSoon")}
          </span>
        ) : null}
      </span>
    </HomeControl>
  );
};
