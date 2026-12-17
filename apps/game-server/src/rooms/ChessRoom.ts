import { ArraySchema, type } from "@colyseus/schema";
import { BaseRoomState } from "../schemas/BaseRoomState.js";
import { BaseGameRoom } from "./BaseGameRoom.js";
import { ChessEngine } from "@playverse/game-core";

export class ChessState extends BaseRoomState {
  @type("string") fen: string = "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1";
  @type("string") whiteSessionId: string = "";
  @type("string") blackSessionId: string = "";
  @type("string") turnColor: string = "w";
  @type("boolean") isCheck: boolean = false;
  @type("number") whiteTimeSeconds: number = 0;
  @type("number") blackTimeSeconds: number = 0;
  @type(["string"]) moveHistory = new ArraySchema<string>();
}

export class ChessRoom extends BaseGameRoom<ChessState> {
  protected readonly gameId = "chess";
  maxClients = 2;
  minPlayers = 2;
  private engine = new ChessEngine();
  private clockInterval: ReturnType<typeof setInterval> | null = null;

  protected createInitialState(): ChessState {
    return new ChessState();
  }

  async onCreate(options: Record<string, unknown>) {
    await super.onCreate(options);

    this.onMessage(
      "move",
      (client, payload: { from?: string; to?: string; promotion?: "q" | "r" | "b" | "n" }) => {
        if (!this.rateLimiter.allow(client.sessionId)) return;
        if (this.state.phase !== "playing") return;
        if (client.sessionId !== this.state.currentTurnSessionId) return;

        if (!payload?.from || !payload?.to) return;
        const result = this.engine.tryMove({
          from: payload.from,
          to: payload.to,
          promotion: payload.promotion ?? "q",
        });
        if (!result.valid) return;

        const status = result.status;
        this.state.fen = status.fen;
        this.state.turnColor = status.turn;
        this.state.isCheck = status.isCheck;
        if (result.san) {
          this.state.moveHistory.push(result.san);
        }

        if (status.isGameOver) {
          this.clearClock();
          if (status.winnerColor === "draw") {
            const reason = status.isStalemate
              ? "Draw by stalemate"
              : status.isThreefoldRepetition
              ? "Draw by repetition"
              : status.isInsufficientMaterial
              ? "Draw by insufficient material"
              : "Match drawn";
            this.finishMatch("draw", reason);
          } else {
            const winnerId =
              status.winnerColor === "w"
                ? this.state.whiteSessionId
                : this.state.blackSessionId;
            const winnerName = this.state.players.get(winnerId)?.username ?? "Winner";
            this.finishMatch(winnerId, `Checkmate! ${winnerName} wins.`);
          }
          return;
        }

        this.state.currentTurnSessionId =
          status.turn === "w" ? this.state.whiteSessionId : this.state.blackSessionId;
      }
    );
  }

  protected onGameStart(): void {
    const players = Array.from(this.state.players.values());
    if (players.length < 2) return;

    this.engine = new ChessEngine();
    const initial = this.engine.getStatus();
    this.state.fen = initial.fen;
    this.state.turnColor = "w";
    this.state.isCheck = false;
    this.state.moveHistory.clear();

    this.state.whiteSessionId = players[0].sessionId;
    this.state.blackSessionId = players[1].sessionId;
    this.state.currentTurnSessionId = this.state.whiteSessionId;

    const initialClock =
      this.state.mode === "blitz-5" ? 300 : this.state.mode === "rapid-10" ? 600 : 0;
    this.state.whiteTimeSeconds = initialClock;
    this.state.blackTimeSeconds = initialClock;

    this.startClock();
  }

  protected onGameReset(): void {
    this.clearClock();
    this.engine = new ChessEngine();
    this.state.fen = this.engine.getStatus().fen;
    this.state.turnColor = "w";
    this.state.isCheck = false;
    this.state.moveHistory.clear();
  }

  protected onPlayerForfeit(sessionId: string): void {
    this.clearClock();
    const other = Array.from(this.state.players.keys()).find((id) => id !== sessionId);
    if (other) {
      const winnerName = this.state.players.get(other)?.username ?? "Opponent";
      this.finishMatch(other, `${winnerName} wins by resignation/forfeit.`);
    }
  }

  private startClock() {
    this.clearClock();
    if (this.state.whiteTimeSeconds <= 0) return;

    this.clockInterval = setInterval(() => {
      if (this.state.phase !== "playing") {
        this.clearClock();
        return;
      }
      if (this.state.turnColor === "w") {
        this.state.whiteTimeSeconds = Math.max(0, this.state.whiteTimeSeconds - 1);
        if (this.state.whiteTimeSeconds <= 0) {
          this.clearClock();
          this.finishMatch(this.state.blackSessionId, "Black wins on time!");
        }
      } else {
        this.state.blackTimeSeconds = Math.max(0, this.state.blackTimeSeconds - 1);
        if (this.state.blackTimeSeconds <= 0) {
          this.clearClock();
          this.finishMatch(this.state.whiteSessionId, "White wins on time!");
        }
      }
    }, 1000);
  }

  private clearClock() {
    if (this.clockInterval) {
      clearInterval(this.clockInterval);
      this.clockInterval = null;
    }
  }

  onDispose() {
    this.clearClock();
  }
}
