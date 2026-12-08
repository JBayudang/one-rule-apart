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
export type Ruleset = 'standard' | RuleId | CustomRule
export interface RuleChoice {
  id: string
  meaning: string
  rules: Ruleset
}

export function customChoice(rule: CustomRule): RuleChoice {
  return { id: ruleKey(rule), meaning: describeRule(rule), rules: rule }
}

export function choiceFromId(key: string | null): RuleChoice | undefined {
  const preset = ruleFromId(key)
  if (preset) return { ...preset, rules: preset.id }
  const custom = key && decodeRule(key)
  if (custom) return customChoice(custom)
}

export function ruleFromId(id: string | null): HouseRule | undefined {
  return houseRules.find(rule => rule.id === id)
}
