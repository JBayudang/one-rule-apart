import { expect, it } from 'vitest'
import { choiceFromId, type Ruleset } from '../src/game/houseRules'
import { interpretAiRule } from '../src/language/aiRule'
import { emptyBoard, outcome, place } from '../src/game/ticTacToe'
import { findShortestReplay } from '../src/game/findShortestReplay'

const example = 'O must open in a corner and two in a row wins'

function pair(text: string) {
  const choice = interpretAiRule(text)
  if (!choice || typeof choice.rules !== 'object' || choice.rules.kind !== 'pair') {
    throw new Error('Expected two rules for ' + text)
  }
  return choice
}

function play(squares: number[], rules: Ruleset) {
  let board = emptyBoard()
  for (const square of squares) {
    const next = place(board, square, rules)
    if (!next) throw new Error('Unexpected blocked square ' + square)
    board = next
  }
  return board
}

it('confirms the two clauses and restores both from the shared ID', () => {
  const choice = pair(example)
  expect(choice.meaning).toMatch(/O.*corners.*first turn/s)
  expect(choice.meaning).toMatch(/run of 2/)
  expect(choiceFromId(choice.id)).toEqual(choice)
})

it('finds a shortest blocked second move, and applies the other clause after a legal opening', () => {
  const { rules } = pair(example)
  // All nine possible first moves agree; one second move is enough to distinguish the rules.
  for (let i = 0; i < 9; i++) {
    const standard = play([i], 'standard')
    const house = play([i], rules)
    expect(house).toEqual(standard)
    expect(outcome(house, rules)).toBe(outcome(standard, 'standard'))
  }
  const replay = findShortestReplay(rules)
  expect(replay.map(frame => frame.square)).toEqual([null, 0, 1])
  expect(replay[2]!.blocked).toBe(true)
  expect(replay[2]!.house[1]).toBeNull()
  const legal = play([0, 2, 3], rules)
  expect(outcome(legal, rules)).toBe('X')
  expect(outcome(legal, 'standard')).toBe('playing')
  expect(findShortestReplay(pair('Two in a row wins and O must open in a corner').rules)).toEqual(replay)
})

it('checks the clauses together when their intersection prevents any opening', () => {
  const { rules } = pair('X must open in a corner and X must open in the center')
  expect(outcome(emptyBoard(), rules)).toBe('draw')
  expect(findShortestReplay(rules)).toHaveLength(1)
})

it('carries an explicit subject to an elliptical second placement clause', () => {
  const { rules } = pair('X cannot take the center and must start in a corner')
  expect(place(emptyBoard(), 1, rules)).toBeNull()
  expect(place(play([0], rules), 4, rules)).not.toBeNull()
})

it('preserves a coordinate conjunction inside one clause', () => {
  const { rules } = pair('Claim top left and bottom right to win and O must open in a corner')
  const board = play([0, 2, 8], rules)
  expect(outcome(board, rules)).toBe('X')
})

it('applies a directional filter to the companion scoring rule', () => {
  const { rules } = pair('No diagonals and two in a row wins')
  expect(outcome(play([0, 2, 4], rules), rules)).toBe('playing')
  expect(outcome(play([0, 2, 3], rules), rules)).toBe('X')
})

it('reports an explicit draw for competing simultaneous scoring outcomes in either order', () => {
  for (const wording of ['Taking the center loses the game and two in a row wins',
    'Two in a row wins and taking the center loses the game']) {
    const choice = pair(wording)
    expect(choice.meaning).toContain('drawn')
    expect(outcome(play([0, 2, 4], choice.rules), choice.rules)).toBe('draw')
  }
})

it('exhausts the shared game when neither clause can change the result', () => {
  const { rules } = pair('Claim all of the top row to win and three in a row wins')
  expect(outcome(emptyBoard(), rules)).toBe('playing')
  expect(findShortestReplay(rules)).toHaveLength(1)
})

it.each(['O must open in a corner and roll a die', 'Roll a die and two in a row wins',
  'O must open in a corner and two in a row wins and claim all four corners to win',
  'Two in a row wins and two in a row loses', 'O must open in a corner and',
])('rejects an incomplete, unsupported, or conflicting pair: %s', text => {
  expect(interpretAiRule(text)).toBeUndefined()
})

it.each(['v2~no-diagonals~bad', 'v2~no-diagonals~three-loses~no-center-first', 'v2~~no-diagonals'])(
  'rejects malformed pair links: %s', key => expect(choiceFromId(key)).toBeUndefined(),
)
