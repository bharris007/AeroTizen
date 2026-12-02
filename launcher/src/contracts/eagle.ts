export interface EagleControls {
  close(): void;
  isOpen(): boolean;
  open(): void;
  /** The remote moved to the eagle icon: start the stream muted so opening shows live video at once. */
  prime?(): void;
  subscribe?(listener: () => void): () => void;
  /** The remote left the eagle icon. */
  unprime?(): void;
}
