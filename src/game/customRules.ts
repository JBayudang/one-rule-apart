export const squareNames = [
  'top left', 'top middle', 'top right', 'middle left', 'center',
  'middle right', 'bottom left', 'bottom middle', 'bottom right',
] as const

export type Actor = 'X' | 'O' | 'both'
export type Payoff = 'win' | 'lose'
export type CustomRule =
  | { kind: 'placement'; actor: Actor; turn: number; mask: number; mode: 'avoid' | 'require' }
  | { kind: 'collect'; actor: Actor; mask: number; count: 'one' | 'all'; payoff: Payoff }
  | { kind: 'line'; length: 2 | 3; directions: number; payoff: Payoff }

export function positions(mask: number): number[] {
  return squareNames.flatMap((_, square) => mask & (1 << square) ? [square] : [])
}

export function ruleKey(rule: CustomRule): string {
  switch (rule.kind) {
    case 'placement': return ['v1', rule.kind, rule.actor, rule.turn, rule.mask, rule.mode].join('.')
    case 'collect': return ['v1', rule.kind, rule.actor, rule.mask, rule.count, rule.payoff].join('.')
    case 'line': return ['v1', rule.kind, rule.length, rule.directions, rule.payoff].join('.')
  }
}

export function decodeRule(key: string): CustomRule | undefined {
  const [version, kind, a, b, c, d] = key.split('.')
  if (version !== 'v1') return
  const actor = a === 'X' || a === 'O' || a === 'both' ? a : undefined
  const mask = Number(kind === 'placement' ? c : b)
  const validMask = Number.isInteger(mask) && mask >= 1 && mask <= 511
  let rule: CustomRule | undefined
  if (kind === 'placement' && actor && validMask && /^[0-5]$/.test(b ?? '') && (d === 'avoid' || d === 'require')) {
    if (mask === 511 && d === 'avoid') return
    rule = { kind, actor, mask, turn: Number(b), mode: d }
  }
  if (kind === 'collect' && actor && validMask && (c === 'all' || c === 'one') && (d === 'win' || d === 'lose')) {
    rule = { kind, actor, mask, count: c, payoff: d }
  }
  if (kind === 'line' && (a === '2' || a === '3') && /^[1-7]$/.test(b ?? '') && (c === 'win' || c === 'lose')) {
    rule = { kind, length: Number(a) as 2 | 3, directions: Number(b), payoff: c }
  }
  return rule && ruleKey(rule) === key ? rule : undefined
}

const groups: Record<number, string> = {
  325: 'the corners', 170: 'the four edge middles', 7: 'the top row',
  56: 'the middle row', 448: 'the bottom row', 73: 'the left column',
  146: 'the middle column', 292: 'the right column', 511: 'all nine squares',
}

export function describeRule(rule: CustomRule): string {
  if (rule.kind === 'line') {
    const directions = ['horizontal', 'vertical', 'diagonal'].filter((_, i) => rule.directions & (1 << i))
    return 'A run of ' + rule.length + ' adjacent marks in these directions ends the game: ' + directions.join(', ') + '. The player who completes it ' + (rule.payoff === 'win' ? 'wins.' : 'loses.')
  }
  const squares = groups[rule.mask] ?? positions(rule.mask).map(i => squareNames[i]).join(', ')
  const actor = rule.actor === 'both' ? 'Each player' : rule.actor
  if (rule.kind === 'placement') {
    const turn = ['on every turn', 'on their first turn', 'on their second turn', 'on their third turn', 'on their fourth turn', 'on their fifth turn'][rule.turn]
    return actor + (rule.mode === 'avoid' ? ' must avoid ' : ' must play within ') + squares + ' ' + turn + '.'
  }
  const quantity = positions(rule.mask).length === 1 ? '' : rule.count === 'one' ? 'any one of ' : 'all of '
  return actor + (rule.payoff === 'win' ? ' wins' : ' loses') + ' immediately by owning ' + quantity + squares + '. This takes priority over a normal line of three.'
}
