import { describe, it, expect } from "vitest";
import { DevServer } from "../../src/core/server.js";
import { StaticAdapter } from "../../src/adapters/static.js";

describe("DevServer", () => {
  it("should be constructable", () => {
    const server = new DevServer({
      adapter: new StaticAdapter(),
      projectRoot: "/tmp/test-project",
      port: 3000,
      host: "localhost",
      overlayEnabled: true,
      wsPort: 3001,
    });
    expect(server).toBeDefined();
  });

  it("should initially have port 0", () => {
    const server = new DevServer({
      adapter: new StaticAdapter(),
      projectRoot: "/tmp/test-project",
      port: 3000,
      host: "localhost",
      overlayEnabled: true,
      wsPort: 3001,
    });
    expect(server.getPort()).toBe(0);
  });

  it("should stop cleanly without starting", async () => {
    const server = new DevServer({
      adapter: new StaticAdapter(),
      projectRoot: "/tmp/test-project",
      port: 0,
      host: "localhost",
      overlayEnabled: false,
      wsPort: 3001,
    });
    // Should not throw
    await server.stop();
  });
});
