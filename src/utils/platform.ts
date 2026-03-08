import * as os from "node:os";
import * as path from "node:path";
import * as fs from "node:fs";

/** Normalize a file path to use forward slashes */
export function normalizePath(filePath: string): string {
  return filePath.replace(/\\/g, "/");
}

/** Get a relative path from the project root, normalized */
export function getRelativePath(
  filePath: string,
  projectRoot: string
): string {
  return normalizePath(path.relative(projectRoot, filePath));
}

/** Check if the current platform is Windows */
export function isWindows(): boolean {
  return os.platform() === "win32";
}

/** Check if running under WSL (Windows Subsystem for Linux) */
export function isWSL(): boolean {
  if (os.platform() !== "linux") return false;
  try {
    const release = os.release().toLowerCase();
    if (release.includes("microsoft") || release.includes("wsl")) return true;
    const procVersion = fs.readFileSync("/proc/version", "utf-8").toLowerCase();
    return (
      procVersion.includes("microsoft") || procVersion.includes("wsl")
    );
  } catch {
    return false;
  }
}

/** Get the appropriate command prefix for the platform */
export function getCommandPrefix(): string {
  return isWindows() ? "cmd /c " : "";
}

/** Get npx command for the current platform */
export function getNpxCommand(): string {
  return isWindows() ? "npx.cmd" : "npx";
}

/** Resolve the project root by walking up from cwd looking for package.json or .git */
export function resolveProjectRoot(startDir: string): string {
  let dir = path.resolve(startDir);
  const root = path.parse(dir).root;

  while (dir !== root) {
    if (
      fs.existsSync(path.join(dir, "package.json")) ||
      fs.existsSync(path.join(dir, ".git"))
    ) {
      return dir;
    }
    dir = path.dirname(dir);
  }

  // If no project root found, use the start directory
  return path.resolve(startDir);
}
