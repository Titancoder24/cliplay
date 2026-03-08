import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import * as fs from "node:fs";
import * as path from "node:path";
import { detectFramework, hasDependency, hasConfigFile, readPackageJson } from "../../src/core/detector.js";

// Mock fs module
vi.mock("node:fs");

describe("detector", () => {
  beforeEach(() => {
    vi.resetAllMocks();
  });

  describe("readPackageJson", () => {
    it("should return null when package.json does not exist", () => {
      vi.mocked(fs.existsSync).mockReturnValue(false);
      expect(readPackageJson("/tmp/project")).toBeNull();
    });

    it("should parse and return package.json contents", () => {
      vi.mocked(fs.existsSync).mockReturnValue(true);
      vi.mocked(fs.readFileSync).mockReturnValue(
        JSON.stringify({ name: "test", dependencies: { react: "^18" } })
      );
      const pkg = readPackageJson("/tmp/project");
      expect(pkg).toBeDefined();
      expect(pkg!.name).toBe("test");
    });

    it("should return null for invalid JSON", () => {
      vi.mocked(fs.existsSync).mockReturnValue(true);
      vi.mocked(fs.readFileSync).mockReturnValue("not json");
      expect(readPackageJson("/tmp/project")).toBeNull();
    });
  });

  describe("hasDependency", () => {
    it("should find package in dependencies", () => {
      vi.mocked(fs.existsSync).mockReturnValue(true);
      vi.mocked(fs.readFileSync).mockReturnValue(
        JSON.stringify({ dependencies: { next: "^14" } })
      );
      expect(hasDependency("/tmp/project", "next")).toBe(true);
    });

    it("should find package in devDependencies", () => {
      vi.mocked(fs.existsSync).mockReturnValue(true);
      vi.mocked(fs.readFileSync).mockReturnValue(
        JSON.stringify({ devDependencies: { vite: "^5" } })
      );
      expect(hasDependency("/tmp/project", "vite")).toBe(true);
    });

    it("should return false when package not found", () => {
      vi.mocked(fs.existsSync).mockReturnValue(true);
      vi.mocked(fs.readFileSync).mockReturnValue(
        JSON.stringify({ dependencies: { react: "^18" } })
      );
      expect(hasDependency("/tmp/project", "vue")).toBe(false);
    });

    it("should return false when no package.json", () => {
      vi.mocked(fs.existsSync).mockReturnValue(false);
      expect(hasDependency("/tmp/project", "react")).toBe(false);
    });
  });

  describe("hasConfigFile", () => {
    it("should find exact config file", () => {
      vi.mocked(fs.existsSync).mockImplementation((p) =>
        String(p).endsWith("next.config.js")
      );
      expect(hasConfigFile("/tmp/project", ["next.config.*"])).toBe(true);
    });

    it("should return false when no config file exists", () => {
      vi.mocked(fs.existsSync).mockReturnValue(false);
      expect(hasConfigFile("/tmp/project", ["vite.config.*"])).toBe(false);
    });

    it("should check multiple patterns", () => {
      vi.mocked(fs.existsSync).mockImplementation((p) =>
        String(p).endsWith("astro.config.mjs")
      );
      expect(
        hasConfigFile("/tmp/project", ["vite.config.*", "astro.config.*"])
      ).toBe(true);
    });
  });

  describe("detectFramework", () => {
    it("should detect Next.js from dependencies", async () => {
      vi.mocked(fs.existsSync).mockImplementation((p) =>
        String(p).endsWith("package.json")
      );
      vi.mocked(fs.readFileSync).mockReturnValue(
        JSON.stringify({ dependencies: { next: "^14", react: "^18" } })
      );
      const result = await detectFramework("/tmp/project");
      expect(result.framework).toBe("next");
      expect(result.displayName).toBe("Next.js");
    });

    it("should detect Vite from dependencies", async () => {
      vi.mocked(fs.existsSync).mockImplementation((p) =>
        String(p).endsWith("package.json")
      );
      vi.mocked(fs.readFileSync).mockReturnValue(
        JSON.stringify({
          dependencies: { react: "^18" },
          devDependencies: { vite: "^5" },
        })
      );
      const result = await detectFramework("/tmp/project");
      expect(result.framework).toBe("vite");
    });

    it("should use forced framework when specified", async () => {
      vi.mocked(fs.existsSync).mockReturnValue(false);
      const result = await detectFramework("/tmp/project", "next");
      expect(result.framework).toBe("next");
    });

    it("should fall back to static when nothing is detected", async () => {
      vi.mocked(fs.existsSync).mockReturnValue(false);
      vi.mocked(fs.readFileSync).mockReturnValue("{}");
      const result = await detectFramework("/tmp/project");
      expect(result.framework).toBe("static");
    });
  });
});
