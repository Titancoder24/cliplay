import { describe, it, expect } from "vitest";
import {
  normalizePath,
  getRelativePath,
  isWindows,
} from "../../../src/utils/platform.js";

describe("platform utils", () => {
  describe("normalizePath", () => {
    it("should convert backslashes to forward slashes", () => {
      expect(normalizePath("src\\components\\App.tsx")).toBe(
        "src/components/App.tsx"
      );
    });

    it("should leave forward slashes unchanged", () => {
      expect(normalizePath("src/components/App.tsx")).toBe(
        "src/components/App.tsx"
      );
    });

    it("should handle Windows drive letters", () => {
      expect(normalizePath("C:\\Users\\dev\\project")).toBe(
        "C:/Users/dev/project"
      );
    });

    it("should handle empty string", () => {
      expect(normalizePath("")).toBe("");
    });
  });

  describe("getRelativePath", () => {
    it("should return relative path from project root", () => {
      const result = getRelativePath(
        "/home/user/project/src/app.ts",
        "/home/user/project"
      );
      expect(result).toBe("src/app.ts");
    });

    it("should normalize backslashes in result", () => {
      const result = getRelativePath(
        "/home/user/project/src/components/App.tsx",
        "/home/user/project"
      );
      expect(result).not.toContain("\\");
    });
  });

  describe("isWindows", () => {
    it("should return a boolean", () => {
      expect(typeof isWindows()).toBe("boolean");
    });
  });
});
