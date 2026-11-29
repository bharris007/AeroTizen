export interface ScoutsBridge {
  close(): void;
  isOpen(): boolean;
  open(): void;
  subscribe?(listener: () => void): () => void;
}
