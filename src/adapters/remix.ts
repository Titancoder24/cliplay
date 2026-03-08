import { ServerConfig } from "../types/adapter.js";
import { BaseAdapter } from "./base.js";
import { getNpxCommand } from "../utils/platform.js";

/**
 * Adapter for Remix projects.
 */
export class RemixAdapter extends BaseAdapter {
  name = "remix";
  displayName = "Remix";

  async detect(projectRoot: string): Promise<boolean> {
    if (this.hasDep(projectRoot, "@remix-run/dev")) return true;
    if (this.hasDep(projectRoot, "@remix-run/react")) return true;
    return this.hasConfig(projectRoot, ["remix.config.*"]);
  }

  async getServerConfig(projectRoot: string): Promise<ServerConfig> {
    return {
      command: getNpxCommand(),
      args: ["remix", "vite:dev", "--port", "{port}"],
      env: {},
      cwd: projectRoot,
      defaultPort: 5173,
      readyPattern: this.getReadyPattern(),
    };
  }

  getReadyPattern(): RegExp {
    return /Local:\s+https?:\/\/|ready in|VITE.*ready/i;
  }
}
