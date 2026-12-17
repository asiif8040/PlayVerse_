import { Chess } from "chess.js";
import type { BotDifficulty } from "@playverse/shared-types";
import { checkTicTacToeWinner, isValidTicTacToeMove } from "./ticTacToe.js";
import {
  checkConnectFourWinner,
  CONNECT_FOUR_COLS,
  CONNECT_FOUR_ROWS,
  getLowestAvailableRow,
} from "./connectFour.js";

// ============================================================================
// TIC TAC TOE AI (Minimax)
// ============================================================================
function minimaxTTT(
  board: string[],
  depth: number,
  isMax: boolean,
  botMark: "X" | "O",
  humanMark: "X" | "O"
): number {
  const res = checkTicTacToeWinner(board);
  if (res.winner === botMark) return 10 - depth;
  if (res.winner === humanMark) return depth - 10;
  if (res.winner === "draw") return 0;

  let best = isMax ? -Infinity : Infinity;
  for (let i = 0; i < 9; i++) {
    if (board[i] === "") {
      board[i] = isMax ? botMark : humanMark;
      const score = minimaxTTT(board, depth + 1, !isMax, botMark, humanMark);
      board[i] = "";
      best = isMax ? Math.max(best, score) : Math.min(best, score);
    }
  }
  return best;
}

export function pickTicTacToeBotMove(
  board: readonly string[],
  botMark: "X" | "O",
  difficulty: BotDifficulty
): number {
  const available: number[] = [];
  for (let i = 0; i < 9; i++) {
    if (isValidTicTacToeMove(board, i)) available.push(i);
  }
  if (available.length === 0) return -1;

  const optimalChance =
    difficulty === "easy" ? 0.3 : difficulty === "medium" ? 0.65 : 1.0;

  if (Math.random() > optimalChance) {
    return available[Math.floor(Math.random() * available.length)];
  }

  const humanMark = botMark === "X" ? "O" : "X";
  const copy = [...board];
  let bestScore = -Infinity;
  let bestMove = available[0];

  for (const idx of available) {
    copy[idx] = botMark;
    const score = minimaxTTT(copy, 0, false, botMark, humanMark);
    copy[idx] = "";
    if (score > bestScore) {
      bestScore = score;
      bestMove = idx;
    }
  }
  return bestMove;
}

// ============================================================================
// CONNECT FOUR AI (Alpha-Beta + Heuristic)
// ============================================================================
function evaluateConnectFourWindow(window: number[], botDisc: number): number {
  const humanDisc = botDisc === 1 ? 2 : 1;
  const botCount = window.filter((c) => c === botDisc).length;
  const humanCount = window.filter((c) => c === humanDisc).length;
  const emptyCount = window.filter((c) => c === 0).length;

  if (botCount === 4) return 1000;
  if (humanCount === 4) return -1000;
  if (botCount === 3 && emptyCount === 1) return 15;
  if (botCount === 2 && emptyCount === 2) return 4;
  if (humanCount === 3 && emptyCount === 1) return -25;
  return 0;
}

function scoreConnectFourBoard(board: number[], botDisc: number): number {
  let score = 0;
  // Center column preference
  const centerCol = Math.floor(CONNECT_FOUR_COLS / 2);
  for (let r = 0; r < CONNECT_FOUR_ROWS; r++) {
    if (board[r * CONNECT_FOUR_COLS + centerCol] === botDisc) score += 4;
  }

  // Horizontal
  for (let r = 0; r < CONNECT_FOUR_ROWS; r++) {
    for (let c = 0; c <= CONNECT_FOUR_COLS - 4; c++) {
      score += evaluateConnectFourWindow(
        [0, 1, 2, 3].map((k) => board[r * CONNECT_FOUR_COLS + c + k]),
        botDisc
      );
    }
  }
  // Vertical
  for (let c = 0; c < CONNECT_FOUR_COLS; c++) {
    for (let r = 0; r <= CONNECT_FOUR_ROWS - 4; r++) {
      score += evaluateConnectFourWindow(
        [0, 1, 2, 3].map((k) => board[(r + k) * CONNECT_FOUR_COLS + c]),
        botDisc
      );
    }
  }
  // Diagonals
  for (let r = 0; r <= CONNECT_FOUR_ROWS - 4; r++) {
    for (let c = 0; c <= CONNECT_FOUR_COLS - 4; c++) {
      score += evaluateConnectFourWindow(
        [0, 1, 2, 3].map((k) => board[(r + k) * CONNECT_FOUR_COLS + c + k]),
        botDisc
      );
      score += evaluateConnectFourWindow(
        [0, 1, 2, 3].map((k) => board[(r + 3 - k) * CONNECT_FOUR_COLS + c + k]),
        botDisc
      );
    }
  }
  return score;
}

function minimaxC4(
  board: number[],
  depth: number,
  alpha: number,
  beta: number,
  maximizing: boolean,
  botDisc: number
): { col: number; score: number } {
  const validCols = [3, 2, 4, 1, 5, 0, 6].filter(
    (c) => getLowestAvailableRow(board, c) !== -1
  );
  const res = checkConnectFourWinner(board);
  if (res.winner === botDisc) return { col: -1, score: 100000 + depth };
  if (res.winner && res.winner !== "draw") return { col: -1, score: -100000 - depth };
  if (res.winner === "draw" || validCols.length === 0) return { col: -1, score: 0 };
  if (depth === 0) return { col: -1, score: scoreConnectFourBoard(board, botDisc) };

  const humanDisc = botDisc === 1 ? 2 : 1;
  let bestCol = validCols[0];

  if (maximizing) {
    let value = -Infinity;
    for (const col of validCols) {
      const row = getLowestAvailableRow(board, col);
      board[row * CONNECT_FOUR_COLS + col] = botDisc;
      const next = minimaxC4(board, depth - 1, alpha, beta, false, botDisc).score;
      board[row * CONNECT_FOUR_COLS + col] = 0;
      if (next > value) {
        value = next;
        bestCol = col;
      }
      alpha = Math.max(alpha, value);
      if (alpha >= beta) break;
    }
    return { col: bestCol, score: value };
  } else {
    let value = Infinity;
    for (const col of validCols) {
      const row = getLowestAvailableRow(board, col);
      board[row * CONNECT_FOUR_COLS + col] = humanDisc;
      const next = minimaxC4(board, depth - 1, alpha, beta, true, botDisc).score;
      board[row * CONNECT_FOUR_COLS + col] = 0;
      if (next < value) {
        value = next;
        bestCol = col;
      }
      beta = Math.min(beta, value);
      if (alpha >= beta) break;
    }
    return { col: bestCol, score: value };
  }
}

export function pickConnectFourBotMove(
  board: readonly number[],
  botDisc: 1 | 2,
  difficulty: BotDifficulty
): number {
  const validCols = [0, 1, 2, 3, 4, 5, 6].filter(
    (c) => getLowestAvailableRow(board, c) !== -1
  );
  if (validCols.length === 0) return -1;

  if (difficulty === "easy" && Math.random() < 0.6) {
    return validCols[Math.floor(Math.random() * validCols.length)];
  }

  const depth =
    difficulty === "easy"
      ? 1
      : difficulty === "medium"
      ? 3
      : difficulty === "hard"
      ? 4
      : 5;

  return minimaxC4([...board], depth, -Infinity, Infinity, true, botDisc).col;
}

// ============================================================================
// CHESS AI (Alpha-Beta Material + Center Control)
// ============================================================================
const PIECE_VALUES: Record<string, number> = {
  p: 100,
  n: 320,
  b: 330,
  r: 500,
  q: 900,
  k: 20000,
};

function evaluateChessBoard(chess: Chess, botColor: "w" | "b"): number {
  if (chess.isCheckmate()) {
    return chess.turn() === botColor ? -100000 : 100000;
  }
  if (chess.isDraw()) return 0;

  let score = 0;
  const board = chess.board();
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const piece = board[r][c];
      if (!piece) continue;
      let val = PIECE_VALUES[piece.type] ?? 0;
      // Slight center-control bonus
      if (r >= 2 && r <= 5 && c >= 2 && c <= 5) val += 15;
      score += piece.color === botColor ? val : -val;
    }
  }
  return score;
}

function alphaBetaChess(
  chess: Chess,
  depth: number,
  alpha: number,
  beta: number,
  maximizing: boolean,
  botColor: "w" | "b"
): number {
  if (depth === 0 || chess.isGameOver()) {
    return evaluateChessBoard(chess, botColor);
  }

  const moves = chess.moves();
  if (maximizing) {
    let maxEval = -Infinity;
    for (const move of moves) {
      chess.move(move);
      const ev = alphaBetaChess(chess, depth - 1, alpha, beta, false, botColor);
      chess.undo();
      maxEval = Math.max(maxEval, ev);
      alpha = Math.max(alpha, ev);
      if (beta <= alpha) break;
    }
    return maxEval;
  } else {
    let minEval = Infinity;
    for (const move of moves) {
      chess.move(move);
      const ev = alphaBetaChess(chess, depth - 1, alpha, beta, true, botColor);
      chess.undo();
      minEval = Math.min(minEval, ev);
      beta = Math.min(beta, ev);
      if (beta <= alpha) break;
    }
    return minEval;
  }
}

export function pickChessBotMove(
  fen: string,
  difficulty: BotDifficulty
): { from: string; to: string; promotion?: "q" } | null {
  const chess = new Chess(fen);
  const moves = chess.moves({ verbose: true });
  if (moves.length === 0) return null;

  if (difficulty === "easy" && Math.random() < 0.65) {
    const m = moves[Math.floor(Math.random() * moves.length)];
    return { from: m.from, to: m.to, promotion: "q" };
  }

  const botColor = chess.turn();
  const depth =
    difficulty === "easy"
      ? 1
      : difficulty === "medium"
      ? 2
      : difficulty === "hard"
      ? 2
      : 3;

  // Order captures first for better alpha-beta pruning
  const ordered = [...moves].sort((a, b) => (b.captured ? 1 : 0) - (a.captured ? 1 : 0));

  let bestScore = -Infinity;
  let bestMove = ordered[0];

  for (const m of ordered) {
    chess.move(m);
    const score = alphaBetaChess(chess, depth - 1, -Infinity, Infinity, false, botColor);
    chess.undo();
    if (score > bestScore) {
      bestScore = score;
      bestMove = m;
    }
  }

  return { from: bestMove.from, to: bestMove.to, promotion: "q" };
}
