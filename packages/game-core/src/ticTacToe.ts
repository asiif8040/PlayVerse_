export type TicTacToeCell = "" | "X" | "O";

export interface TicTacToeCheckResult {
  winner: "X" | "O" | "draw" | null;
  winningLine: number[] | null;
}

const WIN_LINES = [
  [0, 1, 2],
  [3, 4, 5],
  [6, 7, 8],
  [0, 3, 6],
  [1, 4, 7],
  [2, 5, 8],
  [0, 4, 8],
  [2, 4, 6],
];

export function createTicTacToeBoard(): TicTacToeCell[] {
  return Array<TicTacToeCell>(9).fill("");
}

export function isValidTicTacToeMove(board: readonly string[], index: number): boolean {
  return Number.isInteger(index) && index >= 0 && index < 9 && board[index] === "";
}

export function checkTicTacToeWinner(board: readonly string[]): TicTacToeCheckResult {
  for (const line of WIN_LINES) {
    const [a, b, c] = line;
    if (board[a] && board[a] === board[b] && board[a] === board[c]) {
      return { winner: board[a] as "X" | "O", winningLine: line };
    }
  }
  if (board.every((cell) => cell !== "")) {
    return { winner: "draw", winningLine: null };
  }
  return { winner: null, winningLine: null };
}
