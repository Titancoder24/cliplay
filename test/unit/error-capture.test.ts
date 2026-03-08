import { describe, it, expect } from "vitest";
import {
  parseErrors,
  hasErrors,
  isBuildSuccess,
} from "../../src/core/error-capture.js";

describe("error-capture", () => {
  describe("parseErrors", () => {
    it("should parse TypeScript errors (parenthesis format)", () => {
      const output = "src/app.ts(10,5): error TS2345: Argument of type 'string' is not assignable";
      const errors = parseErrors(output);
      expect(errors).toHaveLength(1);
      expect(errors[0].file).toBe("src/app.ts");
      expect(errors[0].line).toBe(10);
      expect(errors[0].column).toBe(5);
      expect(errors[0].source).toBe("typescript");
    });

    it("should parse TypeScript errors (colon format)", () => {
      const output = "src/app.ts:10:5 - error TS2345: Type mismatch";
      const errors = parseErrors(output);
      expect(errors).toHaveLength(1);
      expect(errors[0].file).toBe("src/app.ts");
      expect(errors[0].line).toBe(10);
      expect(errors[0].column).toBe(5);
      expect(errors[0].source).toBe("typescript");
    });

    it("should parse Webpack/Vite ERROR in format", () => {
      const output = "ERROR in ./src/index.tsx:5:10";
      const errors = parseErrors(output);
      expect(errors).toHaveLength(1);
      expect(errors[0].file).toBe("./src/index.tsx");
      expect(errors[0].line).toBe(5);
      expect(errors[0].source).toBe("build");
    });

    it("should parse SyntaxError format", () => {
      const output = "SyntaxError: /home/user/project/src/app.ts: Unexpected token (15:3)";
      const errors = parseErrors(output);
      expect(errors).toHaveLength(1);
      expect(errors[0].line).toBe(15);
      expect(errors[0].column).toBe(3);
    });

    it("should return empty array for clean output", () => {
      const output = "Compiled successfully in 1.2s";
      const errors = parseErrors(output);
      expect(errors).toHaveLength(0);
    });

    it("should parse multiple errors", () => {
      const output = [
        "src/a.ts(1,1): error TS2345: First error",
        "Some other output",
        "src/b.ts(5,10): error TS2322: Second error",
      ].join("\n");
      const errors = parseErrors(output);
      expect(errors).toHaveLength(2);
    });
  });

  describe("hasErrors", () => {
    it("should detect error keywords", () => {
      expect(hasErrors("ERROR in ./src/app.ts")).toBe(true);
      expect(hasErrors("SyntaxError: Unexpected token")).toBe(true);
      expect(hasErrors("Module not found: Can't resolve")).toBe(true);
      expect(hasErrors("Failed to compile")).toBe(true);
    });

    it("should not false-positive on clean output", () => {
      expect(hasErrors("Compiled successfully")).toBe(false);
      expect(hasErrors("Ready on http://localhost:3000")).toBe(false);
    });
  });

  describe("isBuildSuccess", () => {
    it("should detect success messages", () => {
      expect(isBuildSuccess("compiled successfully in 1.2s")).toBe(true);
      expect(isBuildSuccess("ready in 500ms")).toBe(true);
      expect(isBuildSuccess("built in 2.3s")).toBe(true);
    });

    it("should not false-positive on error output", () => {
      expect(isBuildSuccess("ERROR in ./src/app.ts")).toBe(false);
      expect(isBuildSuccess("Failed to compile")).toBe(false);
    });
  });
});
