import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { AIActivityDetector } from "../../src/core/ai-detector.js";
import { FileChangeBatch } from "../../src/types/events.js";

describe("AIActivityDetector", () => {
  let detector: AIActivityDetector;

  beforeEach(() => {
    detector = new AIActivityDetector({
      rapidSaveThreshold: 500,
      rapidSaveMinFiles: 4,
      quietPeriod: 100, // Short for testing
    });
  });

  afterEach(() => {
    detector.dispose();
  });

  it("should start inactive", () => {
    expect(detector.getIsActive()).toBe(false);
    expect(detector.getDetectedAgent()).toBeUndefined();
  });

  it("should not trigger for small batches", () => {
    const startSpy = vi.fn();
    detector.on("ai:start", startSpy);

    const batch: FileChangeBatch = {
      changes: [
        { path: "src/app.ts", type: "change", timestamp: 1000 },
        { path: "src/main.ts", type: "change", timestamp: 1050 },
      ],
      startTimestamp: 1000,
      endTimestamp: 1050,
    };

    detector.processBatch(batch);
    expect(startSpy).not.toHaveBeenCalled();
    expect(detector.getIsActive()).toBe(false);
  });

  it("should trigger for rapid multi-file saves", () => {
    const startSpy = vi.fn();
    detector.on("ai:start", startSpy);

    const now = Date.now();
    const batch: FileChangeBatch = {
      changes: [
        { path: "src/a.ts", type: "change", timestamp: now },
        { path: "src/b.ts", type: "change", timestamp: now + 50 },
        { path: "src/c.tsx", type: "change", timestamp: now + 100 },
        { path: "src/d.css", type: "change", timestamp: now + 150 },
        { path: "src/e.ts", type: "add", timestamp: now + 200 },
      ],
      startTimestamp: now,
      endTimestamp: now + 200,
    };

    detector.processBatch(batch);
    expect(startSpy).toHaveBeenCalledTimes(1);
    expect(detector.getIsActive()).toBe(true);
  });

  it("should end activity after quiet period", async () => {
    const endSpy = vi.fn();
    detector.on("ai:end", endSpy);

    const now = Date.now();
    const batch: FileChangeBatch = {
      changes: [
        { path: "src/a.ts", type: "change", timestamp: now },
        { path: "src/b.ts", type: "change", timestamp: now + 10 },
        { path: "src/c.tsx", type: "change", timestamp: now + 20 },
        { path: "src/d.css", type: "change", timestamp: now + 30 },
      ],
      startTimestamp: now,
      endTimestamp: now + 30,
    };

    detector.processBatch(batch);
    expect(detector.getIsActive()).toBe(true);

    // Wait for quiet period to expire
    await new Promise((resolve) => setTimeout(resolve, 200));
    expect(endSpy).toHaveBeenCalledTimes(1);
    expect(detector.getIsActive()).toBe(false);
  });

  it("should ignore non-source file changes", () => {
    const startSpy = vi.fn();
    detector.on("ai:start", startSpy);

    const now = Date.now();
    const batch: FileChangeBatch = {
      changes: [
        { path: "image.png", type: "change", timestamp: now },
        { path: "font.woff2", type: "change", timestamp: now + 10 },
        { path: "data.bin", type: "change", timestamp: now + 20 },
        { path: "output.pdf", type: "change", timestamp: now + 30 },
      ],
      startTimestamp: now,
      endTimestamp: now + 30,
    };

    detector.processBatch(batch);
    expect(startSpy).not.toHaveBeenCalled();
  });

  it("should track files changed during activity", () => {
    const now = Date.now();
    const batch: FileChangeBatch = {
      changes: [
        { path: "src/a.ts", type: "change", timestamp: now },
        { path: "src/b.ts", type: "change", timestamp: now + 10 },
        { path: "src/c.tsx", type: "change", timestamp: now + 20 },
        { path: "src/d.css", type: "change", timestamp: now + 30 },
      ],
      startTimestamp: now,
      endTimestamp: now + 30,
    };

    detector.processBatch(batch);
    expect(detector.getFilesChanged()).toHaveLength(4);
    expect(detector.getFilesChanged()).toContain("src/a.ts");
  });
});
