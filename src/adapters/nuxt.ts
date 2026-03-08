import { ServerConfig } from "../types/adapter.js";
import { BaseAdapter } from "./base.js";
import { getNpxCommand } from "../utils/platform.js";

/**
 * Adapter for Nuxt projects.
 */
export class NuxtAdapter extends BaseAdapter {
  name = "nuxt";
  displayName = "Nuxt";

  async detect(projectRoot: string): Promise<boolean> {
    if (this.hasDep(projectRoot, "nuxt")) return true;
    return this.hasConfig(projectRoot, ["nuxt.config.*"]);
  }

  async getServerConfig(projectRoot: string): Promise<ServerConfig> {
    return {
      command: getNpxCommand(),
      args: ["nuxi", "dev", "--port", "{port}"],
      env: {},
      cwd: projectRoot,
      defaultPort: 3000,
      readyPattern: this.getReadyPattern(),
    };
  }

  getReadyPattern(): RegExp {
    return /Local:\s+https?:\/\/|Nitro.*ready|Nuxt.*ready/i;
  }
}
