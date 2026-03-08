import { ServerConfig } from "../types/adapter.js";
import { BaseAdapter } from "./base.js";
import { getNpxCommand } from "../utils/platform.js";

/**
 * Adapter for Astro projects.
 */
export class AstroAdapter extends BaseAdapter {
  name = "astro";
  displayName = "Astro";

  async detect(projectRoot: string): Promise<boolean> {
    if (this.hasDep(projectRoot, "astro")) return true;
    return this.hasConfig(projectRoot, ["astro.config.*"]);
  }

  async getServerConfig(projectRoot: string): Promise<ServerConfig> {
    return {
      command: getNpxCommand(),
      args: ["astro", "dev", "--port", "{port}"],
      env: {},
      cwd: projectRoot,
      defaultPort: 4321,
      readyPattern: this.getReadyPattern(),
    };
  }

  getReadyPattern(): RegExp {
    return /Local\s+https?:\/\/|astro.*ready|watching for file changes/i;
  }
}
