import { FrameworkAdapter, ServerConfig } from "../types/adapter.js";
import { BuildError } from "../types/events.js";
import { hasDependency, hasConfigFile } from "../utils/pkg.js";

/**
 * Base adapter class with common functionality.
 * Framework-specific adapters extend this class.
 */
export abstract class BaseAdapter implements FrameworkAdapter {
  abstract name: string;
  abstract displayName: string;

  abstract detect(projectRoot: string): Promise<boolean>;
  abstract getServerConfig(projectRoot: string): Promise<ServerConfig>;
  abstract getReadyPattern(): RegExp;

  /** Default error parser — subclasses can override */
  parseError(output: string): BuildError | null {
    // Generic file:line:col error pattern
    const match = output.match(
      /(.+?):(\d+):(\d+):\s*(?:error|Error):\s*(.+)/
    );
    if (match) {
      return {
        file: match[1],
        line: parseInt(match[2], 10),
        column: parseInt(match[3], 10),
        message: match[4],
        severity: "error",
        source: "build",
      };
    }
    return null;
  }

  /** Helper: check if a package exists in the project */
  protected hasDep(projectRoot: string, pkg: string): boolean {
    return hasDependency(projectRoot, pkg);
  }

  /** Helper: check if config files exist */
  protected hasConfig(projectRoot: string, patterns: string[]): boolean {
    return hasConfigFile(projectRoot, patterns);
  }
}
