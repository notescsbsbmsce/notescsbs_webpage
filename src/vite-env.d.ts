/// <reference types="vite/client" />

declare const __APP_VERSION__: string;

// TypeScript type definitions for View Transitions API
interface Document {
  startViewTransition?: (callback: () => void) => ViewTransition;
}

interface ViewTransition {
  finished: Promise<void>;
  ready: Promise<void>;
  updateCallbackDone: Promise<void>;
  skipTransition(): void;
}
