const STARS: readonly (readonly [number, number, number])[] = [
  [40, 48, 1.6],
  [120, 90, 1.2],
  [210, 36, 2],
  [300, 110, 1.1],
  [390, 54, 1.5],
  [480, 28, 1.2],
  [560, 96, 2.1],
  [660, 42, 1.3],
  [740, 80, 1.6],
  [860, 30, 1.2],
  [940, 88, 1.8],
  [160, 160, 1],
  [620, 150, 1.3],
  [800, 140, 1],
];

const pines = (trees: readonly (readonly [number, number, number, string])[]) =>
  trees.map(([x, y, scale, fill]) => (
    <g
      key={String(x) + "-" + String(y)}
      transform={"translate(" + String(x) + " " + String(y) + ") scale(" + String(scale) + ")"}
    >
      <path d="M0 -78 L26 -36 L12 -36 L34 8 L8 8 L8 22 L-8 22 L-8 8 L-34 8 L-12 -36 L-26 -36 Z" fill={fill} />
    </g>
  ));

export const MountainBackdrop = ({ idPrefix, variant }: { idPrefix: string; variant: "pane" | "panorama" }) => {
  const sky = idPrefix + "-sky";
  if (variant === "panorama") {
    return (
      <svg viewBox="0 0 1920 1080" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
        <defs>
          <linearGradient id={sky} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stop-color="#071433" />
            <stop offset="0.55" stop-color="#12325f" />
            <stop offset="1" stop-color="#1a5688" />
          </linearGradient>
        </defs>
        <rect width="1920" height="1080" fill={"url(#" + sky + ")"} />
        {STARS.map((star) => (
          <circle key={star[0] + "-" + star[1]} cx={star[0] * 1.9} cy={star[1]} r={star[2]} fill="#fff" opacity="0.8" />
        ))}
        <circle cx="1680" cy="120" r="2.4" fill="#fff" />
        <circle cx="240" cy="180" r="1.4" fill="#fff" opacity="0.7" />
        <path
          fill="#8eacd0"
          d="M0 760 L180 620 L320 700 L480 540 L640 660 L820 500 L980 640 L1160 470 L1320 600 L1500 430 L1680 560 L1920 480 L1920 1080 L0 1080 Z"
        />
        <path fill="#f7fbff" d="M1500 430 L1560 530 L1500 500 L1440 540 Z" />
        <path
          fill="#243f68"
          d="M0 900 L140 760 L280 820 L420 700 L560 780 L740 640 L900 760 L1080 620 L1240 740 L1400 560 L1560 700 L1720 600 L1920 720 L1920 1080 L0 1080 Z"
        />
        <path
          fill="#163456"
          d="M0 980 L200 860 L360 940 L520 800 L700 900 L880 760 L1080 880 L1280 720 L1460 180 L1560 420 L1680 640 L1800 560 L1920 700 L1920 1080 L0 1080 Z"
        />
        <path fill="#f4f8fc" d="M1460 180 L1560 420 L1490 360 L1420 430 Z" />
        <path fill="#ffffff" opacity="0.85" d="M1460 180 L1520 320 L1460 280 L1410 330 Z" />
        {pines([
          [90, 980, 1.7, "#0c3328"],
          [190, 1000, 2.1, "#14543c"],
          [300, 990, 1.5, "#0e3d30"],
          [410, 1010, 2.3, "#1d6b48"],
          [530, 1000, 1.6, "#0c3328"],
          [1680, 960, 1.8, "#0e3d30"],
          [1780, 990, 2.2, "#14543c"],
          [1860, 970, 1.5, "#0c3328"],
        ])}
        <ellipse cx="960" cy="1040" rx="700" ry="70" fill="#0c241c" opacity="0.55" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 1000 1000" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <defs>
        <linearGradient id={sky} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stop-color="#071433" />
          <stop offset="0.5" stop-color="#14356a" />
          <stop offset="1" stop-color="#1d5a8c" />
        </linearGradient>
      </defs>
      <rect width="1000" height="1000" fill={"url(#" + sky + ")"} />
      {STARS.map((star) => (
        <circle key={star[0] + "-" + star[1]} cx={star[0]} cy={star[1]} r={star[2]} fill="#fff" opacity="0.85" />
      ))}
      <path
        fill="#8eacd0"
        d="M0 640 L120 520 L220 590 L340 460 L460 560 L560 420 L680 540 L800 400 L920 520 L1000 450 L1000 1000 L0 1000 Z"
      />
      <path fill="#f7fbff" d="M800 400 L860 500 L800 470 L740 510 Z" />
      <path
        fill="#1d446e"
        d="M0 860 L80 740 L180 800 L280 680 L380 760 L470 520 L500 130 L540 480 L640 680 L760 560 L860 700 L960 600 L1000 680 L1000 1000 L0 1000 Z"
      />
      <path fill="#f4f8fc" d="M500 130 L560 340 L500 270 L440 350 Z" />
      <path fill="#ffffff" opacity="0.9" d="M500 130 L545 260 L500 210 L455 270 Z" />
      {pines([
        [70, 900, 1.5, "#0c3328"],
        [150, 930, 1.9, "#14543c"],
        [230, 910, 1.3, "#0e3d30"],
        [300, 950, 1.7, "#1d6b48"],
        [720, 920, 1.6, "#0c3328"],
        [810, 950, 2, "#14543c"],
        [900, 920, 1.4, "#0e3d30"],
        [970, 960, 1.8, "#1d6b48"],
      ])}
      <ellipse cx="500" cy="980" rx="280" ry="40" fill="#0c241c" opacity="0.4" />
    </svg>
  );
};
