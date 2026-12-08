import { decodeRule, describeRule, ruleKey, type CustomRule } from './customRules'

export const houseRules = [
  {
    id: 'no-diagonals',
    title: 'No diagonals',
    example: "Diagonals don't count.",
    meaning: 'Only horizontal and vertical lines of three win.',
    phrases: ['no diagonal wins', 'diagonals do not count', 'no diagonal lines', 'ignore diagonals', 'only rows and columns count'],
  },
  {
    id: 'three-loses',
    title: 'Three loses',
    example: 'Whoever gets three in a row loses.',
    meaning: 'Completing any line of three gives the other player the win.',
    phrases: ['three in a row loses', 'three in a row loses the game', 'getting three in a row loses', 'misere', 'reverse tic tac toe'],
  },
  {
    id: 'no-center-first',
    title: 'No center opening',
    example: "You can't take the center on your first move.",
    meaning: 'Each player must use an edge or corner on their own first turn.',
    phrases: ['no center on the first move', 'no center first', 'no center on your first turn', 'no center on your first move'],
  },
] as const

export type HouseRule = (typeof houseRules)[number]
export type RuleId = HouseRule['id']
export const presetRules: Record<RuleId, CustomRule> = {
  'no-diagonals': { kind: 'line', length: 3, directions: 3, payoff: 'win' },
  'three-loses': { kind: 'line', length: 3, directions: 7, payoff: 'lose' },
  'no-center-first': { kind: 'placement', actor: 'both', turn: 1, mask: 16, mode: 'avoid' },
}

export type SingleRuleset = RuleId | CustomRule
export type Ruleset = 'standard' | SingleRuleset | {
  kind: 'pair'
  // Keep the confirmed clauses even when their effective line conditions merge.
  clauses: readonly [CustomRule, CustomRule]
  parts: readonly CustomRule[]
}
export interface RuleChoice {
  id: string
  meaning: string
  rules: Ruleset
}

export function customChoice(rule: CustomRule): RuleChoice {
  return { id: ruleKey(rule), meaning: describeRule(rule), rules: rule }
}

function singleFromId(key: string): RuleChoice | undefined {
  const preset = ruleFromId(key)
  if (preset) return { ...preset, rules: preset.id }
  const custom = decodeRule(key)
  if (custom) return customChoice(custom)
}

export function pairChoice(first: RuleChoice, second: RuleChoice): RuleChoice | undefined {
  const unpack = (choice: RuleChoice) => {
    if (choice.rules === 'standard') return
    if (typeof choice.rules === 'string') return presetRules[choice.rules]
    if (choice.rules.kind !== 'pair') return choice.rules
  }
  const a = unpack(first)
  const b = unpack(second)
  if (!a || !b) return
  let parts = [a, b]
  let meaning = first.meaning + '\n' + second.meaning
  if (a.kind === 'line' && b.kind === 'line') {
    if (a.length === b.length && a.directions === b.directions && a.payoff !== b.payoff) return
    // A direction-only change constrains the companion line condition.
    const filter = [a, b].find(line => line.length === 3 && line.directions !== 7 && line.payoff === 'win')
    if (filter) {
      const other = filter === a ? b : a
      const directions = filter.directions & other.directions
      if (!directions) return
      const merged = { ...other, directions }
      parts = [merged]
      meaning = 'Combined line rule: ' + describeRule(merged)
    }
  }
  if (a.kind === 'collect' && b.kind === 'collect' && a.mask === b.mask && a.actor === b.actor
      && (a.count === b.count || (a.mask & (a.mask - 1)) === 0) && a.payoff !== b.payoff) return
  if (parts.length === 2 && a.kind !== 'placement' && b.kind !== 'placement' && a.payoff !== b.payoff) {
    meaning += '\nIf the same move awards wins to opposing players, the game is drawn.'
  }
  return { id: ['v2', first.id, second.id].join('~'), meaning, rules: { kind: 'pair', clauses: [a, b], parts } }
}

export function choiceFromId(key: string | null): RuleChoice | undefined {
  if (!key || key.length > 160) return
  if (!key.startsWith('v2~')) return singleFromId(key)
  const fields = key.split('~')
  if (fields.length !== 3) return
  const first = singleFromId(fields[1]!)
  const second = singleFromId(fields[2]!)
  if (first && second) return pairChoice(first, second)
}

export function ruleFromId(id: string | null): HouseRule | undefined {
  return houseRules.find(rule => rule.id === id)
}
