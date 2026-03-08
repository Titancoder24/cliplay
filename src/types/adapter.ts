import { BuildError } from "./events.js";

/** Configuration returned by framework detection */
export interface ServerConfig {
  /** Command to run */
  command: string;
  /** Command arguments */
  args: string[];
  /** Environment variables */
  env: Record<string, string>;
  /** Working directory */
  cwd: string;
  /** Default port for this framework */
  defaultPort: number;
  /** Pattern that indicates the server is ready */
  readyPattern: RegExp;
}

/** Interface that every framework adapter must implement */
export interface FrameworkAdapter {
  /** Unique identifier */
  name: string;

  /** Human-readable display name */
  displayName: string;

  /** Detect if this adapter matches the current project */
  detect(projectRoot: string): Promise<boolean>;

  /** Return the dev server command and configuration */
  getServerConfig(projectRoot: string): Promise<ServerConfig>;

  /** Parse error output from this framework's dev server */
  parseError(output: string): BuildError | null;

  /** Return the pattern that indicates the server is ready */
  getReadyPattern(): RegExp;

  /** Optional: inject overlay into the dev server */
  injectOverlay?(serverConfig: ServerConfig): Promise<void>;

  /** Optional: cleanup when the tool shuts down */
  cleanup?(): Promise<void>;
}
