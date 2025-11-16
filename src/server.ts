import { createServer } from "http";
import { WebSocketServer } from "ws";
import type { WebSocket, RawData } from "ws";
import app from "./app";

const server = createServer(app);
const wss = new WebSocketServer({ server });

wss.on("connection", (ws: WebSocket) => {
  ws.on("message", (_message: RawData) => {});
});

const PORT = process.env.PORT ? Number(process.env.PORT) : 3001;
server.listen(PORT, () => {});