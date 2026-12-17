import "dotenv/config";
import express from "express";
import cors from "cors";
import { defineServer, defineRoom, matchMaker } from "colyseus";
import { TicTacToeRoom } from "./rooms/TicTacToeRoom.js";
import { ConnectFourRoom } from "./rooms/ConnectFourRoom.js";
import { ChessRoom } from "./rooms/ChessRoom.js";
import { SnakeArenaRoom } from "./rooms/SnakeArenaRoom.js";
import { SpaceShooterRoom } from "./rooms/SpaceShooterRoom.js";
import { normalizeRoomCode } from "@playverse/game-utils";

const port = Number(process.env.PORT ?? 2567);
const corsOrigin = process.env.CORS_ORIGIN ?? "http://localhost:3000";

const server = defineServer({
  rooms: {
    tic_tac_toe: defineRoom(TicTacToeRoom).filterBy(["isPrivate", "mode"]),
    connect_four: defineRoom(ConnectFourRoom).filterBy(["isPrivate", "mode"]),
    chess: defineRoom(ChessRoom).filterBy(["isPrivate", "mode"]),
    snake_arena: defineRoom(SnakeArenaRoom).filterBy(["isPrivate", "mode"]),
    space_shooter: defineRoom(SpaceShooterRoom).filterBy(["isPrivate", "mode"]),
  },
  express: (app) => {
    app.use(
      cors({
        origin: corsOrigin.split(",").map((o) => o.trim()),
        credentials: true,
      })
    );
    app.use(express.json());

    app.get("/health", (_req, res) => {
      res.json({
        status: "ok",
        service: "playverse-game-server",
        timestamp: new Date().toISOString(),
      });
    });

    // Lookup a room by its 6-character invite code
    app.get("/api/rooms/by-code/:code", async (req, res) => {
      const code = normalizeRoomCode(req.params.code ?? "");
      if (!code) {
        res.status(400).json({ error: "Invalid room code." });
        return;
      }
      try {
        const rooms = await matchMaker.query({});
        const match = rooms.find(
          (r) => (r.metadata as { roomCode?: string } | undefined)?.roomCode === code
        );
        if (!match) {
          res.status(404).json({ error: "Room not found." });
          return;
        }
        res.json({
          roomId: match.roomId,
          name: match.name,
          clients: match.clients,
          maxClients: match.maxClients,
          metadata: match.metadata,
        });
      } catch {
        res.status(500).json({ error: "Failed to query rooms." });
      }
    });

    // Live room stats per game (real counts, never mocked)
    app.get("/api/stats/online", async (_req, res) => {
      try {
        const rooms = await matchMaker.query({});
        const counts: Record<string, number> = {};
        for (const r of rooms) {
          const gameId = (r.metadata as { gameId?: string } | undefined)?.gameId;
          if (gameId) {
            counts[gameId] = (counts[gameId] ?? 0) + r.clients;
          }
        }
        res.json({ counts, totalRooms: rooms.length });
      } catch {
        res.json({ counts: {}, totalRooms: 0 });
      }
    });
  },
});

server.listen(port).then(() => {
  console.log(`[PLAYVERSE] Colyseus Game Server listening on ws://localhost:${port}`);
});
