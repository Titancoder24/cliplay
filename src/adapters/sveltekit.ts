import { ServerConfig } from "../types/adapter.js";
import { BaseAdapter } from "./base.js";
import { getNpxCommand } from "../utils/platform.js";

/**
 * Adapter for SvelteKit projects.
 */
export class SvelteKitAdapter extends BaseAdapter {
  name = "sveltekit";
  displayName = "SvelteKit";

  async detect(projectRoot: string): Promise<boolean> {
    if (this.hasDep(projectRoot, "@sveltejs/kit")) return true;
    return this.hasConfig(projectRoot, ["svelte.config.*"]);
  }

  async getServerConfig(projectRoot: string): Promise<ServerConfig> {
    return {
      command: getNpxCommand(),
      args: ["vite", "dev", "--port", "{port}"],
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
