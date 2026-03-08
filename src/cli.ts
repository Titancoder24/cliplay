#!/usr/bin/env node

import mri from "mri";
import { start, stop } from "./index.js";
import { CliArgs } from "./config.js";
import { resolveProjectRoot } from "./utils/platform.js";
import * as logger from "./utils/logger.js";

const VERSION = "1.0.0";

const HELP_TEXT = `
  aiv — See what your AI just built.

  Usage: aiv [options]

  Options:
    --port, -p <number>       Preview port (default: auto-detect 3000-3099)
    --no-open                 Don't auto-open browser
    --no-overlay              Disable status overlay
    --framework, -f <name>    Force framework (vite|next|astro|remix|nuxt|sveltekit|static)
    --watch <glob>            Additional watch patterns
    --ignore <glob>           Additional ignore patterns
    --host <address>          Bind address (default: localhost, use 0.0.0.0 for network)
    --quiet, -q               Suppress terminal output
    --verbose, -v             Verbose logging
    --config <path>           Path to config file
    --version                 Print version
    --help, -h                Show this help

  Examples:
    aiv                       Start with auto-detection
    aiv --port 4000           Use port 4000
    aiv -f next               Force Next.js adapter
    aiv --no-overlay          Run without the status bar
`;

/** Parse CLI arguments */
function parseArgs(argv: string[]): CliArgs {
  const args = mri(argv, {
    alias: {
      p: "port",
      f: "framework",
      q: "quiet",
      v: "verbose",
      h: "help",
    },
    boolean: ["open", "overlay", "quiet", "verbose", "help", "version"],
    default: {
      open: true,
      overlay: true,
    },
  });

  const parsed: CliArgs = {};

  if (args.port !== undefined) parsed.port = parseInt(String(args.port), 10);
  if (args.open !== undefined) parsed.open = args.open as boolean;
  if (args.overlay !== undefined) parsed.overlay = args.overlay as boolean;
  if (args.framework !== undefined) parsed.framework = String(args.framework);
  if (args.host !== undefined) parsed.host = String(args.host);
  if (args.quiet !== undefined) parsed.quiet = args.quiet as boolean;
  if (args.verbose !== undefined) parsed.verbose = args.verbose as boolean;
  if (args.config !== undefined) parsed.config = String(args.config);
  if (args.help) parsed.help = true;
  if (args.version) parsed.version = true;

  // Handle watch/ignore as arrays
  if (args.watch) {
    parsed.watch = Array.isArray(args.watch)
      ? (args.watch as string[])
      : [String(args.watch)];
  }
  if (args.ignore) {
    parsed.ignore = Array.isArray(args.ignore)
      ? (args.ignore as string[])
      : [String(args.ignore)];
  }

  return parsed;
}

/** Main CLI entry point */
async function main(): Promise<void> {
  // Check Node.js version
  const nodeVersion = parseInt(process.versions.node.split(".")[0], 10);
  if (nodeVersion < 18) {
    console.error("aiv requires Node.js 18 or later. Current version: " + process.versions.node);
    process.exit(2);
  }

  const args = parseArgs(process.argv.slice(2));

  // Handle --version
  if (args.version) {
    console.log(VERSION);
    process.exit(0);
  }

  // Handle --help
  if (args.help) {
    console.log(HELP_TEXT);
    process.exit(0);
  }

  // Set log level
  if (args.quiet) {
    logger.setLogLevel("error");
  } else if (args.verbose) {
    logger.setLogLevel("debug");
  }

  // Resolve project root
  const projectRoot = resolveProjectRoot(process.cwd());
  logger.debug(`Project root: ${projectRoot}`);

  // Warn about network exposure
  if (args.host === "0.0.0.0") {
    logger.warn(
      "Binding to 0.0.0.0 — the preview will be accessible from your network"
    );
  }

  // Handle graceful shutdown
  let shuttingDown = false;
  const shutdown = async () => {
    if (shuttingDown) return;
    shuttingDown = true;
    logger.info("Shutting down...");
    await stop();
    process.exit(0);
  };

  process.on("SIGINT", shutdown);
  process.on("SIGTERM", shutdown);

  try {
    await start(projectRoot, args);
  } catch (err) {
    logger.error(
      `Fatal error: ${err instanceof Error ? err.message : String(err)}`
    );
    process.exit(1);
  }
}

main().catch((err) => {
  console.error("Unexpected error:", err);
  process.exit(1);
});
