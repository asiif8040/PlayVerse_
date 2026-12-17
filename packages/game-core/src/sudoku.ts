import type { BotDifficulty } from "@playverse/shared-types";

export interface SudokuPuzzle {
  puzzle: number[]; // 81 cells, 0 = blank
  solution: number[]; // 81 cells solved
}

function createRng(seed: number) {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

function isSafe(board: number[], row: number, col: number, num: number): boolean {
  for (let i = 0; i < 9; i++) {
    if (board[row * 9 + i] === num) return false;
    if (board[i * 9 + col] === num) return false;
  }
  const br = Math.floor(row / 3) * 3;
  const bc = Math.floor(col / 3) * 3;
  for (let r = 0; r < 3; r++) {
    for (let c = 0; c < 3; c++) {
      if (board[(br + r) * 9 + (bc + c)] === num) return false;
    }
  }
  return true;
}

function solveSudoku(board: number[], rng: () => number): boolean {
  const idx = board.indexOf(0);
  if (idx === -1) return true;
  const row = Math.floor(idx / 9);
  const col = idx % 9;
  const nums = [1, 2, 3, 4, 5, 6, 7, 8, 9].sort(() => rng() - 0.5);

  for (const num of nums) {
    if (isSafe(board, row, col, num)) {
      board[idx] = num;
      if (solveSudoku(board, rng)) return true;
      board[idx] = 0;
    }
  }
  return false;
}

export function generateSudoku(
  difficulty: BotDifficulty,
  dailySeed?: number
): SudokuPuzzle {
  const rng = dailySeed ? createRng(dailySeed) : Math.random;
  const solution = Array<number>(81).fill(0);
  solveSudoku(solution, rng);

  const cluesToRemove =
    difficulty === "easy"
      ? 36
      : difficulty === "medium"
      ? 45
      : difficulty === "hard"
      ? 52
      : 58;

  const puzzle = [...solution];
  const indices = Array.from({ length: 81 }, (_, i) => i).sort(() => rng() - 0.5);
  for (let i = 0; i < cluesToRemove; i++) {
    puzzle[indices[i]] = 0;
  }

  return { puzzle, solution };
}
