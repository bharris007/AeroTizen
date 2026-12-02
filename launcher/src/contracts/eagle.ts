export interface EagleControls {
  close(): void;
  isOpen(): boolean;
  open(): void;
  subscribe?(listener: () => void): () => void;
}
