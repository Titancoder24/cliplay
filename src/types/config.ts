/** Configuration for the aiv tool */
export interface AivConfig {
  /** Preview port (default: auto-detect 3000-3099) */
  port: number;
  /** Auto-open browser (default: true) */
  open: boolean;
  /** Enable status overlay (default: true) */
  overlay: boolean;
  /** Overlay position (default: "bottom") */
  overlayPosition: "top" | "bottom";
  /** Framework override or "auto" for auto-detection */
  framework: string;
  /** Additional watch patterns */
  watch: string[];
  /** Additional ignore patterns */
  ignore: string[];
  /** Bind address (default: "localhost") */
  host: string;
  /** Quiet mode — errors only */
  quiet: boolean;
  /** Verbose logging */
  verbose: boolean;
  /** AI activity detection settings */
  ai: AIConfig;
  /** Custom server settings */
  server: ServerOverrideConfig;
  /** Overlay appearance settings */
  overlayConfig: OverlayDisplayConfig;
}

export interface AIConfig {
  /** Enable AI activity detection (default: true) */
  detectActivity: boolean;
  /** Threshold in ms for rapid saves (default: 500) */
  rapidSaveThreshold: number;
  /** Minimum files for rapid-save detection (default: 4) */
  rapidSaveMinFiles: number;
}

export interface ServerOverrideConfig {
  /** Custom dev server command */
  command: string | null;
  /** Custom ready pattern (string form, converted to RegExp) */
  readyPattern: string | null;
  /** Additional environment variables */
  env: Record<string, string>;
}

export interface OverlayDisplayConfig {
  /** Theme: "auto" | "dark" | "light" */
  theme: string;
  /** Show detected framework badge */
  showFramework: boolean;
  /** Show changed file names */
  showFileNames: boolean;
  /** Show AI editing status */
  showAIStatus: boolean;
  /** Keyboard shortcut to toggle overlay */
  hotkey: string;
}

/** Default configuration values */
export const DEFAULT_CONFIG: AivConfig = {
  port: 0,
  open: true,
  overlay: true,
  overlayPosition: "bottom",
  framework: "auto",
  watch: [],
  ignore: [],
  host: "localhost",
  quiet: false,
  verbose: false,
  ai: {
    detectActivity: true,
    rapidSaveThreshold: 500,
    rapidSaveMinFiles: 4,
  },
  server: {
    command: null,
    readyPattern: null,
    env: {},
  },
  overlayConfig: {
    theme: "auto",
    showFramework: true,
    showFileNames: true,
    showAIStatus: true,
    hotkey: "ctrl+shift+v",
  },
};
