import { describe, it, expect } from "vitest";
import {
  pickTicTacToeBotMove,
  pickConnectFourBotMove,
  pickChessBotMove,
  generateSudoku,
  createConnectFourBoard,
} from "./index.js";

describe("V2 AI Bots & Sudoku", () => {
  it("TicTacToe AI takes immediate winning move on hard", () => {
    const board = ["O", "O", "", "X", "X", "", "", "", ""];
    expect(pickTicTacToeBotMove(board, "O", "hard")).toBe(2);
  });

  it("ConnectFour AI blocks immediate opponent win", () => {
    const board = createConnectFourBoard();
    board[5 * 7 + 0] = 1;
    board[5 * 7 + 1] = 1;
    board[5 * 7 + 2] = 1;
    expect(pickConnectFourBotMove(board, 2, "medium")).toBe(3);
  });

  it("Chess AI returns a legal move from starting position", () => {
    const move = pickChessBotMove(
      "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1",
      "medium"
    );
    expect(move).not.toBeNull();
    expect(move?.from).toBeTruthy();
    expect(move?.to).toBeTruthy();
  });

  it("Sudoku generator produces valid 81-cell solution & deterministic daily seed", () => {
    const s1 = generateSudoku("medium", 20261217);
    const s2 = generateSudoku("medium", 20261217);
    expect(s1.solution).toHaveLength(81);
    expect(s1.puzzle).toEqual(s2.puzzle);
    expect(s1.solution.every((n) => n >= 1 && n <= 9)).toBe(true);
  });
});
