import { describe, it, expect } from "vitest";
import {
  createTicTacToeBoard,
  isValidTicTacToeMove,
  checkTicTacToeWinner,
  createConnectFourBoard,
  getLowestAvailableRow,
  checkConnectFourWinner,
  ChessEngine,
} from "./index.js";

describe("TicTacToe Rules", () => {
  it("validates legal and illegal moves", () => {
    const board = createTicTacToeBoard();
    expect(isValidTicTacToeMove(board, 0)).toBe(true);
    expect(isValidTicTacToeMove(board, 9)).toBe(false);
    board[0] = "X";
    expect(isValidTicTacToeMove(board, 0)).toBe(false);
  });

  it("detects row, diagonal, and draw outcomes", () => {
    expect(checkTicTacToeWinner(["X", "X", "X", "", "O", "O", "", "", ""])).toEqual({
      winner: "X",
      winningLine: [0, 1, 2],
    });
    expect(checkTicTacToeWinner(["O", "X", "O", "X", "O", "X", "X", "O", "X"])).toEqual({
      winner: "draw",
      winningLine: null,
    });
  });
});

describe("ConnectFour Rules", () => {
  it("drops discs to the lowest available row", () => {
    const board = createConnectFourBoard();
    expect(getLowestAvailableRow(board, 3)).toBe(5);
    board[5 * 7 + 3] = 1;
    expect(getLowestAvailableRow(board, 3)).toBe(4);
  });

  it("detects horizontal 4-in-a-row", () => {
    const board = createConnectFourBoard();
    board[5 * 7 + 0] = 2;
    board[5 * 7 + 1] = 2;
    board[5 * 7 + 2] = 2;
    board[5 * 7 + 3] = 2;
    const res = checkConnectFourWinner(board);
    expect(res.winner).toBe(2);
    expect(res.winningCells).toHaveLength(4);
  });
});

describe("ChessEngine Rules", () => {
  it("rejects illegal moves and accepts legal openings", () => {
    const engine = new ChessEngine();
    expect(engine.tryMove({ from: "e2", to: "e5" }).valid).toBe(false);
    const legal = engine.tryMove({ from: "e2", to: "e4" });
    expect(legal.valid).toBe(true);
    expect(legal.status.turn).toBe("b");
  });

  it("detects Fool's Mate checkmate", () => {
    const engine = new ChessEngine();
    expect(engine.tryMove({ from: "f2", to: "f3" }).valid).toBe(true);
    expect(engine.tryMove({ from: "e7", to: "e5" }).valid).toBe(true);
    expect(engine.tryMove({ from: "g2", to: "g4" }).valid).toBe(true);
    const mate = engine.tryMove({ from: "d8", to: "h4" });
    expect(mate.valid).toBe(true);
    expect(mate.status.isCheckmate).toBe(true);
    expect(mate.status.winnerColor).toBe("b");
  });
});
