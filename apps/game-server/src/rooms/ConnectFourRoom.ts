import { ArraySchema, type } from "@colyseus/schema";
import { BaseRoomState } from "../schemas/BaseRoomState.js";
import { BaseGameRoom } from "./BaseGameRoom.js";
import {
  checkConnectFourWinner,
  CONNECT_FOUR_COLS,
  CONNECT_FOUR_ROWS,
  getLowestAvailableRow,
} from "@playverse/game-core";

export class ConnectFourState extends BaseRoomState {
  @type(["number"]) board = new ArraySchema<number>(
    ...Array<number>(CONNECT_FOUR_ROWS * CONNECT_FOUR_COLS).fill(0)
  );
  @type(["number"]) winningCells = new ArraySchema<number>();
  @type("string") player1SessionId: string = "";
  @type("string") player2SessionId: string = "";
  @type("number") lastMoveIndex: number = -1;
}

export class ConnectFourRoom extends BaseGameRoom<ConnectFourState> {
  protected readonly gameId = "connect-four";
  maxClients = 2;
  minPlayers = 2;
  private turnTimerInterval: ReturnType<typeof setInterval> | null = null;

  protected createInitialState(): ConnectFourState {
    return new ConnectFourState();
  }

  async onCreate(options: Record<string, unknown>) {
    await super.onCreate(options);

    this.onMessage("move", (client, payload: { col?: number }) => {
      if (!this.rateLimiter.allow(client.sessionId)) return;
      if (this.state.phase !== "playing") return;
      if (client.sessionId !== this.state.currentTurnSessionId) return;

      const col = Number(payload?.col);
      const boardArr = Array.from(this.state.board);
      const row = getLowestAvailableRow(boardArr, col);
      if (row === -1) return;

      const disc = client.sessionId === this.state.player1SessionId ? 1 : 2;
      const cellIndex = row * CONNECT_FOUR_COLS + col;
      this.state.board[cellIndex] = disc;
      this.state.lastMoveIndex = cellIndex;

      const result = checkConnectFourWinner(Array.from(this.state.board));
      if (result.winner) {
        this.clearTurnTimer();
        if (result.winningCells) {
          this.state.winningCells.clear();
          result.winningCells.forEach((c) => this.state.winningCells.push(c));
        }
        if (result.winner === "draw") {
          this.finishMatch("draw", "Board full — Draw!");
        } else {
          const winnerId =
            result.winner === 1
              ? this.state.player1SessionId
              : this.state.player2SessionId;
          const winnerName = this.state.players.get(winnerId)?.username ?? "Player";
          this.finishMatch(winnerId, `${winnerName} connected four!`);
        }
        return;
      }

      this.state.currentTurnSessionId =
        client.sessionId === this.state.player1SessionId
          ? this.state.player2SessionId
          : this.state.player1SessionId;
      this.resetTurnTimer();
    });
  }

  protected onGameStart(): void {
    const players = Array.from(this.state.players.values());
    if (players.length < 2) return;

    this.state.player1SessionId = players[0].sessionId;
    this.state.player2SessionId = players[1].sessionId;
    this.state.currentTurnSessionId = this.state.player1SessionId;
    this.resetTurnTimer();
  }

  protected onGameReset(): void {
    for (let i = 0; i < CONNECT_FOUR_ROWS * CONNECT_FOUR_COLS; i++) {
      this.state.board[i] = 0;
    }
    this.state.winningCells.clear();
    this.state.lastMoveIndex = -1;
    this.clearTurnTimer();
  }

  protected onPlayerForfeit(sessionId: string): void {
    this.clearTurnTimer();
    const other = Array.from(this.state.players.keys()).find((id) => id !== sessionId);
    if (other) {
      const winnerName = this.state.players.get(other)?.username ?? "Opponent";
      this.finishMatch(other, `${winnerName} wins by forfeit.`);
    }
  }

  private resetTurnTimer() {
    this.clearTurnTimer();
    if (this.state.mode !== "blitz") {
      this.state.turnTimeRemaining = 0;
      return;
    }
    this.state.turnTimeRemaining = 15;
    this.turnTimerInterval = setInterval(() => {
      if (this.state.phase !== "playing") {
        this.clearTurnTimer();
        return;
      }
      this.state.turnTimeRemaining = Math.max(0, this.state.turnTimeRemaining - 1);
      if (this.state.turnTimeRemaining <= 0) {
        this.onPlayerForfeit(this.state.currentTurnSessionId);
      }
    }, 1000);
  }

  private clearTurnTimer() {
    if (this.turnTimerInterval) {
      clearInterval(this.turnTimerInterval);
      this.turnTimerInterval = null;
    }
  }

  onDispose() {
    this.clearTurnTimer();
  }
}
