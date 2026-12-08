import './styles.css'
import { houseRules, type HouseRule } from './game/houseRules'
import { interpretRule } from './language/interpretRule'
import { createReplay, element } from './ui/replay'

const replay = createReplay()
const presets = element('presets')
const input = element<HTMLTextAreaElement>('rule-text')
const confirm = element<HTMLButtonElement>('confirm')
const meaning = element('meaning')
let pending: HouseRule | undefined

function clearInterpretation() {
  pending = undefined
  confirm.hidden = true
  meaning.textContent = ''
}

function select(rule: HouseRule) {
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
  button.onclick = () => select(rule)
  presets.append(button)
}

input.oninput = clearInterpretation
element('rule-form').onsubmit = event => {
  event.preventDefault()
  pending = interpretRule(input.value)
  meaning.textContent = pending ? pending.meaning : 'Try a preset name or a phrase such as “Three in a row loses.”'
  confirm.hidden = !pending
}
confirm.onclick = () => {
  if (!pending) return
  const rule = pending
  select(rule)
  presets.querySelector<HTMLButtonElement>('[data-rule="' + rule.id + '"]')?.focus()
}
