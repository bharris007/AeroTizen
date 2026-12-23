import { type GameEntry, gameKey } from "../../../games/gameCatalog";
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
  return (
    <HomeControl
      env={env}
      controlKey={gameKey(game.id)}
      registered={registered}
      className={styles.card}
      title={title}
      dataAttributes={{ "data-game": game.id }}
    >
      <span class={styles.frame}>
        <img class={styles.poster} src={game.poster} alt="" data-game-poster={game.id} />
      </span>
    </HomeControl>
  );
};
