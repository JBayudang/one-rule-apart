import type { Ruleset } from './houseRules'
import { emptyBoard, nextPlayer, outcome, place, type Board, type Player } from './ticTacToe'

export interface Frame {
  standard: Board
  house: Board
  square: number | null
  player: Player | null
  blocked: boolean
}

export type ReplayMode = 'any' | 'joint'

export function findShortestReplay(rule: Ruleset, mode: ReplayMode = 'any'): Frame[] {
  const clauses = mode === 'joint' && typeof rule === 'object' && rule.kind === 'pair' ? rule.clauses : undefined
  if (mode === 'joint' && !clauses) return []
  const initial = emptyBoard()
  const start: Frame = { standard: initial, house: initial, square: null, player: null, blocked: false }
  const opening = outcome(initial, rule)
  if (opening !== 'playing') {
    return clauses?.some(clause => outcome(initial, clause) === opening) ? [] : [start]
  }
  const queue = [{ history: [start], active: clauses?.map(clause => outcome(initial, clause) === 'playing') }]
  const seen = new Set<string>()

  // Until the first difference, both boards contain exactly the same marks.
  for (let head = 0; head < queue.length; head++) {
    const { history, active } = queue[head]!
    const board = history[history.length - 1]!.standard
    for (let square = 0; square < 9; square++) {
      const standard = place(board, square, 'standard')
      if (!standard) continue
      const house = place(board, square, rule)
      const frame: Frame = { standard, house: house ?? board, square, player: nextPlayer(board), blocked: house === null }
      const result = outcome(standard, 'standard')
      const combined = house ? outcome(house, rule) : 'blocked'
      const solo = clauses?.map((clause, i) => {
        if (!active?.[i]) return
        const next = place(board, square, clause)
        return next ? outcome(next, clause) : 'blocked'
      })
      if (result !== combined) {
        if (!solo?.includes(combined)) return [...history, frame]
        continue
      }
      if (result !== 'playing') continue

      // Move order can end a solo game before another path reaches the same board.
      const nextActive = solo?.map(status => status === 'playing')
      const key = standard.map(cell => cell ?? '.').join('') + (nextActive?.join(',') ?? '')
      if (!seen.has(key)) {
        seen.add(key)
        queue.push({ history: [...history, frame], active: nextActive })
      }
    }
  }
  return mode === 'joint' ? [] : [start]
}
