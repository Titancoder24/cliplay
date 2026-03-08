import { FileChangeEvent, FileChangeBatch } from "../types/events.js";

/** Options for the smart debouncer */
export interface DebounceOptions {
  /** Window in ms to group changes (default: 100) */
  window: number;
  /** Callback when a batch of changes is ready */
  onBatch: (batch: FileChangeBatch) => void;
  /** Callback for each individual change (optional) */
  onChange?: (event: FileChangeEvent) => void;
}

/**
 * Smart debouncer that groups rapid file change events into batches.
 * Can flush immediately for critical events.
 */
export class SmartDebouncer {
  private pending: FileChangeEvent[] = [];
  private timer: ReturnType<typeof setTimeout> | null = null;
  private batchStart: number = 0;
  private readonly options: DebounceOptions;

  constructor(options: DebounceOptions) {
    this.options = options;
  }

  /** Add a file change event to the current batch */
  add(event: FileChangeEvent): void {
    if (this.options.onChange) {
      this.options.onChange(event);
    }

    if (this.pending.length === 0) {
      this.batchStart = event.timestamp;
    }

    this.pending.push(event);

    // Reset the debounce timer
    if (this.timer) {
      clearTimeout(this.timer);
    }

    this.timer = setTimeout(() => {
      this.flush();
    }, this.options.window);
  }

  /** Immediately flush all pending events as a batch */
  flush(): void {
    if (this.timer) {
      clearTimeout(this.timer);
      this.timer = null;
    }

    if (this.pending.length === 0) return;

    const batch: FileChangeBatch = {
      changes: [...this.pending],
      startTimestamp: this.batchStart,
      endTimestamp: Date.now(),
    };

    this.pending = [];
    this.options.onBatch(batch);
  }

  /** Get the number of pending events */
  get pendingCount(): number {
    return this.pending.length;
  }

  /** Dispose of the debouncer and clear timers */
  dispose(): void {
    if (this.timer) {
      clearTimeout(this.timer);
      this.timer = null;
    }
    this.pending = [];
  }
}
