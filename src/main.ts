import './styles.css'
import { houseRules, type RuleChoice } from './game/houseRules'
import { interpretAiRule } from './language/aiRule'
import { createReplay, element } from './ui/replay'

const replay = createReplay()
const presets = element('presets')
const input = element<HTMLTextAreaElement>('rule-text')
const confirm = element<HTMLButtonElement>('confirm')
const meaning = element('meaning')
let pending: RuleChoice | undefined

function clearInterpretation() {
  pending = undefined
  confirm.hidden = true
  meaning.textContent = ''
}

function select(rule: RuleChoice) {
  replay.select(rule)
  for (const button of presets.querySelectorAll('button')) {
    button.setAttribute('aria-pressed', String(button.dataset.rule === rule.id))
  }
  clearInterpretation()
}

for (const rule of houseRules) {
  const button = document.createElement('button')
  button.className = 'preset'
  button.dataset.rule = rule.id
  button.setAttribute('aria-pressed', String(rule.id === replay.initialRule.id))
  const title = document.createElement('strong')
  title.textContent = rule.title
  const summary = document.createElement('span')
  summary.textContent = rule.meaning
  button.append(title, summary)
  button.onclick = () => select({ ...rule, rules: rule.id })
  presets.append(button)
}

input.oninput = clearInterpretation
element('rule-form').onsubmit = event => {
  event.preventDefault()
  pending = interpretAiRule(input.value)
  meaning.textContent = pending ? pending.meaning : 'Try one or two complete, compatible rules, such as “O must open in a corner and two in a row wins.”'
  confirm.textContent = pending && typeof pending.rules === 'object' && pending.rules.kind === 'pair' ? 'Use both rules' : 'Use this rule'
  confirm.hidden = !pending
}
confirm.onclick = () => {
  if (!pending) return
  const rule = pending
  select(rule)
  element('moment').focus()
}
