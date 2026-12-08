import { expect, it } from 'vitest'
import { findShortestReplay } from '../src/game/findShortestReplay'
import { houseRules, type RuleId } from '../src/game/houseRules'
import { emptyBoard, nextPlayer, outcome, place } from '../src/game/ticTacToe'

it.each(houseRules)('returns a minimal, reproducible witness for $title', rule => {
  // An opening restriction can differ on ply one. Three marks by one player
  // require at least five alternating plies, so neither scoring rule can differ earlier.
  const minimum: Record<RuleId, number> = { 'no-diagonals': 5, 'three-loses': 5, 'no-center-first': 1 }
  const frames = findShortestReplay(rule.id)
  expect(frames).toHaveLength(minimum[rule.id] + 1)
  expect(frames).toEqual(findShortestReplay(rule.id))
  expect(frames[0]!.standard).toEqual(emptyBoard())
  for (const [index, frame] of frames.entries()) {
    if (!index) continue
    const previous = frames[index - 1]!
    expect(frame.player).toBe(nextPlayer(previous.standard))
    expect(frame.standard).toEqual(place(previous.standard, frame.square!, 'standard'))
    const house = place(previous.house, frame.square!, rule.id)
    expect(frame.blocked).toBe(!house)
    expect(frame.house).toEqual(house ?? previous.house)
    const differs = !house || outcome(frame.standard, 'standard') !== outcome(frame.house, rule.id)
    expect(differs).toBe(index === frames.length - 1)
  }
})

it('keeps the attempted center move off the house board', () => {
  const split = findShortestReplay('no-center-first').at(-1)!
  expect(split.square).toBe(4)
  expect(split.standard[4]).toBe('X')
  expect(split.house[4]).toBeNull()
})
