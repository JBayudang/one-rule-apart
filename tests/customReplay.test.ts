import { it, expect } from 'vitest'
import { emptyBoard, place, outcome, type Board } from '../src/game/ticTacToe'
import { findShortestReplay } from '../src/game/findShortestReplay'
import type { CustomRule } from '../src/game/customRules'

const examples: [CustomRule, number][] = [
  [{kind:'placement',actor:'O',turn:1,mode:'require',mask:325}, 2],
  [{kind:'placement',actor:'X',turn:2,mode:'avoid',mask:16}, 3],
  [{kind:'line',length:2,directions:7,payoff:'win'}, 3],
  [{kind:'line',length:3,directions:4,payoff:'win'}, 5],
  [{kind:'collect',actor:'both',mask:325,count:'all',payoff:'win'}, 7],
  [{kind:'collect',actor:'both',mask:16,count:'one',payoff:'lose'}, 1],
  [{kind:'collect',actor:'O',mask:511,count:'all',payoff:'win'}, 0],
  [{kind:'line',length:3,directions:7,payoff:'win'}, 0],
]
it.each(examples)('finds the first difference for %j at ply %i', (rule, length) => {
  const frames = findShortestReplay(rule)
  expect(frames).toHaveLength(length + 1)
  let prior = emptyBoard()
  for (const [i, frame] of frames.slice(1).entries()) {
    const standard = place(prior, frame.square!, 'standard')!
    const house = place(prior, frame.square!, rule)
    expect(frame.standard).toEqual(standard)
    expect(frame.house).toEqual(house ?? prior)
    expect(!house || outcome(standard, 'standard') !== outcome(house, rule)).toBe(i === length - 1)
    prior = standard
  }
})

it('detects a forced draw when the next player has no permitted empty square', () => {
  const rule: CustomRule = {kind:'placement',actor:'O',turn:1,mode:'require',mask:16}
  const frames = findShortestReplay(rule)
  expect(frames).toHaveLength(2)
  expect(frames[1]!.square).toBe(4)
  expect(outcome(frames[1]!.house, rule)).toBe('draw')
})

it('gives an immediate loss priority over a simultaneously completed line of three', () => {
  const board: Board = ['X','X','X','O','O',null,null,null,null]
  expect(outcome(board, {kind:'collect',actor:'X',mask:4,count:'one',payoff:'lose'})).toBe('O')
  expect(outcome(board, {kind:'collect',actor:'O',mask:4,count:'one',payoff:'lose'})).toBe('X')
})
