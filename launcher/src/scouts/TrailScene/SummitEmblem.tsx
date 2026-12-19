const RAY_ANGLES = [-72, -48, -24, 0, 24, 48, 72];

const SUMMIT_FILL: Readonly<Record<string, string>> = {
  "arrow-of-light": "#123e7c",
  bear: "#3a2210",
};

export const SummitEmblem = ({ rankId }: { rankId: string }) => {
  const summitId = rankId === "arrow-of-light" || rankId === "bear" ? rankId : "crest";
  return (
    <svg
      viewBox="0 0 120 120"
      preserveAspectRatio="xMidYMid meet"
      aria-hidden="true"
      focusable="false"
      data-summit={summitId}
    >
      <circle cx="60" cy="60" r="56" fill={SUMMIT_FILL[summitId] ?? "#10243f"} />
      <circle cx="60" cy="60" r="50" fill="none" stroke="#ffd56a" stroke-width="4" />
      {summitId === "arrow-of-light" ? (
        <>
          <g stroke="#ffe7a3" stroke-width="3.2" stroke-linecap="round">
            {RAY_ANGLES.map((offset) => {
              const angle = ((offset - 90) * Math.PI) / 180;
              const x1 = 60 + Math.cos(angle) * 16;
              const y1 = 50 + Math.sin(angle) * 16;
              const x2 = 60 + Math.cos(angle) * 28;
              const y2 = 50 + Math.sin(angle) * 28;
              return <line key={offset} x1={x1} y1={y1} x2={x2} y2={y2} />;
            })}
          </g>
          <circle cx="60" cy="50" r="12" fill="#ffbf3a" />
          <circle cx="60" cy="50" r="6" fill="#fff6c8" />
          <path d="M28 78 H72 V73 L96 82 L72 91 V86 H28 Z" fill="#ffd56a" />
          <path d="M28 78 L20 72 L24 78 Z M28 86 L20 92 L24 86 Z" fill="#ffd56a" />
        </>
      ) : null}
      {summitId === "bear" ? (
        <g fill="#ffe6b0" transform="translate(60 68)">
          <ellipse cx="0" cy="8" rx="18" ry="14" />
          <ellipse cx="-20" cy="-14" rx="7.5" ry="9" />
          <ellipse cx="-7" cy="-26" rx="7.5" ry="9.5" />
          <ellipse cx="7" cy="-26" rx="7.5" ry="9.5" />
          <ellipse cx="20" cy="-14" rx="7.5" ry="9" />
        </g>
      ) : null}
      {summitId === "crest" ? (
        <>
          <path d="M60 24 L86 60 L60 96 L34 60 Z" fill="none" stroke="#ffd56a" stroke-width="4" />
          <circle cx="60" cy="60" r="7" fill="#ffd56a" />
        </>
      ) : null}
    </svg>
  );
};
