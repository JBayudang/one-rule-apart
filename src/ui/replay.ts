import { findShortestReplay } from '../game/findShortestReplay'
import { choiceFromId, type RuleChoice } from '../game/houseRules'
import { squareNames } from '../game/ticTacToe'
import { describeBoard, renderBoard } from './board'

export function element<T extends HTMLElement = HTMLElement>(id: string): T {
  const node = document.getElementById(id)
  if (!node) throw new Error('Missing element ' + id)
  return node as T
}

export function createReplay() {
  const query = new URLSearchParams(location.search)
  let rule = choiceFromId(query.get('rule')) ?? choiceFromId('no-diagonals')!
  let frames = findShortestReplay(rule.rules)
  let end = frames.length - 1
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
    const frame = frames[move]!
    const standardStatus = describeBoard(frame.standard, 'standard')
    const houseStatus = frame.blocked ? 'Move blocked' : describeBoard(frame.house, rule.rules)
    renderBoard(element('standard-board'), frame.standard, 'standard', frame.square, false)
    renderBoard(element('house-board'), frame.house, rule.rules, frame.square, frame.blocked)
    const custom = typeof rule.rules === 'object'
    element('active-rule').hidden = !custom
    element('active-rule').textContent = custom ? rule.meaning : ''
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
    manualLink.hidden = true
    element('share-message').textContent = ''
  }

  function jump(value: number) {
    stop()
    move = value
    render()
  }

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
      frames = findShortestReplay(rule.rules)
      end = frames.length - 1
      jump(end)
    },
  }
}
