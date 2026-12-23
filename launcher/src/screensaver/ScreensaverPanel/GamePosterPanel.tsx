import { gameById } from "../../games/gameCatalog";

import styles from "./GamePosterPanel.module.css";

export const GamePosterPanel = ({ gameId }: { gameId: string }) => {
  const game = gameById(gameId);
  if (!game) {
    return null;
  }
  return (
    <div class={styles.slide} data-game-screensaver={game.id}>
      <img class={styles.poster} src={game.poster} alt="" />
    </div>
  );
};
