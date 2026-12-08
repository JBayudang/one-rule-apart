// A supervised nearest-neighbor text classifier. Training phrases use slots so a
// learned intent can apply to a new player, target square, or turn number.
export type Intent = 'require' | 'avoid' | 'win' | 'lose'

const samples: Record<Intent, string[]> = {
  require: [
    'actor must play in target', 'actor may only use target', 'always play on target',
    'you have to start in target', 'actor must open with target', 'actor has to open in target',
    'only target may be played', 'start somewhere in target', 'begin with target',
    'force actor to choose target', 'target is mandatory', 'actor is restricted to target',
    'occupy target on ordinal turn', 'on ordinal move actor must choose target',
    'your opening move has to be in target', 'require target', 'actor can only take target',
  ],
  avoid: [
    'actor cannot use target', 'never play on target', 'actor must not choose target',
    'do not start on target', 'stay away from target', 'target is forbidden',
    'actor must avoid target', 'target is off limits', 'ban target', 'no target allowed',
    'opening in target is illegal', 'actor cannot open in target', 'actor may not occupy target',
    'on ordinal turn target is blocked', 'keep actor out of target', 'target is lava',
    'target is banned for actor', 'nobody can claim target', 'skip target',
    'actor is not allowed to play in target', 'actor is barred from target', 'no target for actor',
    'actor cannot play in target', 'actor may not pick target', 'target is out of bounds',
  ],
  win: [
    'actor wins by owning target', 'claim target to win', 'taking target wins the game',
    'occupy target for victory', 'win with target', 'target wins',
    'first to control target wins', 'get target and you win', 'target is a winning pattern',
    'actor wins if they capture target', 'holding target gives you the win',
    'only target counts', 'only target can win', 'make target to win',
    'complete target for a win', 'claim target for an instant victory',
    'whoever controls target wins', 'you win by occupying target', 'the first player to own target wins',
  ],
  lose: [
    'actor loses by owning target', 'claim target and lose', 'taking target loses the game',
    'occupy target for defeat', 'target loses', 'first to control target loses',
    'get target and you lose', 'target is a losing pattern', 'actor loses if they capture target',
    'holding target gives the opponent the win', 'target makes you lose',
    'complete target and your opponent wins', 'whoever makes target loses',
    'the player who places in target loses', 'actor loses when they occupy target',
  ],
}

function features(text: string): string[] {
  const words = text.split(/\s+/)
  return [...words, ...words.slice(1).map((word, i) => words[i] + '/' + word)]
}

const documents = Object.entries(samples).flatMap(([intent, phrases]) =>
  phrases.map(text => ({ intent: intent as Intent, terms: features(text) })))
const frequency = new Map<string, number>()
for (const { terms } of documents) {
  for (const term of new Set(terms)) frequency.set(term, (frequency.get(term) ?? 0) + 1)
}

function embedding(terms: string[]) {
  const vector = new Map<string, number>()
  for (const term of terms) {
    const weight = Math.log((documents.length + 1) / (1 + (frequency.get(term) ?? 0))) + 1
    vector.set(term, (vector.get(term) ?? 0) + weight)
  }
  const norm = Math.hypot(...vector.values())
  return new Map([...vector].map(([term, value]) => [term, value / norm]))
}

const model = documents.map(doc => ({ intent: doc.intent, weights: embedding(doc.terms) }))

export function inferIntent(text: string): Intent | undefined {
  const query = embedding(features(text))
  const scores: Record<Intent, number> = { require: 0, avoid: 0, win: 0, lose: 0 }
  for (const { intent, weights } of model) {
    let similarity = 0
    for (const [term, weight] of weights) similarity += weight * (query.get(term) ?? 0)
    scores[intent] = Math.max(scores[intent], similarity)
  }
  const [best, next] = (Object.keys(scores) as Intent[]).sort((a, b) => scores[b] - scores[a])
  if (best && next && scores[best] >= 0.20 && scores[best] - scores[next] >= 0.035) return best
}

export const knownWords = new Set(documents.flatMap(doc => doc.terms.filter(term => !term.includes('/'))))
