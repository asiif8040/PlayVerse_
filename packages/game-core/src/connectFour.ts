export const CONNECT_FOUR_ROWS = 6;
export const CONNECT_FOUR_COLS = 7;

export interface ConnectFourCheckResult {
  winner: 1 | 2 | "draw" | null;
  winningCells: number[] | null;
}

export function createConnectFourBoard(): number[] {
  return Array<number>(CONNECT_FOUR_ROWS * CONNECT_FOUR_COLS).fill(0);
}

export function getLowestAvailableRow(board: readonly number[], col: number): number {
  if (!Number.isInteger(col) || col < 0 || col >= CONNECT_FOUR_COLS) {
    return -1;
  }
  for (let row = CONNECT_FOUR_ROWS - 1; row >= 0; row--) {
    if (board[row * CONNECT_FOUR_COLS + col] === 0) {
      return row;
    }
  }
  return -1;
}

export function checkConnectFourWinner(board: readonly number[]): ConnectFourCheckResult {
  const directions = [
    [0, 1],  // horizontal
    [1, 0],  // vertical
    [1, 1],  // diagonal down-right
    [1, -1], // diagonal down-left
  ];

  for (let r = 0; r < CONNECT_FOUR_ROWS; r++) {
    for (let c = 0; c < CONNECT_FOUR_COLS; c++) {
      const player = board[r * CONNECT_FOUR_COLS + c];
      if (player === 0) continue;

      for (const [dr, dc] of directions) {
        const cells: number[] = [r * CONNECT_FOUR_COLS + c];
        for (let step = 1; step < 4; step++) {
          const nr = r + dr * step;
          const nc = c + dc * step;
          if (
            nr < 0 ||
            nr >= CONNECT_FOUR_ROWS ||
            nc < 0 ||
            nc >= CONNECT_FOUR_COLS ||
            board[nr * CONNECT_FOUR_COLS + nc] !== player
          ) {
            break;
          }
          cells.push(nr * CONNECT_FOUR_COLS + nc);
        }
        if (cells.length === 4) {
          return { winner: player as 1 | 2, winningCells: cells };
        }
      }
    }
  }

  if (board.every((cell) => cell !== 0)) {
    return { winner: "draw", winningCells: null };
  }

  return { winner: null, winningCells: null };
}
