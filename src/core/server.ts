import { ChildProcess } from "node:child_process";
import { EventEmitter } from "node:events";
import * as http from "node:http";
import * as fs from "node:fs";
import * as path from "node:path";
import { ServerConfig, FrameworkAdapter } from "../types/adapter.js";
import { BuildError } from "../types/events.js";
import { spawnProcess, killProcessTree } from "../utils/process.js";
import { findAvailablePort } from "../utils/port.js";
import { parseErrors, hasErrors, isBuildSuccess } from "./error-capture.js";
import * as logger from "../utils/logger.js";

/** Maximum restart attempts before giving up */
const MAX_RESTARTS = 5;

/** Server orchestrator events */
export interface ServerEvents {
  ready: (port: number) => void;
  error: (errors: BuildError[]) => void;
  "build:success": () => void;
  "build:error": (errors: BuildError[]) => void;
  crashed: (code: number | null) => void;
  output: (data: string) => void;
}

/** Options for the dev server orchestrator */
export interface DevServerOptions {
  /** Framework adapter */
  adapter: FrameworkAdapter;
  /** Project root directory */
  projectRoot: string;
  /** Preferred port */
  port: number;
  /** Host to bind to */
  host: string;
  /** Overlay injection enabled */
  overlayEnabled: boolean;
  /** WebSocket port for overlay */
  wsPort: number;
}

/**
 * Orchestrates the framework's dev server as a child process.
 * Handles startup, crash recovery, error capture, and overlay injection.
 */
export class DevServer extends EventEmitter {
  private child: ChildProcess | null = null;
  private serverConfig: ServerConfig | null = null;
  private actualPort: number = 0;
  private restartCount: number = 0;
  private restartTimer: ReturnType<typeof setTimeout> | null = null;
  private isShuttingDown: boolean = false;
  private readonly options: DevServerOptions;
  private staticServer: http.Server | null = null;

  constructor(options: DevServerOptions) {
    super();
    this.options = options;
  }

  /** Get the actual port the dev server is running on */
  getPort(): number {
    return this.actualPort;
  }

  /** Start the dev server */
  async start(): Promise<number> {
    const { adapter, projectRoot, port, host } = this.options;

    // Get server configuration from the adapter
    this.serverConfig = await adapter.getServerConfig(projectRoot);

    // Find an available port
    const preferredPort = port || this.serverConfig.defaultPort;
    this.actualPort = await findAvailablePort(preferredPort, host);

    logger.info(
      `Starting ${adapter.displayName} dev server on port ${this.actualPort}...`
    );

    // For static adapter, use built-in HTTP server
    if (adapter.name === "static") {
      await this.startStaticServer();
      return this.actualPort;
    }

    // Spawn the dev server process
    await this.spawnServer();

    return this.actualPort;
  }

  /** Spawn the framework dev server process */
  private async spawnServer(): Promise<void> {
    if (!this.serverConfig) return;

    const { host } = this.options;
    const config = this.serverConfig;

    // Replace port placeholder in args
    const args = config.args.map((arg) =>
      arg.replace("{port}", String(this.actualPort))
    );

    // Set up environment
    const env: Record<string, string> = {
      ...process.env as Record<string, string>,
      ...config.env,
      PORT: String(this.actualPort),
    };

    this.child = spawnProcess(config.command, args, {
      cwd: config.cwd,
      env,
      stdio: "pipe",
      detached: process.platform !== "win32",
    });

    let outputBuffer = "";

    // Monitor stdout for ready pattern and errors
    this.child.stdout?.on("data", (data: Buffer) => {
      const output = data.toString();
      outputBuffer += output;
      this.emit("output", output);

      // Check for server ready
      if (config.readyPattern.test(output) || config.readyPattern.test(outputBuffer)) {
        logger.success(`Dev server ready on port ${this.actualPort}`);
        this.restartCount = 0;
        this.emit("ready", this.actualPort);
      }

      // Check for build success
      if (isBuildSuccess(output)) {
        this.emit("build:success");
      }
    });

    // Monitor stderr for errors
    this.child.stderr?.on("data", (data: Buffer) => {
      const output = data.toString();
      this.emit("output", output);

      if (hasErrors(output)) {
        const errors = parseErrors(output);
        if (errors.length > 0) {
          this.emit("build:error", errors);
        }
      }
    });

    // Handle process exit
    this.child.on("exit", (code) => {
      if (this.isShuttingDown) return;

      if (code !== 0 && code !== null) {
        logger.warn(`Dev server exited with code ${code}`);
        this.emit("crashed", code);
        this.scheduleRestart();
      }
    });

    this.child.on("error", (err) => {
      logger.error(`Failed to start dev server: ${err.message}`);
      this.emit("crashed", null);
    });
  }

  /** Start a simple static file server */
  private async startStaticServer(): Promise<void> {
    const { projectRoot, host } = this.options;
    const wsPort = this.options.wsPort;

    return new Promise((resolve, reject) => {
      this.staticServer = http.createServer((req, res) => {
        const url = req.url === "/" ? "/index.html" : req.url ?? "/index.html";
        const filePath = path.join(projectRoot, decodeURIComponent(url));

        // Security: prevent path traversal
        if (!filePath.startsWith(projectRoot)) {
          res.writeHead(403);
          res.end("Forbidden");
          return;
        }

        // Try to serve the file
        fs.readFile(filePath, (err, data) => {
          if (err) {
            if (err.code === "ENOENT") {
              // Try index.html for SPA routing
              const indexPath = path.join(projectRoot, "index.html");
              fs.readFile(indexPath, (err2, indexData) => {
                if (err2) {
                  res.writeHead(404);
                  res.end("Not Found");
                  return;
                }
                res.writeHead(200, { "Content-Type": "text/html" });
                res.end(this.injectOverlayIntoHtml(indexData.toString(), wsPort));
              });
              return;
            }
            res.writeHead(500);
            res.end("Internal Server Error");
            return;
          }

          const contentType = getContentType(filePath);
          res.writeHead(200, { "Content-Type": contentType });

          // Inject overlay into HTML responses
          if (contentType === "text/html" && this.options.overlayEnabled) {
            res.end(this.injectOverlayIntoHtml(data.toString(), wsPort));
          } else {
            res.end(data);
          }
        });
      });

      this.staticServer.listen(this.actualPort, host, () => {
        logger.success(
          `Static server ready on http://${host}:${this.actualPort}`
        );
        this.emit("ready", this.actualPort);
        resolve();
      });

      this.staticServer.on("error", reject);
    });
  }

  /** Inject the overlay script tag into an HTML string */
  private injectOverlayIntoHtml(html: string, wsPort: number): string {
    if (!this.options.overlayEnabled) return html;

    const overlayScript = `
<script>
(function(){
  var ws;
  var wsPort = ${wsPort};
  function connect() {
    ws = new WebSocket('ws://localhost:' + wsPort);
    ws.onmessage = function(e) {
      try {
        var msg = JSON.parse(e.data);
        if (window.__aiv_overlay) window.__aiv_overlay.handleMessage(msg);
      } catch(err) {}
    };
    ws.onclose = function() { setTimeout(connect, 1000); };
    ws.onerror = function() { ws.close(); };
  }
  connect();
})();
</script>`;

    // Inject before </body> or at the end
    if (html.includes("</body>")) {
      return html.replace("</body>", overlayScript + "\n</body>");
    }
    return html + overlayScript;
  }

  /** Schedule a restart with exponential backoff */
  private scheduleRestart(): void {
    if (this.isShuttingDown) return;
    if (this.restartCount >= MAX_RESTARTS) {
      logger.error(
        `Dev server crashed ${MAX_RESTARTS} times, giving up. Check the error output above.`
      );
      return;
    }

    const delay = Math.min(1000 * Math.pow(2, this.restartCount), 30000);
    this.restartCount++;

    logger.info(`Restarting dev server in ${delay / 1000}s...`);
    this.restartTimer = setTimeout(async () => {
      try {
        await this.spawnServer();
      } catch (err) {
        logger.error(
          `Failed to restart: ${err instanceof Error ? err.message : String(err)}`
        );
      }
    }, delay);
  }

  /** Stop the dev server and clean up */
  async stop(): Promise<void> {
    this.isShuttingDown = true;

    if (this.restartTimer) {
      clearTimeout(this.restartTimer);
      this.restartTimer = null;
    }

    if (this.child) {
      await killProcessTree(this.child);
      this.child = null;
    }

    if (this.staticServer) {
      return new Promise((resolve) => {
        this.staticServer!.close(() => {
          this.staticServer = null;
          resolve();
        });
      });
    }

    // Run adapter cleanup
    if (this.options.adapter.cleanup) {
      try {
        await this.options.adapter.cleanup();
      } catch (err) {
        logger.debug(
          `Adapter cleanup error: ${err instanceof Error ? err.message : String(err)}`
        );
      }
    }
  }
}

/** Get MIME type from file extension */
function getContentType(filePath: string): string {
  const ext = path.extname(filePath).toLowerCase();
  const types: Record<string, string> = {
    ".html": "text/html",
    ".css": "text/css",
    ".js": "application/javascript",
    ".mjs": "application/javascript",
    ".json": "application/json",
    ".png": "image/png",
    ".jpg": "image/jpeg",
    ".jpeg": "image/jpeg",
    ".gif": "image/gif",
    ".svg": "image/svg+xml",
    ".ico": "image/x-icon",
    ".woff": "font/woff",
    ".woff2": "font/woff2",
    ".ttf": "font/ttf",
    ".otf": "font/otf",
    ".mp4": "video/mp4",
    ".webm": "video/webm",
    ".webp": "image/webp",
    ".txt": "text/plain",
    ".xml": "application/xml",
    ".pdf": "application/pdf",
    ".wasm": "application/wasm",
  };
  return types[ext] ?? "application/octet-stream";
}
