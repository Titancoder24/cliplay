import { CliArgs, resolveConfig } from "./config.js";
import { AivConfig } from "./types/config.js";
import { detectFramework, DetectionResult } from "./core/detector.js";
import { ProjectWatcher } from "./core/watcher.js";
import { DevServer } from "./core/server.js";
import { WebSocketBridge } from "./core/bridge.js";
import { AIActivityDetector } from "./core/ai-detector.js";
import { FileChangeBatch, FileChangeEvent } from "./types/events.js";
import { findAvailablePort } from "./utils/port.js";
import { getRelativePath } from "./utils/platform.js";
import * as logger from "./utils/logger.js";

/** Active instances for cleanup */
let activeWatcher: ProjectWatcher | null = null;
let activeServer: DevServer | null = null;
let activeBridge: WebSocketBridge | null = null;
let activeAIDetector: AIActivityDetector | null = null;

/**
 * Start the aiv tool.
 * This is the main entry point for both CLI and programmatic usage.
 */
export async function start(
  projectRoot: string,
  cliArgs: CliArgs = {}
): Promise<{ port: number; wsPort: number }> {
  // Resolve configuration
  const config = resolveConfig(projectRoot, cliArgs);

  logger.info("Starting aiv...");

  // Detect framework
  const detection = await detectFramework(projectRoot, config.framework);

  // Find WebSocket port (server port + 1)
  const preferredPort = config.port || detection.adapter.name === "static" ? 3000 : 0;
  const wsPortPreferred = (config.port || 3000) + 1;
  const wsPort = await findAvailablePort(wsPortPreferred, config.host);

  // Start WebSocket bridge
  const bridge = new WebSocketBridge();
  await bridge.start(wsPort, config.host);
  activeBridge = bridge;

  // Start the dev server
  const server = new DevServer({
    adapter: detection.adapter,
    projectRoot,
    port: config.port,
    host: config.host,
    overlayEnabled: config.overlay,
    wsPort,
  });
  activeServer = server;

  // Set up server event forwarding to WebSocket bridge
  server.on("ready", (port: number) => {
    bridge.broadcast({
      type: "server:status",
      status: "ready",
    });
    bridge.broadcast({
      type: "config:update",
      overlay: {
        framework: detection.displayName,
        position: config.overlayPosition,
      },
    });

    // Open browser
    if (config.open) {
      openBrowser(`http://${config.host}:${port}`);
    }
  });

  server.on("build:error", (errors) => {
    bridge.broadcast({
      type: "build:error",
      errors,
    });
  });

  server.on("build:success", () => {
    bridge.broadcast({
      type: "build:success",
      timestamp: Date.now(),
    });
  });

  server.on("crashed", () => {
    bridge.broadcast({
      type: "server:status",
      status: "restarting",
    });
  });

  // Notify starting
  bridge.broadcast({
    type: "server:status",
    status: "starting",
  });

  const serverPort = await server.start();

  // Start file watcher
  const watcher = new ProjectWatcher({
    projectRoot,
    additionalWatch: config.watch,
    additionalIgnore: config.ignore,
  });
  activeWatcher = watcher;

  // Set up AI activity detector
  const aiDetector = new AIActivityDetector({
    rapidSaveThreshold: config.ai.rapidSaveThreshold,
    rapidSaveMinFiles: config.ai.rapidSaveMinFiles,
  });
  activeAIDetector = aiDetector;

  // Wire up watcher → bridge and watcher → AI detector
  watcher.on("file:batch", (batch: FileChangeBatch) => {
    const files = batch.changes.map((c: FileChangeEvent) =>
      getRelativePath(c.path, projectRoot)
    );

    bridge.broadcast({
      type: "file:changed",
      files,
      timestamp: batch.endTimestamp,
    });

    // Feed to AI detector
    if (config.ai.detectActivity) {
      aiDetector.processBatch(batch);
    }
  });

  // Wire up AI detector → bridge
  aiDetector.on("ai:start", () => {
    bridge.broadcast({
      type: "ai:start",
      timestamp: Date.now(),
    });
  });

  aiDetector.on("ai:end", (event) => {
    bridge.broadcast({
      type: "ai:end",
      timestamp: Date.now(),
      filesChanged: event.filesChanged?.length ?? 0,
    });
  });

  watcher.start();

  logger.success(
    `Ready! Preview at http://${config.host}:${serverPort}`
  );
  logger.info(
    `WebSocket bridge on port ${wsPort}`
  );

  return { port: serverPort, wsPort };
}

/**
 * Stop all active components and clean up.
 */
export async function stop(): Promise<void> {
  const tasks: Promise<void>[] = [];

  if (activeAIDetector) {
    activeAIDetector.dispose();
    activeAIDetector = null;
  }

  if (activeWatcher) {
    tasks.push(activeWatcher.stop());
    activeWatcher = null;
  }

  if (activeServer) {
    tasks.push(activeServer.stop());
    activeServer = null;
  }

  if (activeBridge) {
    tasks.push(activeBridge.stop());
    activeBridge = null;
  }

  await Promise.allSettled(tasks);
}

/**
 * Open a URL in the default browser.
 */
function openBrowser(url: string): void {
  const { exec } = require("node:child_process");
  const platform = process.platform;

  let command: string;
  if (platform === "darwin") {
    command = `open "${url}"`;
  } else if (platform === "win32") {
    command = `start "" "${url}"`;
  } else {
    command = `xdg-open "${url}"`;
  }

  exec(command, (err: Error | null) => {
    if (err) {
      logger.debug(`Could not open browser: ${err.message}`);
      logger.info(`Open your browser to: ${url}`);
    }
  });
}

// Export types for programmatic usage
export type { AivConfig } from "./types/config.js";
export type { FrameworkAdapter, ServerConfig } from "./types/adapter.js";
export type {
  FileChangeEvent,
  FileChangeBatch,
  AIActivityEvent,
  BuildError,
  ServerMessage,
  ClientMessage,
} from "./types/events.js";
