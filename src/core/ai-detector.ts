import { EventEmitter } from "node:events";
import * as fs from "node:fs";
import * as path from "node:path";
import { FileChangeBatch, AIActivityEvent } from "../types/events.js";
import { ProjectWatcher } from "./watcher.js";
import * as logger from "../utils/logger.js";

/** Options for AI activity detection */
export interface AIDetectorOptions {
  /** Threshold in ms for rapid saves (default: 500) */
  rapidSaveThreshold: number;
  /** Minimum files for rapid-save detection (default: 4) */
  rapidSaveMinFiles: number;
  /** Quiet period in ms before declaring AI activity ended (default: 2000) */
  quietPeriod: number;
}

const DEFAULT_OPTIONS: AIDetectorOptions = {
  rapidSaveThreshold: 500,
  rapidSaveMinFiles: 4,
  quietPeriod: 2000,
};

/**
 * Detects when an AI coding agent is actively editing files
 * versus human editing, using heuristics like rapid multi-file saves.
 */
export class AIActivityDetector extends EventEmitter {
  private options: AIDetectorOptions;
  private isActive: boolean = false;
  private activityStartTime: number = 0;
  private filesChangedDuringActivity: string[] = [];
  private quietTimer: ReturnType<typeof setTimeout> | null = null;
  private detectedAgent: string | undefined;

  constructor(options: Partial<AIDetectorOptions> = {}) {
    super();
    this.options = { ...DEFAULT_OPTIONS, ...options };
  }

  /** Process a batch of file changes from the watcher */
  processBatch(batch: FileChangeBatch): void {
    const sourceChanges = batch.changes.filter((c) =>
      ProjectWatcher.isSourceFile(c.path)
    );

    if (sourceChanges.length === 0) return;

    // Check for rapid multi-file saves
    const duration = batch.endTimestamp - batch.startTimestamp;
    const isRapid =
      sourceChanges.length >= this.options.rapidSaveMinFiles &&
      duration <= this.options.rapidSaveThreshold;

    if (isRapid && !this.isActive) {
      this.startActivity();
    }

    if (this.isActive) {
      // Track files changed during this activity
      for (const change of sourceChanges) {
        if (!this.filesChangedDuringActivity.includes(change.path)) {
          this.filesChangedDuringActivity.push(change.path);
        }
      }

      // Reset the quiet timer
      this.resetQuietTimer();
    }
  }

  /** Start AI activity detection */
  private startActivity(): void {
    this.isActive = true;
    this.activityStartTime = Date.now();
    this.filesChangedDuringActivity = [];
    this.detectedAgent = this.detectAgent();

    const event: AIActivityEvent = {
      type: "ai:start",
      timestamp: this.activityStartTime,
      agent: this.detectedAgent,
    };

    logger.info(
      `AI activity detected${this.detectedAgent ? ` (${this.detectedAgent})` : ""}`
    );
    this.emit("ai:start", event);
  }

  /** End AI activity detection */
  private endActivity(): void {
    const now = Date.now();
    const duration = now - this.activityStartTime;

    const event: AIActivityEvent = {
      type: "ai:end",
      timestamp: now,
      agent: this.detectedAgent,
      filesChanged: [...this.filesChangedDuringActivity],
      duration,
    };

    logger.info(
      `AI activity ended: ${this.filesChangedDuringActivity.length} files in ${(duration / 1000).toFixed(1)}s`
    );

    this.isActive = false;
    this.filesChangedDuringActivity = [];
    this.detectedAgent = undefined;
    this.emit("ai:end", event);
  }

  /** Reset the quiet period timer */
  private resetQuietTimer(): void {
    if (this.quietTimer) {
      clearTimeout(this.quietTimer);
    }

    this.quietTimer = setTimeout(() => {
      if (this.isActive) {
        this.endActivity();
      }
    }, this.options.quietPeriod);
  }

  /** Try to detect which AI agent is running */
  private detectAgent(): string | undefined {
    const cwd = process.cwd();

    // Claude Code artifacts
    if (fs.existsSync(path.join(cwd, ".claude"))) {
      return "claude-code";
    }

    // Aider artifacts
    try {
      const files = fs.readdirSync(cwd);
      if (files.some((f) => f.startsWith(".aider"))) {
        return "aider";
      }
    } catch {
      // Ignore read errors
    }

    return undefined;
  }

  /** Check if AI activity is currently detected */
  getIsActive(): boolean {
    return this.isActive;
  }

  /** Get the current detected agent name */
  getDetectedAgent(): string | undefined {
    return this.detectedAgent;
  }

  /** Get files changed during current activity */
  getFilesChanged(): string[] {
    return [...this.filesChangedDuringActivity];
  }

  /** Clean up timers */
  dispose(): void {
    if (this.quietTimer) {
      clearTimeout(this.quietTimer);
      this.quietTimer = null;
    }
  }
}
