import type { Ruleset } from './houseRules'
import { emptyBoard, nextPlayer, outcome, place, type Board, type Player } from './ticTacToe'

export interface Frame {
  standard: Board
  house: Board
  square: number | null
  player: Player | null
  blocked: boolean
}

export function findShortestReplay(rule: Ruleset): Frame[] {
  const initial = emptyBoard()
  const start: Frame = { standard: initial, house: initial, square: null, player: null, blocked: false }
  // Intersecting placement rules can leave X with no legal opening.
  if (outcome(initial, rule) !== outcome(initial, 'standard')) return [start]
  const queue: Frame[][] = [[start]]
  const seen = new Set<string>()

  // Until the first difference, both boards contain exactly the same marks.
  for (let head = 0; head < queue.length; head++) {
    const history = queue[head]!
    const board = history[history.length - 1]!.standard
    for (let square = 0; square < 9; square++) {
      const standard = place(board, square, 'standard')
      if (!standard) continue
      const house = place(board, square, rule)
      const frame: Frame = { standard, house: house ?? board, square, player: nextPlayer(board), blocked: house === null }
      const result = outcome(standard, 'standard')
      if (!house || result !== outcome(house, rule)) return [...history, frame]

      const key = standard.map(cell => cell ?? '.').join('')
      if (result === 'playing' && !seen.has(key)) {
        seen.add(key)
        queue.push([...history, frame])
      }
    }
  }
  // Both empty boards were playable and no reachable move separated them.
  return [start]
}
