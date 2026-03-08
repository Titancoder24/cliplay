import { ServerConfig } from "../types/adapter.js";
import { BuildError } from "../types/events.js";
import { BaseAdapter } from "./base.js";
import { getNpxCommand } from "../utils/platform.js";

/**
 * Adapter for Vite-based projects (React, Vue, Svelte, Lit, Vanilla).
 */
export class ViteAdapter extends BaseAdapter {
  name = "vite";
  displayName = "Vite";

  async detect(projectRoot: string): Promise<boolean> {
    // Check for vite in dependencies
    if (this.hasDep(projectRoot, "vite")) return true;

    // Check for vite config file
    return this.hasConfig(projectRoot, ["vite.config.*"]);
  }

  async getServerConfig(projectRoot: string): Promise<ServerConfig> {
    // Detect the UI framework for display purposes
    let framework = "";
    if (this.hasDep(projectRoot, "react")) framework = "React";
    else if (this.hasDep(projectRoot, "vue")) framework = "Vue";
    else if (this.hasDep(projectRoot, "svelte")) framework = "Svelte";
    else if (this.hasDep(projectRoot, "lit")) framework = "Lit";

    if (framework) {
      this.displayName = `Vite + ${framework}`;
    }

    return {
      command: getNpxCommand(),
      args: ["vite", "--port", "{port}", "--strictPort", "false"],
      env: {},
      cwd: projectRoot,
      defaultPort: 5173,
      readyPattern: this.getReadyPattern(),
    };
  }

  getReadyPattern(): RegExp {
    return /Local:\s+https?:\/\/|ready in|VITE.*ready/i;
  }

  parseError(output: string): BuildError | null {
    // Vite-specific error: [plugin:vite:xxx] ...
    const viteMatch = output.match(
      /\[plugin:[\w:-]+\]\s*(.+?)(?:\n|$)/
    );
    if (viteMatch) {
      const fileMatch = output.match(/(.+?):(\d+):(\d+)/);
      return {
        file: fileMatch ? fileMatch[1] : "unknown",
        line: fileMatch ? parseInt(fileMatch[2], 10) : 0,
        column: fileMatch ? parseInt(fileMatch[3], 10) : 0,
        message: viteMatch[1],
        severity: "error",
        source: "build",
      };
    }

    return super.parseError(output);
  }
}
