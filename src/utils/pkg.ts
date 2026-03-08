import * as fs from "node:fs";
import * as path from "node:path";

/**
 * Read and parse package.json from a directory.
 * Returns null if not found or invalid.
 */
export function readPackageJson(
  projectRoot: string
): Record<string, unknown> | null {
  try {
    const pkgPath = path.join(projectRoot, "package.json");
    if (!fs.existsSync(pkgPath)) return null;
    const content = fs.readFileSync(pkgPath, "utf-8");
    return JSON.parse(content) as Record<string, unknown>;
  } catch {
    return null;
  }
}

/**
 * Check if a package exists in dependencies or devDependencies.
 */
export function hasDependency(
  projectRoot: string,
  packageName: string
): boolean {
  const pkg = readPackageJson(projectRoot);
  if (!pkg) return false;

  const deps = (pkg.dependencies as Record<string, string>) ?? {};
  const devDeps = (pkg.devDependencies as Record<string, string>) ?? {};

  return packageName in deps || packageName in devDeps;
}

/**
 * Check if any of the given config file patterns exist in the project root.
 */
export function hasConfigFile(
  projectRoot: string,
  patterns: string[]
): boolean {
  for (const pattern of patterns) {
    if (pattern.endsWith(".*")) {
      const base = pattern.slice(0, -2);
      const extensions = [
        ".js",
        ".ts",
        ".mjs",
        ".mts",
        ".cjs",
        ".cts",
        ".json",
      ];
      for (const ext of extensions) {
        if (fs.existsSync(path.join(projectRoot, base + ext))) {
          return true;
        }
      }
    } else {
      if (fs.existsSync(path.join(projectRoot, pattern))) {
        return true;
      }
    }
  }
  return false;
}
