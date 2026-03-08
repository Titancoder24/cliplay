import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { ProjectWatcher } from "../../src/core/watcher.js";

describe("ProjectWatcher", () => {
  it("should be constructable with default options", () => {
    const watcher = new ProjectWatcher({
      projectRoot: "/tmp/test-project",
    });
    expect(watcher).toBeDefined();
  });

  it("should accept custom debounce window", () => {
    const watcher = new ProjectWatcher({
      projectRoot: "/tmp/test-project",
      debounceWindow: 200,
    });
    expect(watcher).toBeDefined();
  });

  it("should accept additional watch and ignore patterns", () => {
    const watcher = new ProjectWatcher({
      projectRoot: "/tmp/test-project",
      additionalWatch: ["custom/**"],
      additionalIgnore: ["*.log"],
    });
    expect(watcher).toBeDefined();
  });

  describe("isSourceFile", () => {
    it("should identify TypeScript files as source", () => {
      expect(ProjectWatcher.isSourceFile("app.ts")).toBe(true);
      expect(ProjectWatcher.isSourceFile("component.tsx")).toBe(true);
    });

    it("should identify JavaScript files as source", () => {
      expect(ProjectWatcher.isSourceFile("main.js")).toBe(true);
      expect(ProjectWatcher.isSourceFile("app.jsx")).toBe(true);
    });

    it("should identify framework files as source", () => {
      expect(ProjectWatcher.isSourceFile("App.vue")).toBe(true);
      expect(ProjectWatcher.isSourceFile("Page.svelte")).toBe(true);
      expect(ProjectWatcher.isSourceFile("Layout.astro")).toBe(true);
    });

    it("should identify style files as source", () => {
      expect(ProjectWatcher.isSourceFile("styles.css")).toBe(true);
      expect(ProjectWatcher.isSourceFile("app.scss")).toBe(true);
      expect(ProjectWatcher.isSourceFile("theme.less")).toBe(true);
    });

    it("should identify HTML and JSON as source", () => {
      expect(ProjectWatcher.isSourceFile("index.html")).toBe(true);
      expect(ProjectWatcher.isSourceFile("data.json")).toBe(true);
    });

    it("should not identify binary files as source", () => {
      expect(ProjectWatcher.isSourceFile("image.png")).toBe(false);
      expect(ProjectWatcher.isSourceFile("font.woff2")).toBe(false);
      expect(ProjectWatcher.isSourceFile("file.pdf")).toBe(false);
    });

    it("should not identify compiled files as source", () => {
      expect(ProjectWatcher.isSourceFile("bundle.map")).toBe(false);
      expect(ProjectWatcher.isSourceFile("lockfile.lock")).toBe(false);
    });
  });
});
