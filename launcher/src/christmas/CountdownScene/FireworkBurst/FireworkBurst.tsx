const RAYS = [0, 24, 48, 72, 96, 120, 144, 168, 192, 216, 240, 264, 288, 312, 336];
const INNER_RAYS = [12, 60, 108, 156, 204, 252, 300, 348];

export const FireworkBurst = ({ class: className, color, size }: { class?: string; color: string; size: number }) => {
  const mid = size / 2;
  return (
    <svg class={className} viewBox={"0 0 " + size + " " + size} aria-hidden="true">
      <circle cx={mid} cy={mid} r="28" fill={color} opacity="0.18" />
      <circle cx={mid} cy={mid} r="8" fill="#fff8ec" />
      {RAYS.map((angle) => (
        <g key={angle} transform={"rotate(" + angle + " " + mid + " " + mid + ")"}>
          <path
            d={"M" + mid + " " + mid + " L" + mid + " 22"}
            stroke={color}
            stroke-width="2.6"
            stroke-linecap="round"
          />
          <circle cx={mid} cy="18" r="3.2" fill="#fff8ec" />
          <circle cx={mid} cy="46" r="1.8" fill={color} opacity="0.85" />
        </g>
      ))}
      {INNER_RAYS.map((angle) => (
        <g key={"i" + angle} transform={"rotate(" + angle + " " + mid + " " + mid + ")"}>
          <path
            d={"M" + mid + " " + mid + " L" + mid + " 58"}
            stroke="#fff4d2"
            stroke-width="1.6"
            stroke-linecap="round"
            opacity="0.8"
          />
        </g>
      ))}
    </svg>
  );
};
