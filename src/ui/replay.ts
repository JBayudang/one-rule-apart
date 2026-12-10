import { findShortestReplay } from '../game/findShortestReplay'
import { explainSplit, type ClauseEvidence } from '../game/explainSplit'
import { describeRule } from '../game/customRules'
import { choiceFromId, type RuleChoice } from '../game/houseRules'
import { squareNames } from '../game/ticTacToe'
import { describeBoard, renderBoard } from './board'

export function element<T extends HTMLElement = HTMLElement>(id: string): T {
  const node = document.getElementById(id)
  if (!node) throw new Error('Missing element ' + id)
  return node as T
}

function evidenceText(check: ClauseEvidence): string {
  if (check.move === 0) return check.result === 'draw' ? 'Alone, this rule gives a draw before move 1.' : 'Alone, this rule allows X to open.'
  switch (check.result) {
    case 'blocked': return 'Alone, this rule blocks move ' + check.move + '.'
    case 'playing': return 'Alone, this rule allows play to continue after move ' + check.move + '.'
    case 'draw': return 'Alone, this rule gives a draw on move ' + check.move + '.'
    default: return 'Alone, this rule gives ' + check.result + ' the win on move ' + check.move + '.'
  }
}

function renderEvidence(explanation: ReturnType<typeof explainSplit>) {
  const section = element('split-evidence')
  section.hidden = !explanation
  if (!explanation) return

  const titles = {
    first: 'Rule 1 explains this result',
    second: 'Rule 2 explains this result',
    either: 'Either rule alone produces this result',
    joint: 'Both rules are needed for this result',
  }
  element('cause-title').textContent = titles[explanation.cause]
  const checks = explanation.evidence.map(check => {
    const item = document.createElement('li')
    const finding = document.createElement('strong')
    finding.textContent = evidenceText(check)
    item.append(document.createTextNode(describeRule(check.rule)), finding)
    return item
  })
  element('clause-checks').replaceChildren(...checks)
}

export function createReplay() {
  const query = new URLSearchParams(location.search)
  let rule = choiceFromId(query.get('rule')) ?? choiceFromId('no-diagonals')!
  const joint = element<HTMLInputElement>('joint-search')
  joint.checked = query.get('mode') === 'joint'
  function search() {
    const paired = typeof rule.rules === 'object' && rule.rules.kind === 'pair'
    element('joint-option').hidden = !paired
    if (!paired) joint.checked = false
    return findShortestReplay(rule.rules, joint.checked ? 'joint' : 'any')
  }
  let frames = search()
  let end = Math.max(0, frames.length - 1)
  const requested = query.get('move')
  let move = requested && /^\d+$/.test(requested) ? Math.min(Number(requested), end) : end
  let timer: number | undefined
  const timeline = element<HTMLInputElement>('timeline')
  const manualLink = element<HTMLInputElement>('share-url')
  const play = element<HTMLButtonElement>('play')

  function stop() {
    window.clearInterval(timer)
    timer = undefined
  }

  function render() {
    const frame = frames[move]
    manualLink.hidden = true
    element('share-message').textContent = ''
    element('active-rule').hidden = typeof rule.rules !== 'object'
    element('active-rule').textContent = rule.meaning
    element('boards').hidden = element('transport').hidden = !frame
    if (!frame) {
      element('moment').textContent = 'No replay needs both rules'
      element('description').textContent = 'The search found no split that requires both rules together. Clear the checkbox to see the ordinary search result.'
      renderEvidence(undefined)
      return
    }
    const standardStatus = describeBoard(frame.standard, 'standard')
    const houseStatus = frame.blocked ? 'Move blocked' : describeBoard(frame.house, rule.rules)
    renderBoard(element('standard-board'), frame.standard, 'standard', frame.square, false)
    renderBoard(element('house-board'), frame.house, rule.rules, frame.square, frame.blocked)
    element('standard-status').textContent = standardStatus
    element('house-status').textContent = houseStatus
    timeline.max = String(end)
    timeline.value = String(move)
    timeline.setAttribute('aria-valuetext', 'Move ' + move + ' of ' + end)
    element('progress').textContent = move + ' / ' + end
    element<HTMLButtonElement>('prev').disabled = move === 0
    element<HTMLButtonElement>('next').disabled = move === end
    play.textContent = timer !== undefined ? 'Pause' : move === end ? 'Replay' : 'Play'
    timeline.disabled = play.disabled = end === 0
    const openingDraw = end === 0 && houseStatus === 'Draw'
    element('moment').textContent = openingDraw ? 'The split before move 1' : !end ? 'No reachable difference' : move === end ? 'The split at move ' + end : move ? 'Move ' + move : 'Opening position'
    let description = end ? 'Both boards start empty. X plays first.'
      : 'Every reachable position has the same legal moves and outcome under both rules.'
    if (openingDraw) description = 'X can open under standard rules. The combined rules leave X with no legal opening, so the house game is drawn.'
    if (frame.square !== null) {
      const action = frame.player + ' plays ' + squareNames[frame.square]
      if (frame.blocked) description = action + ' under standard rules. The house rule blocks that move.'
      else if (move === end) description = action + '. Standard rules: ' + standardStatus + '. House rules: ' + houseStatus + '.'
      else description = action + '. Both boards agree.'
    }
    element('description').textContent = description
    renderEvidence(move === end ? explainSplit(rule.rules, frames) : undefined)
  }

  function jump(value: number) {
    stop()
    move = value
    render()
  }

  function restart() {
    frames = search()
    end = Math.max(0, frames.length - 1)
    jump(end)
  }

  joint.onchange = restart
  timeline.addEventListener('input', () => jump(Number(timeline.value)))
  element('prev').onclick = () => jump(Math.max(0, move - 1))
  element('next').onclick = () => jump(Math.min(end, move + 1))
  play.onclick = () => {
    if (timer !== undefined) return jump(move)
    if (move === end) move = 0
    timer = window.setInterval(() => {
      move++
      if (move === end) stop()
      render()
    }, 850)
    render()
  }
  element('share').onclick = async () => {
    stop()
    render()
    const url = new URL(location.href)
    url.search = new URLSearchParams({ rule: rule.id, move: String(move) }).toString()
    if (joint.checked) url.searchParams.set('mode', 'joint')
    url.hash = ''
    try {
      await navigator.clipboard.writeText(url.href)
      element('share-message').textContent = 'Replay link copied.'
    } catch {
      manualLink.value = url.href
      manualLink.hidden = false
      manualLink.select()
      element('share-message').textContent = 'Copy this replay link.'
    }
  }
  render()
  return {
    initialRule: rule,
    select(selected: RuleChoice) {
      rule = selected
      restart()
    },
  }
}
