export interface ChristmasControls {
  close(): void;
  isOpen(): boolean;
  // Omitted or "bingo" opens the card. The Track channel opens the countdown.
  open(screen?: "bingo" | "countdown"): void;
  subscribe?(listener: () => void): () => void;
}
