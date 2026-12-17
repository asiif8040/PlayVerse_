import { Chess, type Square } from "chess.js";

export interface ChessMoveInput {
  from: string;
  to: string;
  promotion?: "q" | "r" | "b" | "n";
}

export interface ChessStatus {
  fen: string;
  turn: "w" | "b";
  isCheck: boolean;
  isCheckmate: boolean;
  isDraw: boolean;
  isStalemate: boolean;
  isThreefoldRepetition: boolean;
  isInsufficientMaterial: boolean;
  isGameOver: boolean;
  winnerColor: "w" | "b" | "draw" | null;
  history: string[];
}

export class ChessEngine {
  private chess: Chess;

  constructor(fen?: string) {
    this.chess = fen ? new Chess(fen) : new Chess();
  }

  tryMove(input: ChessMoveInput): { valid: boolean; san?: string; status: ChessStatus } {
    try {
      const move = this.chess.move({
        from: input.from as Square,
        to: input.to as Square,
        promotion: input.promotion ?? "q",
      });
      if (!move) {
        return { valid: false, status: this.getStatus() };
      }
      return { valid: true, san: move.san, status: this.getStatus() };
    } catch {
      return { valid: false, status: this.getStatus() };
    }
  }

  getLegalMovesForSquare(square: string): string[] {
    try {
      const moves = this.chess.moves({ square: square as Square, verbose: true });
      return moves.map((m) => m.to);
    } catch {
      return [];
    }
  }

  getStatus(): ChessStatus {
    const isCheckmate = this.chess.isCheckmate();
    const isDraw = this.chess.isDraw();
    const isGameOver = this.chess.isGameOver();
    let winnerColor: "w" | "b" | "draw" | null = null;

    if (isCheckmate) {
      // Turn belongs to the side that is checkmated, so the opposite color won
      winnerColor = this.chess.turn() === "w" ? "b" : "w";
    } else if (isDraw || isGameOver) {
      winnerColor = "draw";
    }

    return {
      fen: this.chess.fen(),
      turn: this.chess.turn(),
      isCheck: this.chess.isCheck(),
      isCheckmate,
      isDraw,
      isStalemate: this.chess.isStalemate(),
      isThreefoldRepetition: this.chess.isThreefoldRepetition(),
      isInsufficientMaterial: this.chess.isInsufficientMaterial(),
      isGameOver,
      winnerColor,
      history: this.chess.history(),
    };
  }
}
