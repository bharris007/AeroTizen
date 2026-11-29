const FULL_CIRCLE = 2 * Math.PI;

export const ProgressRing = ({
  id,
  percent,
  size,
  stroke,
}: {
  id: string;
  percent: number;
  size: number;
  stroke: number;
}) => {
  const radius = (size - stroke) / 2;
  const center = size / 2;
  const length = FULL_CIRCLE * radius;
  const filled = Math.max(0, Math.min(1, percent)) * length;
  return (
    <svg width={size} height={size} viewBox={"0 0 " + String(size) + " " + String(size)} aria-hidden="true">
      <circle cx={center} cy={center} r={radius} fill="none" stroke="rgba(255,255,255,0.08)" stroke-width={stroke} />
      <circle
        cx={center}
        cy={center}
        r={radius}
        fill="none"
        stroke={"url(#" + id + ")"}
        stroke-width={stroke}
        stroke-linecap="round"
        stroke-dasharray={String(filled) + " " + String(length)}
        transform={"rotate(-90 " + String(center) + " " + String(center) + ")"}
      />
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stop-color="#ffc46b" />
          <stop offset="1" stop-color="#ff8a3d" />
        </linearGradient>
      </defs>
    </svg>
  );
};
