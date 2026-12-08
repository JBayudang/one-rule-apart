import { presetRules, type Ruleset } from './houseRules'

export type Player = 'X' | 'O'
export type Board = readonly (Player | null)[]
export type Outcome = 'playing' | 'draw' | Player

export { squareNames } from './customRules'
import { positions, type CustomRule } from './customRules'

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

// Direction bits in the shared format are horizontal=1, vertical=2, diagonal=4.
const lineSets = new Map<string, readonly (readonly number[])[]>()
function customLines(rule: Extract<CustomRule, {kind: 'line'}>) {
  const key = rule.length + '/' + rule.directions
  let lines = lineSets.get(key)
  if (!lines) {
    lines = allLines.filter((_, i) => rule.directions & (i < 3 ? 1 : i < 6 ? 2 : 4))
      .flatMap<readonly number[]>(line => rule.length === 3 ? [line] : [line.slice(0, 2), line.slice(1)])
    lineSets.set(key, lines)
  }
  return lines
}

function collection(board: Board, rule: Extract<CustomRule, {kind: 'collect'}>): number[] | undefined {
  const cells = positions(rule.mask)
  const owned = cells.filter(i => board[i] && (rule.actor === 'both' || board[i] === rule.actor))
  if (rule.count === 'one') return owned.length ? [owned[0]!] : undefined
  return owned.length === cells.length && owned.every(i => board[i] === board[owned[0]!]) ? owned : undefined
}

function partsOf(rules: Ruleset): readonly CustomRule[] {
  if (rules === 'standard') return []
  if (typeof rules === 'string') return [presetRules[rules]]
  return rules.kind === 'pair' ? rules.parts : [rules]
}

interface Result {
  outcome: Outcome
  cells?: readonly number[]
}

function matchingLine(board: Board, lines: readonly (readonly number[])[]) {
  return lines.find(line => board[line[0]!] && line.every(i => board[i] === board[line[0]!]))
}

function allowedSquare(board: Board, square: number, parts: readonly CustomRule[], player: Player): boolean {
  return parts.every(rule => {
    if (rule.kind !== 'placement' || (rule.actor !== 'both' && rule.actor !== player)) return true
    if (rule.turn && rule.turn !== board.filter(cell => cell === player).length + 1) return true
    const selected = Boolean(rule.mask & (1 << square))
    return rule.mode === 'require' ? selected : !selected
  })
}

function evaluate(board: Board, parts: readonly CustomRule[]): Result {
  let hasLineRule = false
  let result: Result | undefined
  for (const rule of parts) {
    if (rule.kind === 'placement') continue
    if (rule.kind === 'line') hasLineRule = true
    const cells = rule.kind === 'line' ? matchingLine(board, customLines(rule)) : collection(board, rule)
    if (!cells) continue
    const owner = board[cells[0]!]!
    const winner = rule.payoff === 'win' ? owner : otherPlayer(owner)
    if (result && result.outcome !== winner) return { outcome: 'draw', cells: [...new Set([...result.cells!, ...cells])] }
    result ??= { outcome: winner, cells }
  }
  if (result) return result
  if (!hasLineRule) {
    const cells = matchingLine(board, allLines)
    if (cells) return { outcome: board[cells[0]!]!, cells }
  }
  const player = nextPlayer(board)
  const playable = board.some((cell, i) => cell === null && allowedSquare(board, i, parts, player))
  return { outcome: playable ? 'playing' : 'draw' }
}

export function completedLine(board: Board, rules: Ruleset): readonly number[] | undefined {
  return evaluate(board, partsOf(rules)).cells
}

export function outcome(board: Board, rules: Ruleset): Outcome {
  return evaluate(board, partsOf(rules)).outcome
}

// A rejected move leaves the input board untouched.
export function place(board: Board, square: number, rules: Ruleset): Board | null {
  const parts = partsOf(rules)
  if (board[square] !== null || evaluate(board, parts).outcome !== 'playing') return null
  const player = nextPlayer(board)
  if (!allowedSquare(board, square, parts, player)) return null
  return board.map((cell, index) => index === square ? player : cell)
}
