import styles from "./RankMark.module.css";

export const RankMark = ({ rankId }: { rankId: string }) => (
  <svg class={styles.mark} viewBox="0 0 64 64" aria-hidden="true" focusable="false" data-rank-mark={rankId}>
    <circle cx="32" cy="32" r="30" fill="rgba(255,255,255,0.05)" stroke="currentColor" stroke-width="2" />
    {rankId === "arrow-of-light" && <path d="M32 12 L41 34 H35 V52 H29 V34 H23 Z" fill="currentColor" />}
    {rankId === "bear" && (
      <g fill="currentColor">
        <circle cx="20" cy="22" r="4.5" />
        <circle cx="32" cy="16" r="4.5" />
        <circle cx="44" cy="22" r="4.5" />
        <ellipse cx="32" cy="40" rx="13" ry="10" />
      </g>
    )}
    {rankId === "wolf" && (
      <path d="M14 46 L32 14 L50 46 Z" fill="none" stroke="currentColor" stroke-width="3" stroke-linejoin="round" />
    )}
    {rankId !== "arrow-of-light" && rankId !== "bear" && rankId !== "wolf" && (
      <path d="M32 14 L48 32 L32 50 L16 32 Z" fill="none" stroke="currentColor" stroke-width="3" />
    )}
  </svg>
);
