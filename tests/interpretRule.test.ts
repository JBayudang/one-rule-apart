import { expect, it } from 'vitest'
import { houseRules } from '../src/game/houseRules'
import { interpretRule } from '../src/language/interpretRule'

it.each(houseRules)('recognizes the examples and title for $id', rule => {
  for (const text of [rule.title, rule.example, ...rule.phrases]) {
    expect(interpretRule(text)?.id).toBe(rule.id)
  }
})

it.each([
  [' Diagonals DON’T count! ', 'no-diagonals'],
  ['Whoever gets 3 in a row loses.', 'three-loses'],
  ['You can’t take the centre on your first move.', 'no-center-first'],
])('normalizes %s', (text, rule) => expect(interpretRule(text)?.id).toBe(rule))

it.each(['', 'diagonals count', 'no diagonals and three loses', 'center is always blocked'])(
  'leaves unsupported wording unconfirmed (%s)', text => expect(interpretRule(text)).toBeUndefined(),
)
