import type { Ruleset } from './houseRules'

export type Player = 'X' | 'O'
export type Board = readonly (Player | null)[]
export type Outcome = 'playing' | 'draw' | Player

export const squareNames = [
  'top left', 'top middle', 'top right',
  'middle left', 'center', 'middle right',
  'bottom left', 'bottom middle', 'bottom right',
] as const

const straightLines = [
  [0, 1, 2], [3, 4, 5], [6, 7, 8],
  [0, 3, 6], [1, 4, 7], [2, 5, 8],
] as const
const allLines = [...straightLines, [0, 4, 8], [2, 4, 6]] as const

export function emptyBoard(): Board {
  return Array.from({ length: 9 }, () => null)
}

export function otherPlayer(player: Player): Player {
  return player === 'X' ? 'O' : 'X'
}

export function nextPlayer(board: Board): Player {
  return board.filter(Boolean).length % 2 === 0 ? 'X' : 'O'
}

export function completedLine(board: Board, rules: Ruleset): readonly number[] | undefined {
  const lines = rules === 'no-diagonals' ? straightLines : allLines
  return lines.find(([a, b, c]) => board[a] && board[a] === board[b] && board[a] === board[c])
}

export function outcome(board: Board, rules: Ruleset): Outcome {
  const line = completedLine(board, rules)
  if (line) {
    const owner = board[line[0]!]!
    return rules === 'three-loses' ? otherPlayer(owner) : owner
  }
  return board.includes(null) ? 'playing' : 'draw'
}

// A rejected move leaves the input board untouched.
export function place(board: Board, square: number, rules: Ruleset): Board | null {
  if (board[square] !== null || outcome(board, rules) !== 'playing') return null
  const player = nextPlayer(board)
  if (rules === 'no-center-first' && square === 4 && !board.includes(player)) return null
  return board.map((cell, index) => index === square ? player : cell)
}
