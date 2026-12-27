const FRONDS = [
  "M176 214 C130 168 70 176 12 228 C64 196 118 196 176 214 Z",
  "M176 214 C118 150 64 108 8 78 C78 118 128 160 176 214 Z",
  "M176 214 C160 132 168 62 196 8 C168 78 170 148 176 214 Z",
  "M176 214 C236 142 300 104 338 72 C286 118 230 164 176 214 Z",
  "M176 214 C246 176 312 198 338 258 C286 214 230 204 176 214 Z",
  "M176 214 C220 160 274 142 328 150 C268 160 220 184 176 214 Z",
  "M176 214 C132 162 78 146 24 156 C86 164 132 186 176 214 Z",
  "M176 214 C150 176 108 168 62 188 C112 184 146 196 176 214 Z",
] as const;

export const PalmTree = ({ class: className, flip }: { class?: string; flip?: boolean }) => (
  <svg
    class={className}
    viewBox="0 0 340 620"
    aria-hidden="true"
    style={flip ? { transform: "scaleX(-1)" } : undefined}
  >
    <path d="M154 620 C150 492 146 352 166 228 L192 228 C178 352 182 492 190 620 Z" fill="#6a4324" />
    <path d="M164 620 C162 500 160 370 176 236" stroke="#8a5a30" stroke-width="5" fill="none" />
    {FRONDS.map((frond, index) => (
      <path key={frond} d={frond} fill={index % 2 === 0 ? "#1c7036" : "#2b9a4e"} />
    ))}
    <ellipse cx="176" cy="214" rx="18" ry="13" fill="#3a2414" />
    <circle cx="162" cy="224" r="8" fill="#5a3418" />
    <circle cx="188" cy="226" r="7" fill="#4a2c14" />
  </svg>
);
