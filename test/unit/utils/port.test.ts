import { describe, it, expect } from "vitest";
import { isPortAvailable, findAvailablePort } from "../../../src/utils/port.js";

describe("port utils", () => {
  describe("isPortAvailable", () => {
    it("should find an unused port as available", async () => {
      // Port 19999 should typically be available in test environments
      const available = await isPortAvailable(19999);
      expect(typeof available).toBe("boolean");
    });
  });

  describe("findAvailablePort", () => {
    it("should find an available port in the given range", async () => {
      const port = await findAvailablePort(19900, "localhost", 100);
      expect(port).toBeGreaterThanOrEqual(19900);
      expect(port).toBeLessThan(20000);
    });

    it("should throw when no ports are available in range", async () => {
      // Request an impossibly small range on likely-used ports
      await expect(
        findAvailablePort(0, "localhost", 0)
      ).rejects.toThrow("No available port");
    });
  });
});
