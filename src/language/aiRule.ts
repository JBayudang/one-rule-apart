import { customChoice, pairChoice, type RuleChoice } from '../game/houseRules'
import { squareNames, type Actor, type CustomRule } from '../game/customRules'
import { interpretRule } from './interpretRule'
import { inferIntent, knownWords } from './intentModel'

const targets: [RegExp, number][] = [
  [/\btop row\b/g, 7], [/\bmiddle row\b/g, 56], [/\bbottom row\b/g, 448],
  [/\bleft column\b/g, 73], [/\bmiddle column\b/g, 146], [/\bright column\b/g, 292],
  ...squareNames.map((name, i): [RegExp, number] => [new RegExp('\\b' + name + '\\b', 'g'), 1 << i]),
  [/\bmiddle\b/g, 16], [/\bcorners?\b/g, 325], [/\bedges?\b/g, 170],
  [/\b(?:any|every|all nine) squares?\b/g, 511],
]
const ordinals = ['first', 'second', 'third', 'fourth', 'fifth']
const filler = new Set(('a an the that each either both every player players square squares cell cells any all four one of in at as their its my his her your own ' +
  'who whoevers whoever anyone someone everybody everyone instantly immediately on gets get takes marks mark and or with when opening starts first').split(' '))

function normalize(text: string) {
  return text.toLowerCase().replace(/[’']/g, '').replace(/\b(?:cant|cannot)\b/g, 'cannot')
    .replace(/\bdont\b/g, 'do not').replace(/\bcentre\b/g, 'center')
    .replace(/\bupper\b/g, 'top').replace(/\blower\b/g, 'bottom')
    .replace(/\b(?:middle|center) square\b/g, 'center').replace(/\bedge middles?\b/g, 'edges')
    .replace(/\btop center\b/g, 'top middle').replace(/\bbottom center\b/g, 'bottom middle')
    .replace(/\b(top|bottom) (left|right) corner\b/g, '$1 $2')
    .replace(/\bcount\b/g, 'counts').replace(/\b4 corners\b/g, 'four corners')
    .replace(/\b(two|three|2|3) adjacent marks\b/g, '$1 in a row')
    .replace(/\b(crosses|noughts|circles)\b/g, mark => mark === 'crosses' ? 'x' : 'o')
    .replace(/\b1st\b/g, 'first').replace(/\b2nd\b/g, 'second').replace(/\b3rd\b/g, 'third')
    .replace(/\b4th\b/g, 'fourth').replace(/\b5th\b/g, 'fifth')
    .replace(/[-,.!?]/g, ' ').replace(/\s+/g, ' ').trim()
}

function simpleSentence(text: string): boolean {
  return text.split(' ').every(word => knownWords.has(word) || filler.has(word))
}

// Entities are parsed separately from intent. Unsupported conditions and low-margin
// interpretations abstain. Confirmation always displays the engine's own description.
function interpretSingle(input: string): RuleChoice | undefined {
  if (!input.trim() || input.length > 200) return
  const preset = interpretRule(input)
  if (preset) return { ...preset, rules: preset.id }
  let text = normalize(input)
  if (/\b(unless|except|instead|before|after|then|twice|sometimes|random|exactly)\b|[;:+/]/.test(text)) return
  const players = [...text.matchAll(/\b[ox]\b/g)].map(match => match[0])
  if (players.length > 1 || /\b(?:if|when)\b/.test(text) && !/\b(?:wins?|loses?) (?:if|when) (?:they )?(?:own|capture|claim|occupy|control)\b/.test(text)) return
  let actor = (players[0]?.toUpperCase() ?? 'both') as Actor
  text = text.replace(/\b[ox]\b/g, 'actor')
  // "Only X may use the center" restricts O, while "X may only use the
  // center" restricts X. Normalize the former before classifying its intent.
  if (/^only actor (?:may|can) (?:use|play|take|occupy|choose)\b/.test(text)) {
    actor = actor === 'X' ? 'O' : 'X'
    text = text.replace(/^only actor (?:may|can)/, 'actor cannot')
  }
  if (/\b(?:may|can)\b/.test(text) && !/\b(?:only|not|no|nobody)\b/.test(text)) return
  const negated = /\b(no|never|cannot|not|nobody)\b/.test(text)
  const winning = /\b(wins?|winning|victory)\b/.test(text)
  const losing = /\b(loses?|losing|defeat)\b/.test(text)
  if ((winning || losing) && (negated || (winning && losing))) return

  // A line of two or three uses adjacent cells. Named board rows and columns
  // are square sets, while plural directions describe scoring geometry.
  let directions = 0
  let length: 2 | 3 = 3
  let isLine = false
  text = text.replace(/\b(two|2|three|3) (?:marks? )?in a row\b/g, (_, size: string) => {
    isLine = true
    length = size === 'two' || size === '2' ? 2 : 3
    return 'target'
  })
  text = text.replace(/\b(horizontal(?:ly|s)?|vertical(?:ly|s)?|diagonals?|diagonally|rows|columns)\b/g, word => {
    isLine = true
    directions |= /^(?:horizontal|rows)/.test(word) ? 1 : /^(?:vertical|columns)/.test(word) ? 2 : 4
    return 'target'
  })
  let mask = 0
  for (const [pattern, bits] of targets) {
    text = text.replace(pattern, () => { mask |= bits; return 'target' })
  }
  if ((!isLine && !mask) || (isLine && mask)) return
  const ordinalWords = text.match(/\b(first|second|third|fourth|fifth)\b/g) ?? []
  const racing = /\bfirst to\b/.test(text)
  if (ordinalWords.length > 1 || (racing && !winning && !losing)) return
  const opening = /\b(start|begin|open|opening|starts)\b/.test(text)
  if (opening && ordinalWords.some(word => word !== 'first')) return
  const personalTurn = ordinals.indexOf(ordinalWords[0] ?? '') + 1
  const turn = racing ? 0 : personalTurn || Number(opening)
  if (turn && (winning || losing || isLine)) return
  const count = /\b(all|four)\b|target and (?:the )?target/.test(text) ? 'all' : 'one'
  if (/\band\b/.test(text.replace(/target and (?:the )?target/g, 'target').replace(/and (?:you |your opponent )?(?:wins?|loses?)\b/g, ''))) return
  if (/\b(?:cannot|never|not)\b.*\b(?:only|mandatory)\b/.test(text)) return
  const template = text.replace(/\b(?:all four|any one of|any of|all of|all|any|four) (?:the )?target\b/g, 'target')
    .replace(/\btarget(?: (?:and|or) target)+\b/g, 'target')
    .replace(/\b(first|second|third|fourth|fifth)\b(?! to)/g, 'ordinal')
  if (!simpleSentence(template)) return
  const intentText = template.replace(/\bon (?:their |your |the |my )?(?:own )?ordinal (?:turn|move)\b/g, '').trim()
  const intent = inferIntent(intentText)
  if (!intent) return
  let rule: CustomRule
  if (intent === 'avoid' || intent === 'require') {
    if (!mask || winning || losing || (negated && intent !== 'avoid') || (mask === 511 && intent === 'avoid')) return
    rule = { kind: 'placement', mode: intent, actor, turn, mask }
  } else {
    if (turn || negated) return
    // Require an outcome cue, and reject mismatches such as "loses" read as "wins".
    const opponentWins = /opponent (?:the )?win/.test(template)
    const expected = losing || opponentWins ? 'lose' : winning || /\bcounts?\b/.test(template) ? 'win' : undefined
    if (intent !== expected) return
    if (isLine) {
      if (actor !== 'both') return
      rule = { kind: 'line', length, directions: directions || 7, payoff: intent }
    } else {
      if (/\bonly\b/.test(template)) return
      rule = { kind: 'collect', actor, mask, count, payoff: intent }
    }
  }
  return customChoice(rule)
}

export function interpretAiRule(input: string): RuleChoice | undefined {
  if (input.length > 410) return
  const sentence = input.trim()
  // Interpret each complete clause. An "and" inside a target such as
  // "top left and bottom right" is a separator only if both sides are rules.
  let pair: RuleChoice | undefined
  for (const separator of sentence.matchAll(/\b(?:and|plus)\b|;|\n+/gi)) {
    const left = sentence.slice(0, separator.index).trim().replace(/,$/, '')
    let right = sentence.slice(separator.index! + separator[0].length).trim()
    if (!left || !right) return
    const first = interpretSingle(left)
    if (!first) continue
    if (/^(?:must|cannot|may|can['’]t)\b/i.test(right)) {
      const subject = /^([xo])\s/i.exec(left)?.[1]
      if (!subject) continue
      right = subject + ' ' + right
    }
    const second = interpretSingle(right)
    if (!second) continue
    const candidate = pairChoice(first, second)
    if (!candidate || (pair && pair.id !== candidate.id)) return
    pair = candidate
  }
  return pair ?? interpretSingle(sentence)
}
