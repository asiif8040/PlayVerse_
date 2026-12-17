import { describe, it, expect } from "vitest";
import { TicTacToeState } from "./TicTacToeRoom.js";
import { ConnectFourState } from "./ConnectFourRoom.js";
import { ChessState } from "./ChessRoom.js";
import { SnakeArenaState } from "./SnakeArenaRoom.js";
import { SpaceShooterState } from "./SpaceShooterRoom.js";

describe("Colyseus Room Schemas", () => {
  it("initializes TicTacToeState with 9 empty cells", () => {
    const state = new TicTacToeState();
    expect(state.board.length).toBe(9);
    expect(state.phase).toBe("waiting");
  });

  it("initializes ConnectFourState with 42 empty cells", () => {
    const state = new ConnectFourState();
    expect(state.board.length).toBe(42);
  });

  it("initializes ChessState with standard starting FEN", () => {
    const state = new ChessState();
    expect(state.fen).toContain("rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w");
  });

  it("initializes SnakeArenaState and SpaceShooterState", () => {
    const snake = new SnakeArenaState();
    expect(snake.gridSize).toBe(24);
    const shooter = new SpaceShooterState();
    expect(shooter.width).toBe(800);
    expect(shooter.height).toBe(520);
  });
});
