import * as net from "node:net";

/**
 * Check if a port is available on the given host.
 * Returns true if the port is free.
 */
export function isPortAvailable(
  port: number,
  host: string = "localhost"
): Promise<boolean> {
  return new Promise((resolve) => {
    const server = net.createServer();

    server.once("error", () => {
      resolve(false);
    });

    server.once("listening", () => {
      server.close(() => {
        resolve(true);
      });
    });

    server.listen(port, host);
  });
}

/**
 * Find the first available port starting from the preferred port.
 * Scans up to maxAttempts ports sequentially.
 */
export async function findAvailablePort(
  preferred: number = 3000,
  host: string = "localhost",
  maxAttempts: number = 100
): Promise<number> {
  for (let i = 0; i < maxAttempts; i++) {
    const port = preferred + i;
    if (await isPortAvailable(port, host)) {
      return port;
    }
  }
  throw new Error(
    `No available port found in range ${preferred}-${preferred + maxAttempts - 1}. ` +
      `Try closing some applications or use --port to specify a different port.`
  );
}
