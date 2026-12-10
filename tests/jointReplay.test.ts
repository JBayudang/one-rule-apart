import { expect, it } from 'vitest'
import { choiceFromId, type Ruleset } from '../src/game/houseRules'
import { findShortestReplay, type Frame } from '../src/game/findShortestReplay'
import { explainSplit } from '../src/game/explainSplit'
import { emptyBoard, nextPlayer, outcome, place } from '../src/game/ticTacToe'

const twoWins = 'v1.line.2.7.win'

function pair(first: string, second: string) {
  return choiceFromId(['v2', first, second].join('~'))!.rules
}

// Independent minimality check: try every shared prefix through the depth bound,
// without merging positions, and use the replay explanation to qualify each split.
function jointWithin(rule: Ruleset, limit: number): boolean {
  const start = emptyBoard()
  function visit(frames: Frame[]): boolean {
    const frame = frames.at(-1)!
    const status = outcome(frame.standard, 'standard')
    if (frame.blocked || outcome(frame.house, rule) !== status) {
      return explainSplit(rule, frames)?.cause === 'joint'
    }
    if (frames.length - 1 === limit || status !== 'playing') return false
    for (let square = 0; square < 9; square++) {
      const standard = place(frame.standard, square, 'standard')
      if (!standard) continue
      const house = place(frame.house, square, rule)
      if (visit([...frames, { standard, house: house ?? frame.house, square, player: nextPlayer(frame.standard), blocked: !house }])) return true
    }
    return false
  }
  return visit([{ standard: start, house: start, square: null, player: null, blocked: false }])
}

it.each([
  ['v1.collect.both.16.one.lose', twoWins, 1, 3],
  [twoWins, 'v1.collect.both.16.one.lose', 1, 3],
  ['v1.line.3.1.win', twoWins, 3, 4],
] as const)('continues beyond an earlier ordinary split for %s and %s', (a, b, first, joint) => {
  const rule = pair(a, b)
  expect(findShortestReplay(rule)).toHaveLength(first + 1)
  const witness = findShortestReplay(rule, 'joint')
  expect(witness).toHaveLength(joint + 1)
  expect(explainSplit(rule, witness)?.cause).toBe('joint')
  expect(jointWithin(rule, joint - 1)).toBe(false)
  expect(jointWithin(rule, joint)).toBe(true)
})

it('retains an earlier solo ending as evidence when the pair can still play', () => {
  const rule = pair('v1.line.3.1.win', twoWins)
  const witness = findShortestReplay(rule, 'joint')
  expect(explainSplit(rule, witness)?.evidence[1]).toMatchObject({move: 3, result: 'X'})
  expect(outcome(witness.at(-1)!.house, rule)).toBe('O')
})

it('reports an exhausted search for independent or equivalent pairs', () => {
  for (const rule of [pair('v1.placement.O.1.325.require', twoWins), pair('v1.line.3.7.win', 'v1.collect.O.511.all.win')]) {
    expect(findShortestReplay(rule, 'joint')).toEqual([])
  }
})

it('preserves an immediate joint draw as a real zero-move witness', () => {
  const rule = pair('v1.placement.X.1.325.require', 'v1.placement.X.1.16.require')
  const witness = findShortestReplay(rule, 'joint')
  expect(witness).toHaveLength(1)
  expect(explainSplit(rule, witness)?.cause).toBe('joint')
})
