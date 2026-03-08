import { WebSocketServer, WebSocket } from "ws";
import { EventEmitter } from "node:events";
import { ServerMessage, ClientMessage } from "../types/events.js";
import * as logger from "../utils/logger.js";

/** Max number of messages to buffer when no clients are connected */
const MAX_BUFFER_SIZE = 10;

/** Heartbeat interval in ms */
const HEARTBEAT_INTERVAL = 30000;

/**
 * WebSocket bridge for real-time communication between
 * the CLI tool and browser overlay.
 */
export class WebSocketBridge extends EventEmitter {
  private wss: WebSocketServer | null = null;
  private clients: Set<WebSocket> = new Set();
  private messageBuffer: ServerMessage[] = [];
  private heartbeatTimer: ReturnType<typeof setInterval> | null = null;
  private port: number = 0;

  /** Get the port the WebSocket server is running on */
  getPort(): number {
    return this.port;
  }

  /** Start the WebSocket server on the given port */
  start(port: number, host: string = "localhost"): Promise<void> {
    return new Promise((resolve, reject) => {
      this.port = port;

      this.wss = new WebSocketServer({ port, host });

      this.wss.on("listening", () => {
        logger.debug(`WebSocket bridge listening on ${host}:${port}`);
        this.startHeartbeat();
        resolve();
      });

      this.wss.on("error", (err) => {
        logger.error(`WebSocket server error: ${err.message}`);
        reject(err);
      });

      this.wss.on("connection", (ws) => {
        this.handleConnection(ws);
      });
    });
  }

  /** Handle a new WebSocket connection */
  private handleConnection(ws: WebSocket): void {
    this.clients.add(ws);
    logger.debug(
      `Browser connected (${this.clients.size} client${this.clients.size === 1 ? "" : "s"})`
    );

    // Replay buffered messages
    for (const msg of this.messageBuffer) {
      this.sendToClient(ws, msg);
    }

    ws.on("message", (data) => {
      try {
        const message = JSON.parse(data.toString()) as ClientMessage;
        this.emit("client:message", message);
      } catch {
        logger.debug("Received invalid message from client");
      }
    });

    ws.on("close", () => {
      this.clients.delete(ws);
      logger.debug(
        `Browser disconnected (${this.clients.size} client${this.clients.size === 1 ? "" : "s"})`
      );
    });

    ws.on("error", () => {
      this.clients.delete(ws);
    });
  }

  /** Send a message to all connected clients */
  broadcast(message: ServerMessage): void {
    const data = JSON.stringify(message);

    if (this.clients.size === 0) {
      // Buffer messages when no clients are connected
      this.messageBuffer.push(message);
      if (this.messageBuffer.length > MAX_BUFFER_SIZE) {
        this.messageBuffer.shift();
      }
      return;
    }

    for (const client of this.clients) {
      if (client.readyState === WebSocket.OPEN) {
        client.send(data);
      }
    }
  }

  /** Send a message to a single client */
  private sendToClient(ws: WebSocket, message: ServerMessage): void {
    if (ws.readyState === WebSocket.OPEN) {
      ws.send(JSON.stringify(message));
    }
  }

  /** Start the heartbeat to detect dead connections */
  private startHeartbeat(): void {
    this.heartbeatTimer = setInterval(() => {
      for (const client of this.clients) {
        if (client.readyState === WebSocket.OPEN) {
          client.ping();
        } else {
          this.clients.delete(client);
        }
      }
    }, HEARTBEAT_INTERVAL);
  }

  /** Get the number of connected clients */
  getClientCount(): number {
    return this.clients.size;
  }

  /** Stop the WebSocket server and clean up */
  async stop(): Promise<void> {
    if (this.heartbeatTimer) {
      clearInterval(this.heartbeatTimer);
      this.heartbeatTimer = null;
    }

    // Close all client connections
    for (const client of this.clients) {
      try {
        client.close();
      } catch {
        // Ignore close errors
      }
    }
    this.clients.clear();
    this.messageBuffer = [];

    return new Promise((resolve) => {
      if (this.wss) {
        this.wss.close(() => {
          this.wss = null;
          resolve();
        });
      } else {
        resolve();
      }
    });
  }
}
