import { describe, it, expect, vi, beforeEach } from "vitest";
import * as fs from "node:fs";
import { resolveConfig } from "../../src/config.js";

vi.mock("node:fs");

describe("resolveConfig", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    vi.mocked(fs.existsSync).mockReturnValue(false);
  });

  it("should return default config with no overrides", () => {
    const config = resolveConfig("/tmp/project", {});
    expect(config.port).toBe(0);
    expect(config.open).toBe(true);
    expect(config.overlay).toBe(true);
    expect(config.framework).toBe("auto");
    expect(config.host).toBe("localhost");
    expect(config.ai.detectActivity).toBe(true);
  });

  it("should apply CLI args over defaults", () => {
    const config = resolveConfig("/tmp/project", {
      port: 4000,
      open: false,
      framework: "next",
      host: "0.0.0.0",
    });
    expect(config.port).toBe(4000);
    expect(config.open).toBe(false);
    expect(config.framework).toBe("next");
    expect(config.host).toBe("0.0.0.0");
  });

  it("should apply quiet and verbose flags", () => {
    const config = resolveConfig("/tmp/project", { quiet: true });
    expect(config.quiet).toBe(true);

    const config2 = resolveConfig("/tmp/project", { verbose: true });
    expect(config2.verbose).toBe(true);
  });

  it("should apply watch and ignore patterns", () => {
    const config = resolveConfig("/tmp/project", {
      watch: ["custom/**"],
      ignore: ["*.log"],
    });
    expect(config.watch).toEqual(["custom/**"]);
    expect(config.ignore).toEqual(["*.log"]);
  });

  it("should load config from .aivrc.json", () => {
    vi.mocked(fs.existsSync).mockImplementation((p) =>
      String(p).endsWith(".aivrc.json")
    );
    vi.mocked(fs.readFileSync).mockReturnValue(
      JSON.stringify({ port: 5000, framework: "vite" })
    );

    const config = resolveConfig("/tmp/project", {});
    expect(config.port).toBe(5000);
    expect(config.framework).toBe("vite");
  });

  it("should override config file with CLI args", () => {
    vi.mocked(fs.existsSync).mockImplementation((p) =>
      String(p).endsWith(".aivrc.json")
    );
    vi.mocked(fs.readFileSync).mockReturnValue(
      JSON.stringify({ port: 5000, framework: "vite" })
    );

    const config = resolveConfig("/tmp/project", { port: 8080 });
    expect(config.port).toBe(8080);
    expect(config.framework).toBe("vite"); // From config file
  });

  it("should load config from package.json#aiv", () => {
    vi.mocked(fs.existsSync).mockImplementation((p) =>
      String(p).endsWith("package.json")
    );
    vi.mocked(fs.readFileSync).mockReturnValue(
      JSON.stringify({
        name: "my-project",
        aiv: { port: 3333, overlay: false },
      })
    );

    const config = resolveConfig("/tmp/project", {});
    expect(config.port).toBe(3333);
    expect(config.overlay).toBe(false);
  });
});
