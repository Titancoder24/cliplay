import { FrameworkAdapter } from "../types/adapter.js";
import * as logger from "../utils/logger.js";

// Re-export from utils/pkg for backwards compatibility
export { readPackageJson, hasDependency, hasConfigFile } from "../utils/pkg.js";

// Import all adapters
import { NextAdapter } from "../adapters/next.js";
import { NuxtAdapter } from "../adapters/nuxt.js";
import { SvelteKitAdapter } from "../adapters/sveltekit.js";
import { RemixAdapter } from "../adapters/remix.js";
import { AstroAdapter } from "../adapters/astro.js";
import { ViteAdapter } from "../adapters/vite.js";
import { StaticAdapter } from "../adapters/static.js";

/**
 * Ordered list of adapters to try.
 * More specific frameworks first, generic ones last.
 */
function getAdapters(): FrameworkAdapter[] {
  return [
    new NextAdapter(),
    new NuxtAdapter(),
    new SvelteKitAdapter(),
    new RemixAdapter(),
    new AstroAdapter(),
    new ViteAdapter(),
    new StaticAdapter(),
  ];
}

/** Result of framework detection */
export interface DetectionResult {
  adapter: FrameworkAdapter;
  framework: string;
  displayName: string;
}

/**
 * Auto-detect the framework used in a project.
 * Tries each adapter in order and returns the first match.
 */
export async function detectFramework(
  projectRoot: string,
  forceFramework?: string
): Promise<DetectionResult> {
  const adapters = getAdapters();

  // If a specific framework is forced, find that adapter
  if (forceFramework && forceFramework !== "auto") {
    const adapter = adapters.find((a) => a.name === forceFramework);
    if (adapter) {
      logger.info(`Using forced framework: ${adapter.displayName}`);
      return {
        adapter,
        framework: adapter.name,
        displayName: adapter.displayName,
      };
    }
    logger.warn(
      `Unknown framework "${forceFramework}", falling back to auto-detection`
    );
  }

  // Auto-detect: try each adapter in order
  for (const adapter of adapters) {
    try {
      if (await adapter.detect(projectRoot)) {
        logger.info(`Detected framework: ${adapter.displayName}`);
        return {
          adapter,
          framework: adapter.name,
          displayName: adapter.displayName,
        };
      }
    } catch (err) {
      logger.debug(
        `Error detecting ${adapter.name}: ${err instanceof Error ? err.message : String(err)}`
      );
    }
  }

  // Final fallback: static adapter always matches
  const staticAdapter = new StaticAdapter();
  logger.info("No framework detected, using static file server");
  return {
    adapter: staticAdapter,
    framework: "static",
    displayName: "Static",
  };
}
