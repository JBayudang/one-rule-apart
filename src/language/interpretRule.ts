import { houseRules, type HouseRule } from '../game/houseRules'

function normalize(text: string): string {
  return text.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
    .replace(/[’']/g, '').replace(/\bdont\b/g, 'do not').replace(/\bcant\b/g, 'cannot')
    .replace(/\bcentre\b/g, 'center').replace(/\b3\b/g, 'three')
    .replace(/[^a-z0-9\s]/g, ' ').trim().replace(/\s+/g, ' ')
}

// Whole-phrase matching keeps unknown clauses from silently changing the meaning.
export function interpretRule(text: string): HouseRule | undefined {
  const input = normalize(text)
  return houseRules.find(rule =>
    [rule.title, rule.example, ...rule.phrases].some(phrase => normalize(phrase) === input),
  )
}
