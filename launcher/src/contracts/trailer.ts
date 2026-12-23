export interface TrailerControls {
  close(): void;
  isOpen(): boolean;
  open(youtubeVideoId: string): void;
  subscribe?(listener: () => void): () => void;
}
