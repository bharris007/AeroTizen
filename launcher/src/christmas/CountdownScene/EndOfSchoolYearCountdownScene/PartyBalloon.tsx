export const PartyBalloon = ({ class: className, color }: { class?: string; color: string }) => (
  <svg class={className} viewBox="0 0 54 92" width="54" height="92" aria-hidden="true">
    <ellipse cx="27" cy="30" rx="22" ry="28" fill={color} />
    <ellipse cx="20" cy="22" rx="6" ry="8" fill="rgba(255,255,255,0.35)" />
    <polygon points="27,56 22,64 32,64" fill={color} />
    <path d="M27 64 Q24 78 28 90" stroke="#5a4630" stroke-width="1.6" fill="none" />
  </svg>
);
