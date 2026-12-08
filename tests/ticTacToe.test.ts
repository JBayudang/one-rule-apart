import { describe, expect, it } from 'vitest'
import { emptyBoard, outcome, place, type Board } from '../src/game/ticTacToe'

describe('placement and outcomes', () => {
  it('alternates marks without mutating previous boards and rejects occupied or invalid cells', () => {
    const start = emptyBoard()
    const one = place(start, 0, 'standard')!
    expect(start[0]).toBeNull()
    expect(one[0]).toBe('X')
    expect(place(one, 2, 'standard')![2]).toBe('O')
    for (const square of [-1, 0, 9, 0.5]) expect(place(one, square, 'standard')).toBeNull()
  })

  it('recognizes all eight standard lines and reverses the winner for three loses', () => {
    const lines = [[0,1,2],[3,4,5],[6,7,8],[0,3,6],[1,4,7],[2,5,8],[0,4,8],[2,4,6]]
    for (const [i, line] of lines.entries()) {
      const board: Board = emptyBoard().map((_, cell) => line.includes(cell) ? 'O' : null)
      expect(outcome(board, 'standard')).toBe('O')
      expect(outcome(board, 'three-loses')).toBe('X')
      expect(outcome(board, 'no-diagonals')).toBe(i < 6 ? 'O' : 'playing')
      expect(place(board, 1, 'standard')).toBeNull()
    }
  })

  it('blocks center for each player on their first turn and permits it later', () => {
    const one = place(emptyBoard(), 0, 'no-center-first')!
    expect(place(emptyBoard(), 4, 'no-center-first')).toBeNull()
    expect(place(one, 4, 'no-center-first')).toBeNull()
    const two = place(one, 1, 'no-center-first')!
    expect(place(two, 4, 'no-center-first')![4]).toBe('X')
    expect(place(place(two, 2, 'no-center-first')!, 4, 'no-center-first')![4]).toBe('O')
  })

  it('recognizes a full-board draw', () => {
    const board: Board = ['X','O','X','X','O','O','O','X','X']
    expect(outcome(board, 'standard')).toBe('draw')
    expect(outcome(board, 'three-loses')).toBe('draw')
  })
})
