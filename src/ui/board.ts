import type { Ruleset } from '../game/houseRules'
import { completedLine, nextPlayer, outcome, squareNames, type Board } from '../game/ticTacToe'

export function describeBoard(board: Board, rules: Ruleset): string {
  const result = outcome(board, rules)
  if (result === 'playing') return nextPlayer(board) + ' to move'
  return result === 'draw' ? 'Draw' : result + ' wins'
}

export function renderBoard(root: HTMLElement, board: Board, rules: Ruleset, last: number | null, blocked: boolean): void {
  const line = completedLine(board, rules) ?? []
  const labels: string[] = []
  const cells = board.map((player, square) => {
    const cell = document.createElement('span')
    cell.className = 'cell'
    if (line.includes(square)) cell.classList.add('line')
    if (square === last) cell.classList.add('last')
    if (blocked && square === last) {
      cell.classList.add('blocked')
      cell.textContent = '⊘'
      labels.push(squareNames[square] + ' blocked')
    } else if (player) {
      const mark = document.createElement('i')
      mark.className = 'mark ' + player.toLowerCase()
      cell.append(mark)
      labels.push(player + ' at ' + squareNames[square])
    }
    return cell
  })
  root.replaceChildren(...cells)
  root.setAttribute('aria-label', labels.join(', ') || 'Empty board')
}
