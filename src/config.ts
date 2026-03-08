import * as fs from "node:fs";
import * as path from "node:path";
import { AivConfig, DEFAULT_CONFIG } from "./types/config.js";
import * as logger from "./utils/logger.js";

/** Parsed CLI arguments */
export interface CliArgs {
  port?: number;
  open?: boolean;
  overlay?: boolean;
  framework?: string;
  watch?: string[];
  ignore?: string[];
  host?: string;
  quiet?: boolean;
  verbose?: boolean;
  config?: string;
  help?: boolean;
  version?: boolean;
}

/**
 * Resolve the final configuration by merging (in order of priority):
 * 1. Default config
 * 2. Config file (.aivrc.json or package.json#aiv)
 * 3. CLI arguments
 */
export function resolveConfig(
  projectRoot: string,
  cliArgs: CliArgs
): AivConfig {
  // Start with defaults
  const config: AivConfig = structuredClone(DEFAULT_CONFIG);

  // Load config file
  const fileConfig = loadConfigFile(projectRoot, cliArgs.config);
  if (fileConfig) {
    mergeConfig(config, fileConfig);
  }

  // Apply CLI arguments (highest priority)
  if (cliArgs.port !== undefined) config.port = cliArgs.port;
  if (cliArgs.open !== undefined) config.open = cliArgs.open;
  if (cliArgs.overlay !== undefined) config.overlay = cliArgs.overlay;
  if (cliArgs.framework !== undefined) config.framework = cliArgs.framework;
  if (cliArgs.watch !== undefined) config.watch = cliArgs.watch;
  if (cliArgs.ignore !== undefined) config.ignore = cliArgs.ignore;
  if (cliArgs.host !== undefined) config.host = cliArgs.host;
  if (cliArgs.quiet !== undefined) config.quiet = cliArgs.quiet;
  if (cliArgs.verbose !== undefined) config.verbose = cliArgs.verbose;

  return config;
}

/**
 * Load configuration from a file.
 * Searches for: .aivrc.json, .aivrc, package.json#aiv, or custom path.
 */
function loadConfigFile(
  projectRoot: string,
  customPath?: string
): Record<string, unknown> | null {
  const candidates = customPath
    ? [path.resolve(customPath)]
    : [
        path.join(projectRoot, ".aivrc.json"),
        path.join(projectRoot, ".aivrc"),
      ];

  for (const filePath of candidates) {
    try {
      if (fs.existsSync(filePath)) {
        const content = fs.readFileSync(filePath, "utf-8");
        const parsed = JSON.parse(content);
        logger.debug(`Loaded config from ${filePath}`);
        return parsed as Record<string, unknown>;
      }
    } catch (err) {
      logger.warn(
        `Failed to load config from ${filePath}: ${err instanceof Error ? err.message : String(err)}`
      );
    }
  }

  // Try package.json#aiv
  if (!customPath) {
    try {
      const pkgPath = path.join(projectRoot, "package.json");
      if (fs.existsSync(pkgPath)) {
        const content = fs.readFileSync(pkgPath, "utf-8");
        const pkg = JSON.parse(content);
        if (pkg.aiv && typeof pkg.aiv === "object") {
          logger.debug("Loaded config from package.json#aiv");
          return pkg.aiv as Record<string, unknown>;
        }
      }
    } catch {
      // Ignore package.json parse errors
    }
  }

  return null;
}

/**
 * Merge a partial config object into the target config.
 */
function mergeConfig(
  target: AivConfig,
  source: Record<string, unknown>
): void {
  if (typeof source.port === "number") target.port = source.port;
  if (typeof source.open === "boolean") target.open = source.open;
  if (typeof source.overlay === "boolean") target.overlay = source.overlay;
  if (typeof source.overlayPosition === "string") {
    target.overlayPosition = source.overlayPosition as "top" | "bottom";
  }
  if (typeof source.framework === "string") target.framework = source.framework;
  if (Array.isArray(source.watch)) target.watch = source.watch as string[];
  if (Array.isArray(source.ignore)) target.ignore = source.ignore as string[];
  if (typeof source.host === "string") target.host = source.host;

  // Merge nested ai config
  if (source.ai && typeof source.ai === "object") {
    const ai = source.ai as Record<string, unknown>;
    if (typeof ai.detectActivity === "boolean")
      target.ai.detectActivity = ai.detectActivity;
    if (typeof ai.rapidSaveThreshold === "number")
      target.ai.rapidSaveThreshold = ai.rapidSaveThreshold;
    if (typeof ai.rapidSaveMinFiles === "number")
      target.ai.rapidSaveMinFiles = ai.rapidSaveMinFiles;
  }

  // Merge nested server config
  if (source.server && typeof source.server === "object") {
    const server = source.server as Record<string, unknown>;
    if (typeof server.command === "string")
      target.server.command = server.command;
    if (typeof server.readyPattern === "string")
      target.server.readyPattern = server.readyPattern;
    if (server.env && typeof server.env === "object")
      target.server.env = server.env as Record<string, string>;
  }
}
