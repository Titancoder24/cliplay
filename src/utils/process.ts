import { ChildProcess, spawn, SpawnOptions } from "node:child_process";
import * as os from "node:os";
import * as logger from "./logger.js";

/** Track all spawned processes for cleanup */
const activeProcesses = new Set<ChildProcess>();

/** Spawn a child process with proper tracking */
export function spawnProcess(
  command: string,
  args: string[],
  options: SpawnOptions = {}
): ChildProcess {
  const child = spawn(command, args, {
    stdio: "pipe",
    ...options,
  });

  activeProcesses.add(child);

  child.on("exit", () => {
    activeProcesses.delete(child);
  });

  child.on("error", (err) => {
    logger.error(`Process error (${command}): ${err.message}`);
    activeProcesses.delete(child);
  });

  return child;
}

/** Kill a process tree (the process and all its children) */
export function killProcessTree(child: ChildProcess): Promise<void> {
  return new Promise((resolve) => {
    if (!child.pid) {
      resolve();
      return;
    }

    const isWindows = os.platform() === "win32";

    try {
      if (isWindows) {
        // On Windows, use taskkill to kill the entire process tree
        const kill = spawn("taskkill", [
          "/pid",
          String(child.pid),
          "/T",
          "/F",
        ]);
        kill.on("close", () => resolve());
        kill.on("error", () => {
          // Fallback: try to kill just the direct child
          try {
            child.kill("SIGKILL");
          } catch {
            // Process may already be dead
          }
          resolve();
        });
      } else {
        // On Unix, send SIGTERM to the process group
        try {
          process.kill(-child.pid, "SIGTERM");
        } catch {
          // Process group may not exist, try direct kill
          try {
            child.kill("SIGTERM");
          } catch {
            // Process already dead
          }
        }

        // Give the process 5 seconds to terminate, then force kill
        const forceKillTimeout = setTimeout(() => {
          try {
            process.kill(-child.pid!, "SIGKILL");
          } catch {
            try {
              child.kill("SIGKILL");
            } catch {
              // Already dead
            }
          }
          resolve();
        }, 5000);

        child.on("exit", () => {
          clearTimeout(forceKillTimeout);
          resolve();
        });
      }
    } catch {
      resolve();
    }
  });
}

/** Kill all tracked active processes */
export async function killAllProcesses(): Promise<void> {
  const promises = Array.from(activeProcesses).map((child) =>
    killProcessTree(child)
  );
  await Promise.allSettled(promises);
  activeProcesses.clear();
}

/** Get the count of active tracked processes */
export function getActiveProcessCount(): number {
  return activeProcesses.size;
}
