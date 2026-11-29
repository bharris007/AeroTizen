declare global {
  interface ImportMetaEnv {
    readonly SCOUTS_PINS_TOKEN?: string;
  }
}

// Vite replaces this with the token from SCOUTS_PINS_TOKEN or scouts.local.json.
export const BUILD_SCOUTS_PINS_TOKEN = import.meta.env.SCOUTS_PINS_TOKEN ?? "";
