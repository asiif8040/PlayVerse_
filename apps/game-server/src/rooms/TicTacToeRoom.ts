import { ArraySchema, type } from "@colyseus/schema";
import { BaseRoomState } from "../schemas/BaseRoomState.js";
import { BaseGameRoom } from "./BaseGameRoom.js";
import {
  checkTicTacToeWinner,
  isValidTicTacToeMove,
} from "@playverse/game-core";

export class TicTacToeState extends BaseRoomState {
  @type(["string"]) board = new ArraySchema<string>("", "", "", "", "", "", "", "", "");
  @type(["number"]) winningLine = new ArraySchema<number>();
  @type("string") xSessionId: string = "";
  @type("string") oSessionId: string = "";
}

export class TicTacToeRoom extends BaseGameRoom<TicTacToeState> {
  protected readonly gameId = "tic-tac-toe";
  maxClients = 2;
  minPlayers = 2;
  private turnTimerInterval: ReturnType<typeof setInterval> | null = null;

  protected createInitialState(): TicTacToeState {
    return new TicTacToeState();
  }

  async onCreate(options: Record<string, unknown>) {
    await super.onCreate(options);

    this.onMessage("move", (client, payload: { index?: number }) => {
      if (!this.rateLimiter.allow(client.sessionId)) return;
      if (this.state.phase !== "playing") return;
      if (client.sessionId !== this.state.currentTurnSessionId) return;

      const index = Number(payload?.index);
      const boardArr = Array.from(this.state.board);
      if (!isValidTicTacToeMove(boardArr, index)) return;

      const mark = client.sessionId === this.state.xSessionId ? "X" : "O";
      this.state.board[index] = mark;

      const result = checkTicTacToeWinner(Array.from(this.state.board));
      if (result.winner) {
        this.clearTurnTimer();
        if (result.winningLine) {
          this.state.winningLine.clear();
          result.winningLine.forEach((i) => this.state.winningLine.push(i));
        }
        if (result.winner === "draw") {
          this.finishMatch("draw", "Board full — Draw!");
        } else {
          const winnerId =
            result.winner === "X" ? this.state.xSessionId : this.state.oSessionId;
          const winnerName = this.state.players.get(winnerId)?.username ?? result.winner;
          this.finishMatch(winnerId, `${winnerName} (${result.winner}) wins!`);
        }
        return;
      }

      // Switch turn
      this.state.currentTurnSessionId =
        client.sessionId === this.state.xSessionId
          ? this.state.oSessionId
          : this.state.xSessionId;
      this.resetTurnTimer();
    });
  }

  protected onGameStart(): void {
    const players = Array.from(this.state.players.values());
    if (players.length < 2) return;

    this.state.xSessionId = players[0].sessionId;
    this.state.oSessionId = players[1].sessionId;
    this.state.currentTurnSessionId = this.state.xSessionId;
    this.resetTurnTimer();
  }

  protected onGameReset(): void {
    for (let i = 0; i < 9; i++) {
      this.state.board[i] = "";
    }
    this.state.winningLine.clear();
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
    this.state.turnTimeRemaining = 10;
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
