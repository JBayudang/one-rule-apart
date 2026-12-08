import { it, expect } from 'vitest'
import { interpretAiRule } from '../src/language/aiRule'
import { choiceFromId } from '../src/game/houseRules'
import { decodeRule, type CustomRule } from '../src/game/customRules'

const cases: [string, CustomRule][] = [
  ['O must open in a corner', { kind:'placement', mode:'require', actor:'O', turn:1, mask:325 }],
  ['X cannot use the center on their second turn', { kind:'placement', mode:'avoid', actor:'X', turn:2, mask:16 }],
  ['Stay away from the upper left corner!', { kind:'placement', mode:'avoid', actor:'both', turn:0, mask:1 }],
  ['The centre is lava', { kind:'placement', mode:'avoid', actor:'both', turn:0, mask:16 }],
  ['Only diagonals count', { kind:'line', length:3, directions:4, payoff:'win' }],
  ['Only X can play in the middle', { kind:'placement', mode:'avoid', actor:'O', turn:0, mask:16 }],
  ['O is not allowed to play in the bottom row', { kind:'placement', mode:'avoid', actor:'O', turn:0, mask:448 }],
  ['Claim all 4 corners to win', { kind:'collect', actor:'both', mask:325, count:'all', payoff:'win' }],
  ['Two adjacent marks win', { kind:'line', length:2, directions:7, payoff:'win' }],
  ['Two in a row wins', { kind:'line', length:2, directions:7, payoff:'win' }],
  ['Two in a row loses', { kind:'line', length:2, directions:7, payoff:'lose' }],
  ['Three in a row wins', { kind:'line', length:3, directions:7, payoff:'win' }],
  ['Claim all four corners to win', { kind:'collect', actor:'both', mask:325, count:'all', payoff:'win' }],
  ['Claim top left and bottom right to win', { kind:'collect', actor:'both', mask:257, count:'all', payoff:'win' }],
  ['Taking the center loses the game', { kind:'collect', actor:'both', mask:16, count:'one', payoff:'lose' }],
]
it.each(cases)('interprets and shares %s', (input, spec) => {
  const choice = interpretAiRule(input)
  expect(choice?.rules).toEqual(spec)
  expect(choiceFromId(choice!.id)).toEqual(choice)
})

it.each(['Roll a die to swap squares', 'X can jump over O', 'Ban corners unless the center is full',
  'X cannot take the center and must start in a corner', 'Four in a row wins', 'Nobody can win',
  'Do not win by taking the center', 'Only blue cells count', 'Play two times per turn',
  'X can play the center',
])('asks for a rephrase for %s', input => expect(interpretAiRule(input)).toBeUndefined())

it.each(['v2.line.2.7.win', 'v1.line.2.8.win', 'v1.collect.both.512.all.win',
  'v1.placement.X.9.16.avoid', 'v1.line.2.7.win.extra', 'v1.placement.both.0.511.avoid',
  'v1.placement.both.00.16.avoid', 'v1.collect.nope.16.one.win',
])('rejects an invalid shared rule %s', key => expect(decodeRule(key)).toBeUndefined())
