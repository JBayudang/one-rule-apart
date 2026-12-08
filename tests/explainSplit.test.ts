import { expect, it } from 'vitest'
import { explainSplit } from '../src/game/explainSplit'
import { findShortestReplay, type Frame } from '../src/game/findShortestReplay'
import { choiceFromId } from '../src/game/houseRules'
import { emptyBoard, nextPlayer, place } from '../src/game/ticTacToe'

const opening = 'v1.placement.O.1.325.require'
const twoWins = 'v1.line.2.7.win'

function check(first: string, second: string) {
  const rules = choiceFromId(['v2', first, second].join('~'))!.rules
  return explainSplit(rules, findShortestReplay(rules))
}

it('attributes the blocked second move to the opening rule in either input order', () => {
  const answer = check(opening, twoWins)
  expect(answer?.cause).toBe('first')
  expect(answer?.evidence).toMatchObject([{ move: 2, result: 'blocked' }, { move: 2, result: 'playing' }])
  expect(check(twoWins, opening)?.cause).toBe('second')
})

it('credits both independently sufficient rules for blocking the very same square', () => {
  const answer = check('v1.placement.X.1.325.avoid', 'v1.placement.X.0.1.avoid')
  expect(answer?.cause).toBe('either')
  expect(answer?.evidence).toMatchObject([{ move: 1, result: 'blocked' }, { move: 1, result: 'blocked' }])
})

it('recognizes a draw requiring both restrictions before the first move', () => {
  const answer = check('v1.placement.X.1.325.require', 'v1.placement.X.1.16.require')
  expect(answer?.cause).toBe('joint')
  expect(answer?.evidence).toMatchObject([{ move: 0, result: 'playing' }, { move: 0, result: 'playing' }])
})

it('recognizes a joint draw even though either scoring condition alone produces a win', () => {
  const answer = check('v1.collect.both.1.one.win', 'v1.collect.X.1.one.lose')
  expect(answer?.cause).toBe('joint')
  expect(answer?.evidence).toMatchObject([{ move: 1, result: 'X' }, { move: 1, result: 'O' }])
})

it('uses the original clauses after merging line conditions', () => {
  const answer = check('no-diagonals', twoWins)
  expect(answer?.cause).toBe('second')
  expect(answer?.evidence).toMatchObject([
    { rule: { kind: 'line', length: 3, directions: 3 }, result: 'playing' },
    { rule: { kind: 'line', length: 2, directions: 7 }, result: 'X' },
  ])
})

it('distinguishes a solo win earlier in the same sequence from winning at the split', () => {
  const rules = choiceFromId('v2~v1.line.3.1.win~' + twoWins)!.rules
  const board = emptyBoard()
  const frames: Frame[] = [{ standard: board, house: board, square: null, player: null, blocked: false }]
  for (const square of [0, 8, 4, 1, 5]) {
    const previous = frames.at(-1)!
    frames.push({
      standard: place(previous.standard, square, 'standard')!, house: place(previous.house, square, rules)!,
      square, player: nextPlayer(previous.standard), blocked: false,
    })
  }
  const answer = explainSplit(rules, frames)
  expect(answer?.cause).toBe('joint')
  expect(answer?.evidence).toMatchObject([{ move: 5, result: 'playing' }, { move: 3, result: 'X' }])
})

it('omits attribution for equivalent games and single rules', () => {
  expect(check('v1.line.3.7.win', 'v1.collect.O.511.all.win')).toBeUndefined()
  expect(explainSplit('no-diagonals', findShortestReplay('no-diagonals'))).toBeUndefined()
})
