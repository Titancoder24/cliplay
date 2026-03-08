import chokidar, { FSWatcher } from "chokidar";
import { EventEmitter } from "node:events";
import * as path from "node:path";
import { FileChangeEvent, FileChangeBatch } from "../types/events.js";
import { SmartDebouncer } from "../utils/debounce.js";
import { normalizePath } from "../utils/platform.js";
import * as logger from "../utils/logger.js";

/** Default directories/patterns to ignore */
const DEFAULT_IGNORE = [
  "**/node_modules/**",
  "**/.git/**",
  "**/dist/**",
  "**/build/**",
  "**/.next/**",
  "**/.astro/**",
  "**/.svelte-kit/**",
  "**/__pycache__/**",
  "**/.aiv/**",
  "**/.DS_Store",
  "**/thumbs.db",
];

/** Options for the file watcher */
export interface WatcherOptions {
  /** Project root directory */
  projectRoot: string;
  /** Additional watch patterns */
  additionalWatch?: string[];
  /** Additional ignore patterns */
  additionalIgnore?: string[];
  /** Debounce window in ms (default: 100) */
  debounceWindow?: number;
}

/** Events emitted by the ProjectWatcher */
export interface WatcherEvents {
  "file:changed": (event: FileChangeEvent) => void;
  "file:batch": (batch: FileChangeBatch) => void;
  error: (error: Error) => void;
  ready: () => void;
}

/**
 * Watches project files for changes with intelligent debouncing.
 * Emits individual change events and batched change events.
 */
export class ProjectWatcher extends EventEmitter {
  private watcher: FSWatcher | null = null;
  private debouncer: SmartDebouncer;
  private readonly options: WatcherOptions;

  constructor(options: WatcherOptions) {
    super();
    this.options = options;
    this.debouncer = new SmartDebouncer({
      window: options.debounceWindow ?? 100,
      onBatch: (batch) => this.emit("file:batch", batch),
      onChange: (event) => this.emit("file:changed", event),
    });
  }

  /** Start watching the project directory */
  start(): void {
    const ignorePatterns = [
      ...DEFAULT_IGNORE,
      ...(this.options.additionalIgnore ?? []),
    ];

    this.watcher = chokidar.watch(this.options.projectRoot, {
      ignored: ignorePatterns,
      persistent: true,
      ignoreInitial: true,
      awaitWriteFinish: {
        stabilityThreshold: 50,
        pollInterval: 10,
      },
    });

    this.watcher.on("ready", () => {
      logger.debug("File watcher ready");
      this.emit("ready");
    });

    this.watcher.on("add", (filePath) => this.handleChange(filePath, "add"));
    this.watcher.on("change", (filePath) =>
      this.handleChange(filePath, "change")
    );
    this.watcher.on("unlink", (filePath) =>
      this.handleChange(filePath, "unlink")
    );

    this.watcher.on("error", (error) => {
      if (
        error.message &&
        error.message.includes("ENOSPC")
      ) {
        logger.error(
          "Too many files to watch. Fix with: " +
            "echo fs.inotify.max_user_watches=524288 | sudo tee -a /etc/sysctl.conf && sudo sysctl -p"
        );
      }
      this.emit("error", error);
    });
  }

  /** Handle a file change event */
  private handleChange(filePath: string, type: "add" | "change" | "unlink"): void {
    const event: FileChangeEvent = {
      path: normalizePath(filePath),
      type,
      timestamp: Date.now(),
    };
    this.debouncer.add(event);
  }

  /** Stop watching and clean up */
  async stop(): Promise<void> {
    this.debouncer.dispose();
    if (this.watcher) {
      await this.watcher.close();
      this.watcher = null;
    }
  }

  /** Check if a file path is a source file (not generated/config) */
  static isSourceFile(filePath: string): boolean {
    const ext = path.extname(filePath).toLowerCase();
    const sourceExtensions = [
      ".ts",
      ".tsx",
      ".js",
      ".jsx",
      ".vue",
      ".svelte",
      ".astro",
      ".html",
      ".css",
      ".scss",
      ".less",
      ".json",
      ".md",
      ".mdx",
    ];
    return sourceExtensions.includes(ext);
  }
}
