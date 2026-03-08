/** Log level enumeration */
export type LogLevel = "debug" | "info" | "warn" | "error";

const LEVEL_PRIORITY: Record<LogLevel, number> = {
  debug: 0,
  info: 1,
  warn: 2,
  error: 3,
};

const LEVEL_COLORS: Record<LogLevel, string> = {
  debug: "\x1b[90m", // gray
  info: "\x1b[36m", // cyan
  warn: "\x1b[33m", // yellow
  error: "\x1b[31m", // red
};

const RESET = "\x1b[0m";
const BOLD = "\x1b[1m";

let currentLevel: LogLevel = "info";

/** Set the minimum log level */
export function setLogLevel(level: LogLevel): void {
  currentLevel = level;
}

/** Get the current log level */
export function getLogLevel(): LogLevel {
  return currentLevel;
}

/** Format a timestamp as HH:MM:SS */
function formatTime(): string {
  const now = new Date();
  const h = String(now.getHours()).padStart(2, "0");
  const m = String(now.getMinutes()).padStart(2, "0");
  const s = String(now.getSeconds()).padStart(2, "0");
  return `${h}:${m}:${s}`;
}

/** Log a message at the given level */
function log(level: LogLevel, message: string, ...args: unknown[]): void {
  if (LEVEL_PRIORITY[level] < LEVEL_PRIORITY[currentLevel]) {
    return;
  }

  const color = LEVEL_COLORS[level];
  const time = formatTime();
  const prefix = `${color}[aiv]${RESET} ${BOLD}[${time}]${RESET}`;

  if (args.length > 0) {
    console.log(`${prefix} ${message}`, ...args);
  } else {
    console.log(`${prefix} ${message}`);
  }
}

/** Log a debug message */
export function debug(message: string, ...args: unknown[]): void {
  log("debug", message, ...args);
}

/** Log an info message */
export function info(message: string, ...args: unknown[]): void {
  log("info", message, ...args);
}

/** Log a warning message */
export function warn(message: string, ...args: unknown[]): void {
  log("warn", message, ...args);
}

/** Log an error message */
export function error(message: string, ...args: unknown[]): void {
  log("error", message, ...args);
}

/** Log a success message (green) */
export function success(message: string): void {
  if (LEVEL_PRIORITY.info < LEVEL_PRIORITY[currentLevel]) return;
  const time = formatTime();
  console.log(
    `\x1b[32m[aiv]${RESET} ${BOLD}[${time}]${RESET} \x1b[32m${message}${RESET}`
  );
}
