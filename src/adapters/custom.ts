import { ServerConfig } from "../types/adapter.js";
import { BaseAdapter } from "./base.js";

/** Options for a user-defined custom adapter */
export interface CustomAdapterOptions {
  /** Display name */
  displayName: string;
  /** Dev server command */
  command: string;
  /** Command arguments */
  args: string[];
  /** Default port */
  defaultPort: number;
  /** Ready pattern string (converted to RegExp) */
  readyPattern: string;
  /** Environment variables */
  env?: Record<string, string>;
}

/**
 * User-defined adapter via config file.
 * Allows users to specify their own dev server command and configuration.
 */
export class CustomAdapter extends BaseAdapter {
  name = "custom";
  displayName: string;
  private readonly config: CustomAdapterOptions;

  constructor(config: CustomAdapterOptions) {
    super();
    this.config = config;
    this.displayName = config.displayName;
  }

  async detect(): Promise<boolean> {
    // Custom adapter is explicitly selected, never auto-detected
    return false;
  }

  async getServerConfig(projectRoot: string): Promise<ServerConfig> {
    return {
      command: this.config.command,
      args: this.config.args,
      env: this.config.env ?? {},
      cwd: projectRoot,
      defaultPort: this.config.defaultPort,
      readyPattern: this.getReadyPattern(),
    };
  }

  getReadyPattern(): RegExp {
    return new RegExp(this.config.readyPattern, "i");
  }
}
