import { describe, it, expect, afterEach } from "vitest";
import {
  spawnProcess,
  killAllProcesses,
  getActiveProcessCount,
} from "../../../src/utils/process.js";

describe("process utils", () => {
  afterEach(async () => {
    await killAllProcesses();
  });

  it("should track spawned processes", () => {
    const child = spawnProcess("node", ["-e", "setTimeout(() => {}, 10000)"]);
    expect(getActiveProcessCount()).toBeGreaterThanOrEqual(1);
    child.kill();
  });

  it("should remove processes from tracking on exit", async () => {
    const child = spawnProcess("node", ["-e", "process.exit(0)"]);
    await new Promise<void>((resolve) => {
      child.on("exit", () => resolve());
    });
    // Small delay for cleanup
    await new Promise((r) => setTimeout(r, 50));
    expect(getActiveProcessCount()).toBe(0);
  });

  it("should kill all active processes", async () => {
    spawnProcess("node", ["-e", "setTimeout(() => {}, 10000)"]);
    spawnProcess("node", ["-e", "setTimeout(() => {}, 10000)"]);
    expect(getActiveProcessCount()).toBeGreaterThanOrEqual(2);
    await killAllProcesses();
    expect(getActiveProcessCount()).toBe(0);
  });
});
