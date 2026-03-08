import { ServerConfig } from "../types/adapter.js";
import { BuildError } from "../types/events.js";
import { BaseAdapter } from "./base.js";
import { getNpxCommand } from "../utils/platform.js";

/**
 * Adapter for Next.js projects.
 */
export class NextAdapter extends BaseAdapter {
  name = "next";
  displayName = "Next.js";

  async detect(projectRoot: string): Promise<boolean> {
    if (this.hasDep(projectRoot, "next")) return true;
    return this.hasConfig(projectRoot, ["next.config.*"]);
  }

  async getServerConfig(projectRoot: string): Promise<ServerConfig> {
    return {
      command: getNpxCommand(),
      args: ["next", "dev", "--port", "{port}"],
      env: {},
      cwd: projectRoot,
      defaultPort: 3000,
      readyPattern: this.getReadyPattern(),
    };
  }

  getReadyPattern(): RegExp {
    return /Ready on|started server on|Local:\s+https?:\/\//i;
  }

  parseError(output: string): BuildError | null {
    // Next.js specific: ./src/file.tsx:10:5
    // Type error: ...
    const nextMatch = output.match(
      /\.\/(.+?):(\d+):(\d+)\n.*?(?:Type error|Error):\s*(.+)/
    );
    if (nextMatch) {
      return {
        file: nextMatch[1],
        line: parseInt(nextMatch[2], 10),
        column: parseInt(nextMatch[3], 10),
        message: nextMatch[4],
        severity: "error",
        source: "typescript",
      };
    }

    return super.parseError(output);
  }
}
