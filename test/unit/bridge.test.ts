import { describe, it, expect, beforeEach, afterEach } from "vitest";
import { WebSocketBridge } from "../../src/core/bridge.js";

describe("WebSocketBridge", () => {
  let bridge: WebSocketBridge;

  beforeEach(() => {
    bridge = new WebSocketBridge();
  });

  afterEach(async () => {
    await bridge.stop();
  });

  it("should initialize with zero clients", () => {
    expect(bridge.getClientCount()).toBe(0);
  });

  it("should start on a given port", async () => {
    await bridge.start(19876, "localhost");
    expect(bridge.getPort()).toBe(19876);
  });

  it("should buffer messages when no clients connected", async () => {
    await bridge.start(19877, "localhost");
    // Should not throw
    bridge.broadcast({
      type: "server:status",
      status: "ready",
    });
    bridge.broadcast({
      type: "file:changed",
      files: ["src/app.ts"],
      timestamp: Date.now(),
    });
    expect(bridge.getClientCount()).toBe(0);
  });

  it("should stop cleanly", async () => {
    await bridge.start(19878, "localhost");
    await bridge.stop();
    // Should not throw on double stop
    await bridge.stop();
  });
});
