const RAY_OFFSETS = [-72, -48, -24, 0, 24, 48, 72];

export const SummitEmblem = ({ rankId }: { rankId: string }) => {
  if (rankId === "arrow-of-light") {
    return (
      <svg viewBox="0 0 200 120" aria-hidden="true" focusable="false" data-summit="arrow-of-light">
        <g stroke="#ffe7a3" stroke-width="6" stroke-linecap="round">
          {RAY_OFFSETS.map((offset) => {
            const angle = ((offset - 90) * Math.PI) / 180;
            const x1 = 108 + Math.cos(angle) * 28;
            const y1 = 68 + Math.sin(angle) * 28;
            const x2 = 108 + Math.cos(angle) * 52;
            const y2 = 68 + Math.sin(angle) * 52;
            return <line key={offset} x1={x1} y1={y1} x2={x2} y2={y2} />;
          })}
        </g>
        <circle cx="108" cy="68" r="24" fill="#ffbf3a" />
        <circle cx="108" cy="68" r="12" fill="#fff6c8" />
        <path d="M16 62 H132 V54 L184 68 L132 82 V74 H16 Z" fill="#ffd56a" />
        <path d="M16 62 L2 50 L10 62 Z M16 74 L2 86 L10 74 Z" fill="#ffd56a" />
      </svg>
    );
  }
  if (rankId === "bear") {
    return (
      <svg viewBox="0 0 120 120" aria-hidden="true" focusable="false" data-summit="bear">
        <circle cx="60" cy="60" r="56" fill="#3a2210" />
        <circle cx="60" cy="60" r="50" fill="none" stroke="#ffd56a" stroke-width="4" />
        <g fill="#ffe6b0" transform="translate(60 68)">
          <ellipse cx="0" cy="8" rx="18" ry="14" />
          <ellipse cx="-20" cy="-14" rx="7.5" ry="9" />
          <ellipse cx="-7" cy="-26" rx="7.5" ry="9.5" />
          <ellipse cx="7" cy="-26" rx="7.5" ry="9.5" />
          <ellipse cx="20" cy="-14" rx="7.5" ry="9" />
        </g>
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 120 120" aria-hidden="true" focusable="false" data-summit="crest">
      <circle cx="60" cy="60" r="56" fill="#10243f" />
      <circle cx="60" cy="60" r="50" fill="none" stroke="#ffd56a" stroke-width="4" />
      <path d="M60 24 L86 60 L60 96 L34 60 Z" fill="none" stroke="#ffd56a" stroke-width="4" />
      <circle cx="60" cy="60" r="7" fill="#ffd56a" />
    </svg>
  );
};
