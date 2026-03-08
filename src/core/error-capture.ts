import { BuildError } from "../types/events.js";

/**
 * Common error patterns across different build tools.
 * Each pattern extracts file, line, column, and message.
 */
interface ErrorPattern {
  /** Name of the error source */
  source: BuildError["source"];
  /** Regex to match error output */
  pattern: RegExp;
  /** Extract error fields from regex match */
  extract: (match: RegExpMatchArray) => Partial<BuildError>;
}

const ERROR_PATTERNS: ErrorPattern[] = [
  // TypeScript errors: src/file.ts(10,5): error TS2345: ...
  {
    source: "typescript",
    pattern:
      /(.+?)\((\d+),(\d+)\):\s*error\s+TS\d+:\s*(.+)/,
    extract: (m) => ({
      file: m[1],
      line: parseInt(m[2], 10),
      column: parseInt(m[3], 10),
      message: m[4],
    }),
  },
  // TypeScript errors (Vite style): src/file.ts:10:5 - error TS2345: ...
  {
    source: "typescript",
    pattern:
      /(.+?):(\d+):(\d+)\s*-\s*error\s+TS\d+:\s*(.+)/,
    extract: (m) => ({
      file: m[1],
      line: parseInt(m[2], 10),
      column: parseInt(m[3], 10),
      message: m[4],
    }),
  },
  // ESLint errors: /path/file.ts:10:5: Error: ...
  {
    source: "eslint",
    pattern: /(.+?):(\d+):(\d+):\s*(Error|Warning):\s*(.+)/,
    extract: (m) => ({
      file: m[1],
      line: parseInt(m[2], 10),
      column: parseInt(m[3], 10),
      message: m[5],
      severity: m[4].toLowerCase() === "warning" ? "warning" : "error",
    }),
  },
  // Vite/Webpack build errors: ERROR in ./src/file.ts:10:5
  {
    source: "build",
    pattern: /ERROR\s+in\s+(.+?):(\d+):(\d+)/,
    extract: (m) => ({
      file: m[1],
      line: parseInt(m[2], 10),
      column: parseInt(m[3], 10),
    }),
  },
  // Module not found: Can't resolve 'module' in '/path'
  {
    source: "build",
    pattern: /Module not found:\s*(?:Error:\s*)?(?:Can't resolve\s*)?'?(.+?)'?\s+in\s+'?(.+?)'?$/,
    extract: (m) => ({
      file: m[2],
      line: 0,
      column: 0,
      message: `Module not found: ${m[1]}`,
    }),
  },
  // SyntaxError: /path/file.ts: Unexpected token (10:5)
  {
    source: "build",
    pattern: /SyntaxError:\s*(.+?):\s*(.+?)\s*\((\d+):(\d+)\)/,
    extract: (m) => ({
      file: m[1],
      line: parseInt(m[3], 10),
      column: parseInt(m[4], 10),
      message: m[2],
    }),
  },
  // Generic file:line:col pattern
  {
    source: "build",
    pattern: /^(.+?):(\d+):(\d+):\s*(?:error|Error):\s*(.+)/m,
    extract: (m) => ({
      file: m[1],
      line: parseInt(m[2], 10),
      column: parseInt(m[3], 10),
      message: m[4],
    }),
  },
];

/**
 * Parse error output from a dev server's stdout/stderr.
 * Returns all errors found in the output.
 */
export function parseErrors(output: string): BuildError[] {
  const errors: BuildError[] = [];
  const lines = output.split("\n");

  for (const line of lines) {
    for (const { source, pattern, extract } of ERROR_PATTERNS) {
      const match = line.match(pattern);
      if (match) {
        const extracted = extract(match);
        errors.push({
          file: extracted.file ?? "unknown",
          line: extracted.line ?? 0,
          column: extracted.column ?? 0,
          message: extracted.message ?? line.trim(),
          severity: extracted.severity ?? "error",
          source,
        });
        break; // Only match one pattern per line
      }
    }
  }

  return errors;
}

/**
 * Check if output contains any error indicators.
 * Quick check before doing full parsing.
 */
export function hasErrors(output: string): boolean {
  const errorIndicators = [
    "error",
    "ERROR",
    "Error",
    "SyntaxError",
    "TypeError",
    "ReferenceError",
    "Module not found",
    "Failed to compile",
    "Build failed",
  ];
  return errorIndicators.some((indicator) => output.includes(indicator));
}

/**
 * Check if output indicates a successful build.
 */
export function isBuildSuccess(output: string): boolean {
  const successIndicators = [
    "compiled successfully",
    "build completed",
    "ready in",
    "built in",
    "compiled client and server",
  ];
  const lower = output.toLowerCase();
  return successIndicators.some((indicator) => lower.includes(indicator));
}
