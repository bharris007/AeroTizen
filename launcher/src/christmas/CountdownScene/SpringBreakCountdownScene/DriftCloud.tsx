export const DriftCloud = ({ class: className, width }: { class?: string; width: number }) => (
  <svg class={className} viewBox="0 0 280 90" width={width} height={Math.round(width * 0.32)} aria-hidden="true">
    <ellipse cx="90" cy="54" rx="70" ry="28" fill="rgba(255, 250, 240, 0.82)" />
    <ellipse cx="150" cy="42" rx="62" ry="30" fill="rgba(255, 252, 246, 0.9)" />
    <ellipse cx="200" cy="56" rx="54" ry="24" fill="rgba(255, 248, 236, 0.78)" />
  </svg>
);
