import { Room, type Client } from "colyseus";
import {
  BaseRoomState,
  ChatMessageSchema,
  PlayerSchema,
} from "../schemas/BaseRoomState.js";
import {
  generateGuestName,
  generateRoomCode,
  sanitizeChatText,
  SlidingWindowRateLimiter,
} from "@playverse/game-utils";
import type { MatchCompletionPayload, MatchPlayerResult } from "@playverse/shared-types";
import { persistMatchResult, verifySupabaseJwt } from "../services/supabaseAdmin.js";

export interface RoomCreateOptions {
  isPrivate?: boolean;
  password?: string;
  mode?: string;
  roomCode?: string;
}

export interface RoomJoinOptions {
  accessToken?: string;
  username?: string;
  password?: string;
}

export interface RoomMetadata {
  gameId: string;
  roomCode: string;
  isPrivate: boolean;
  mode: string;
  hasPassword: boolean;
}

export interface AuthenticatedClientData {
  userId: string;
  username: string;
  avatarUrl?: string;
  isGuest: boolean;
}

export abstract class BaseGameRoom<
  TState extends BaseRoomState = BaseRoomState
> extends Room<{ state: TState; metadata: RoomMetadata }> {
  protected abstract readonly gameId: string;
  protected minPlayers = 2;
  protected roomPassword = "";
  protected matchStartedAt = "";
  protected readonly rateLimiter = new SlidingWindowRateLimiter(20, 4000);
  protected readonly chatLimiter = new SlidingWindowRateLimiter(5, 5000);
  private rematchVotes = new Set<string>();

  protected abstract createInitialState(): TState;
  protected abstract onGameStart(): void;
  protected abstract onGameReset(): void;
  protected onPlayerForfeit(_sessionId: string): void {}

  async onCreate(options: RoomCreateOptions) {
    const state = this.createInitialState();
    const roomCode = generateRoomCode(6);
    state.gameId = this.gameId;
    state.roomCode = roomCode;
    state.phase = "waiting";
    state.mode = typeof options.mode === "string" ? options.mode : "standard";
    state.isPrivate = Boolean(options.isPrivate);
    this.roomPassword = typeof options.password === "string" ? options.password.trim() : "";
    state.hasPassword = this.roomPassword.length > 0;

    this.setState(state);
    await this.setMetadata({
      gameId: this.gameId,
      roomCode,
      isPrivate: state.isPrivate,
      mode: state.mode,
      hasPassword: state.hasPassword,
    });

    this.seatReservationTimeout = 15;

    this.onMessage("toggle_ready", (client) => {
      if (this.state.phase !== "waiting") return;
      const player = this.state.players.get(client.sessionId);
      if (!player) return;
      player.isReady = !player.isReady;
    });

    this.onMessage("start_game", (client) => {
      if (this.state.phase !== "waiting") return;
      if (client.sessionId !== this.state.hostSessionId) return;
      if (this.state.players.size < this.minPlayers) return;
      this.startMatch();
    });

    this.onMessage("chat", (client, payload: { text?: string }) => {
      if (!this.chatLimiter.allow(client.sessionId)) return;
      const player = this.state.players.get(client.sessionId);
      if (!player) return;
      const text = sanitizeChatText(payload?.text);
      if (!text) return;
      this.pushChatMessage(player.sessionId, player.username, text, false);
    });

    this.onMessage("rematch", (client) => {
      if (this.state.phase !== "finished") return;
      if (!this.state.players.has(client.sessionId)) return;
      this.rematchVotes.add(client.sessionId);
      const player = this.state.players.get(client.sessionId);
      if (player) {
        this.pushSystemMessage(`${player.username} wants a rematch.`);
      }

      // If all connected players want rematch (or at least minPlayers voted)
      const connectedCount = Array.from(this.state.players.values()).filter(
        (p) => p.connected
      ).length;
      if (this.rematchVotes.size >= Math.max(this.minPlayers, connectedCount)) {
        this.rematchVotes.clear();
        this.onGameReset();
        this.startMatch();
      }
    });

    this.onMessage("resign", (client) => {
      if (this.state.phase !== "playing") return;
      if (!this.state.players.has(client.sessionId)) return;
      this.onPlayerForfeit(client.sessionId);
    });
  }

  async onAuth(
    _client: Client,
    options: RoomJoinOptions
  ): Promise<AuthenticatedClientData> {
    if (this.roomPassword && options?.password !== this.roomPassword) {
      throw new Error("Invalid room password.");
    }

    const verified = await verifySupabaseJwt(options?.accessToken);
    if (verified) {
      return {
        userId: verified.userId,
        username: verified.username,
        avatarUrl: verified.avatarUrl,
        isGuest: false,
      };
    }

    const rawName = sanitizeChatText(options?.username, 20);
    return {
      userId: "",
      username: rawName || generateGuestName(),
      isGuest: true,
    };
  }

  onJoin(client: Client, _options: RoomJoinOptions, auth: AuthenticatedClientData) {
    const existingSlots = new Set(
      Array.from(this.state.players.values()).map((p) => p.slot)
    );
    let slot = 0;
    while (existingSlots.has(slot)) slot++;

    const player = new PlayerSchema();
    player.sessionId = client.sessionId;
    player.userId = auth.userId;
    player.username = auth.username;
    player.avatarUrl = auth.avatarUrl ?? "";
    player.isGuest = auth.isGuest;
    player.isHost = this.state.players.size === 0 || !this.state.hostSessionId;
    player.isReady = player.isHost;
    player.connected = true;
    player.slot = slot;

    if (player.isHost) {
      this.state.hostSessionId = client.sessionId;
    }

    this.state.players.set(client.sessionId, player);
    this.pushSystemMessage(`${player.username} joined the room.`);

    // Auto-lock public room once full
    if (this.state.players.size >= this.maxClients) {
      this.lock();
    }
  }

  async onLeave(client: Client, code: number) {
    const player = this.state.players.get(client.sessionId);
    if (!player) return;

    player.connected = false;
    this.rateLimiter.clear(client.sessionId);
    this.chatLimiter.clear(client.sessionId);

    // Code 4000 = intentional client leave ("Exit Game")
    const intentional = code === 4000;

    if (this.state.phase === "playing" && !intentional) {
      this.pushSystemMessage(`${player.username} disconnected. Waiting 30s to reconnect...`);
      try {
        await this.allowReconnection(client, 30);
        player.connected = true;
        this.pushSystemMessage(`${player.username} reconnected!`);
        return;
      } catch {
        this.pushSystemMessage(`${player.username} timed out.`);
        this.onPlayerForfeit(client.sessionId);
      }
    } else if (this.state.phase === "playing" && intentional) {
      this.onPlayerForfeit(client.sessionId);
    }

    this.state.players.delete(client.sessionId);
    this.rematchVotes.delete(client.sessionId);
    this.pushSystemMessage(`${player.username} left the room.`);

    if (this.state.players.size < this.maxClients && this.state.phase === "waiting") {
      this.unlock();
    }

    // Reassign host if needed
    if (this.state.hostSessionId === client.sessionId) {
      const nextHost = Array.from(this.state.players.values())[0];
      if (nextHost) {
        nextHost.isHost = true;
        this.state.hostSessionId = nextHost.sessionId;
      } else {
        this.state.hostSessionId = "";
      }
    }
  }

  protected startMatch() {
    this.state.phase = "playing";
    this.state.winnerSessionId = "";
    this.state.winReason = "";
    this.matchStartedAt = new Date().toISOString();
    this.lock();
    this.onGameStart();
    this.pushSystemMessage("Match started!");
  }

  protected finishMatch(winnerSessionId: string, reason: string) {
    if (this.state.phase === "finished") return;
    this.state.phase = "finished";
    this.state.winnerSessionId = winnerSessionId;
    this.state.winReason = reason;
    this.state.currentTurnSessionId = "";

    const players: MatchPlayerResult[] = [];
    const winnerPlayer = winnerSessionId
      ? this.state.players.get(winnerSessionId)
      : undefined;

    for (const p of this.state.players.values()) {
      let result: MatchPlayerResult["result"] = "loss";
      let rank = 2;
      if (winnerSessionId === "draw") {
        result = "draw";
        rank = 1;
      } else if (p.sessionId === winnerSessionId) {
        result = "win";
        rank = 1;
        p.score += 100;
      }
      players.push({
        userId: p.userId || null,
        username: p.username,
        score: p.score,
        result,
        rank,
      });
    }

    const payload: MatchCompletionPayload = {
      gameId: this.gameId,
      roomId: this.roomId,
      roomCode: this.state.roomCode,
      mode: this.state.mode,
      winnerId: winnerPlayer?.userId || null,
      startedAt: this.matchStartedAt || new Date().toISOString(),
      completedAt: new Date().toISOString(),
      players,
    };

    void persistMatchResult(payload);
  }

  protected pushSystemMessage(text: string) {
    this.pushChatMessage("system", "System", text, true);
  }

  protected pushChatMessage(
    senderId: string,
    senderName: string,
    text: string,
    isSystem: boolean
  ) {
    const msg = new ChatMessageSchema();
    msg.id = Math.random().toString(36).slice(2, 10);
    msg.senderId = senderId;
    msg.senderName = senderName;
    msg.text = text;
    msg.timestamp = Date.now();
    msg.isSystem = isSystem;
    this.state.chat.push(msg);
    if (this.state.chat.length > 50) {
      this.state.chat.shift();
    }
  }
}
