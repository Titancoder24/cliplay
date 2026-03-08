/** File change event from the watcher */
export interface FileChangeEvent {
  /** Absolute file path */
  path: string;
  /** Type of change */
  type: "add" | "change" | "unlink";
  /** Timestamp of the change */
  timestamp: number;
}

/** Batch of file changes grouped by debounce window */
export interface FileChangeBatch {
  /** Individual changes in the batch */
  changes: FileChangeEvent[];
  /** When the first change in the batch occurred */
  startTimestamp: number;
  /** When the batch was flushed */
  endTimestamp: number;
}

/** AI activity event */
export interface AIActivityEvent {
  /** Start or end of AI activity */
  type: "ai:start" | "ai:end";
  /** Timestamp */
  timestamp: number;
  /** Detected agent name if identifiable */
  agent?: string;
  /** Files changed during this activity */
  filesChanged?: string[];
  /** Duration in ms (only on ai:end) */
  duration?: number;
}

/** Build error from the dev server */
export interface BuildError {
  /** Source file path */
  file: string;
  /** Line number */
  line: number;
  /** Column number */
  column: number;
  /** Error message */
  message: string;
  /** Severity level */
  severity: "error" | "warning";
  /** Error source */
  source: "typescript" | "eslint" | "build" | "runtime";
  /** Code snippet around the error */
  snippet?: string;
}

/** Messages sent from server to browser overlay */
export type ServerMessage =
  | { type: "file:changed"; files: string[]; timestamp: number }
  | { type: "ai:start"; timestamp: number }
  | { type: "ai:end"; timestamp: number; filesChanged: number }
  | { type: "build:error"; errors: BuildError[] }
  | { type: "build:success"; timestamp: number }
  | {
      type: "server:status";
      status: "starting" | "ready" | "error" | "restarting";
    }
  | { type: "config:update"; overlay: Record<string, unknown> };

/** Messages sent from browser overlay to server */
export type ClientMessage =
  | { type: "overlay:toggle" }
  | { type: "overlay:position"; position: "top" | "bottom" }
  | { type: "ping" };
