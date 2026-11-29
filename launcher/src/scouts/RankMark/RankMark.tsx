import styles from "./RankMark.module.css";

// Original stand-ins. The live progress has no rank artwork.
export const RankMark = ({ rankId }: { rankId: string }) => (
  <svg class={styles.mark} viewBox="0 0 100 100" aria-hidden="true" focusable="false" data-rank-mark={rankId}>
    {rankId === "arrow-of-light" && (
      <g>
        <circle cx="50" cy="50" r="47" fill="#123e7c" />
        <circle cx="50" cy="50" r="42" fill="none" stroke="#f2b51c" stroke-width="2.5" />
        <g transform="translate(50 50)" fill="#f2b51c">
          <rect x="-34" y="-3" width="56" height="6" rx="2" />
          <path d="M22 -12 L38 0 L22 12 Z" />
          <path d="M-34 -3 L-42 -10 L-36 -10 L-28 -3 Z M-34 3 L-42 10 L-36 10 L-28 3 Z" />
          <path d="M-6 -26 a26 26 0 0 1 12 0" stroke="#f2b51c" stroke-width="3" fill="none" />
          <g stroke="#f2b51c" stroke-width="3" stroke-linecap="round">
            <line x1="0" y1="-20" x2="0" y2="-30" />
            <line x1="-14" y1="-16" x2="-19" y2="-24" />
            <line x1="14" y1="-16" x2="19" y2="-24" />
          </g>
        </g>
      </g>
    )}
    {rankId === "bear" && (
      <g>
        <circle cx="50" cy="50" r="47" fill="#8e1d1d" />
        <circle cx="50" cy="50" r="42" fill="none" stroke="#c9a25c" stroke-width="2.5" />
        <g fill="#f6e7cf" transform="translate(50 54)">
          <ellipse cx="0" cy="8" rx="15" ry="12" />
          <ellipse cx="-17" cy="-9" rx="6" ry="7.5" />
          <ellipse cx="-6" cy="-19" rx="6" ry="7.5" />
          <ellipse cx="6" cy="-19" rx="6" ry="7.5" />
          <ellipse cx="17" cy="-9" rx="6" ry="7.5" />
        </g>
      </g>
    )}
    {rankId === "wolf" && (
      <g>
        <circle cx="50" cy="50" r="47" fill="#2c3a4a" />
        <circle cx="50" cy="50" r="42" fill="none" stroke="#d5dde6" stroke-width="2.5" />
        <path d="M22 68 L50 24 L78 68 Z" fill="none" stroke="#d5dde6" stroke-width="4" stroke-linejoin="round" />
      </g>
    )}
    {rankId !== "arrow-of-light" && rankId !== "bear" && rankId !== "wolf" && (
      <g>
        <circle cx="50" cy="50" r="47" fill="#1d4e3a" />
        <circle cx="50" cy="50" r="42" fill="none" stroke="#f2b51c" stroke-width="2.5" />
        <path d="M50 22 L72 50 L50 78 L28 50 Z" fill="none" stroke="#f2b51c" stroke-width="4" />
      </g>
    )}
  </svg>
);
