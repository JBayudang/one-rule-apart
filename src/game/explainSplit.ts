import type { CustomRule } from './customRules'
import type { Frame } from './findShortestReplay'
import type { Ruleset } from './houseRules'
import { emptyBoard, outcome, place, type Outcome } from './ticTacToe'

interface Observation {
  move: number
  result: Outcome | 'blocked'
}

export interface ClauseEvidence extends Observation {
  rule: CustomRule
}

// Follow the displayed moves. Searching for a different shortest game under
// each clause would explain a different sequence. Stop if a clause ends it early.
function replayClause(rule: CustomRule, frames: readonly Frame[]): ClauseEvidence {
  let board = emptyBoard()
  for (let move = 0; move < frames.length; move++) {
    const square = frames[move]!.square
    if (square !== null) {
      const next = place(board, square, rule)
      if (!next) return { rule, move, result: 'blocked' }
      board = next
    }
    const result = outcome(board, rule)
    if (result !== 'playing' || move === frames.length - 1) return { rule, move, result }
  }
  throw new Error('A replay must include the opening position.')
}

export function explainSplit(rules: Ruleset, frames: readonly Frame[]) {
  if (typeof rules !== 'object' || rules.kind !== 'pair') return
  const final = frames.at(-1)
  if (!final) return
  const result = final.blocked ? 'blocked' : outcome(final.house, rules)
  if (result === outcome(final.standard, 'standard')) return

  const evidence = rules.clauses.map(rule => replayClause(rule, frames))
  const [first, second] = evidence.map(check => check.move === frames.length - 1 && check.result === result)
  const cause = first && second ? 'either' : first ? 'first' : second ? 'second' : 'joint'
  return { cause, evidence } as const
}
