import * as fs from "node:fs";
import * as path from "node:path";
import { ServerConfig } from "../types/adapter.js";
import { BaseAdapter } from "./base.js";

/**
 * Fallback adapter for static HTML/CSS/JS sites.
 * Uses a built-in Node.js HTTP server instead of a framework dev server.
 */
export class StaticAdapter extends BaseAdapter {
  name = "static";
  displayName = "Static";

  async detect(projectRoot: string): Promise<boolean> {
    // Static adapter matches if index.html exists
    // This is the fallback, so it's tried last
    return fs.existsSync(path.join(projectRoot, "index.html"));
  }

  async getServerConfig(projectRoot: string): Promise<ServerConfig> {
    // The static server is handled directly by DevServer,
    // this config is a placeholder
    return {
      command: "",
      args: [],
      env: {},
      cwd: projectRoot,
      defaultPort: 3000,
      readyPattern: this.getReadyPattern(),
    };
  }

  getReadyPattern(): RegExp {
    // Static server emits its own ready event
    return /Static server ready/;
  }
}
