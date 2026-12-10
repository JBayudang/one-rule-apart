# One Rule Apart

What’s the shortest tic-tac-toe game where a house rule changes what happens? Pick **No diagonals** and watch the same five moves on two boards. X completes a diagonal. One board declares a winner. The other hands the turn to O.

[Try the live demo](https://jbayudang.github.io/one-rule-apart/)

![A confirmed house rule and two boards at the first disagreement](docs/replay.png)

| House rule | First difference |
| --- | --- |
| Diagonals don’t count. | On move 5, X can complete a diagonal. Only the standard game ends. |
| Whoever gets three in a row loses. | On move 5, X can complete a line. Standard rules award X the win. The house rule awards O the win. |
| You can’t take the center on your first move. | On move 1, X can open in the center under standard rules. The house board stays empty. The restriction applies to each player’s own first turn. |

## Try a replay

Select a rule to jump to the first difference. Press **Replay** to watch from the beginning, or step through the moves using the arrows or slider. **Copy link** shares the rule and current move. Replay links work under the repository’s GitHub Pages path.

## Interpret a house rule with AI

Open **Interpret a house rule with AI** and type one rule or join two rules with “and.” Select **Interpret rule**, read the proposed meaning, and confirm it. For a pair, **Use both rules** searches the two rules together against standard play. Shared URLs store the confirmed rules and move number. Your original sentence stays in the browser.

| Try typing | Earliest difference |
| --- | --- |
| O must open in a corner. | Move 2. An edge is legal for O under standard rules. |
| O must open in a corner and two in a row wins. | Move 2. X takes the top-left corner and O tries the top-middle edge. The house game blocks O’s move. |
| X cannot use the center on their second turn. | Move 3. X can play center after both players have placed once. |
| Two in a row wins. | Move 3. A pair of adjacent X marks ends the house game. |
| Claim all four corners to win. | Move 7. X can own the corners while standard play continues. |
| Three in a row wins. | The search visits every reachable position and reports that the games agree. |

The interpreter recognizes square restrictions, collections of named squares, and runs of two or three marks in horizontal, vertical, or diagonal directions. A placement rule can apply to X, O, or both players on every turn or on a particular personal turn. A player with no legal move draws. Collection rules can award a win or a loss and take priority over completing a standard line on the same move.

A small supervised text classifier runs locally. It scores example phrases using TF-IDF and cosine similarity after extracting board squares, players, turn numbers, and scoring directions. The highest-scoring intent combines with those details to form a rule. The app asks for a rephrase when the wording is unfamiliar or the scores are too close. Keep each input to one or two rules on the standard 3×3 board. Mechanics such as extra turns, dice, and moving existing marks are outside the engine’s vocabulary.

Both placement restrictions apply to each attempted move. A direction restriction also applies to a companion line-scoring rule. Two scoring conditions can end the same game. If both trigger on one move and award victory to different players, the confirmation explains that this produces a draw. The interpreter asks for a rephrase when the same scoring condition explicitly requires opposite results.

At the first difference, the replay shows what each confirmed rule would do on its own. It tries the same moves from the opening and checks whether each rule produces the displayed result on the same move. For “O must open in a corner and two in a row wins,” only the opening rule blocks O’s edge move. If either rule can cause the result independently, or the result requires both, the replay shows both individual outcomes.

A pair can already differ on the empty board if X has no legal opening. The replay distinguishes that immediate draw from two rules that agree with standard play in every reachable position.

Select **Require both rules for the split** to find the shortest game where neither rule alone produces the pair’s result on the same move. For “Taking the center loses the game and two in a row wins,” ordinary search stops at move 1 because X can take the center and lose. The joint search reaches move 3, where taking the center also completes a pair. The solo rules award opposite winners, so together they produce a draw. [Try this search](https://jbayudang.github.io/one-rule-apart/?rule=v2~v1.collect.both.16.one.lose~v1.line.2.7.win&mode=joint)

## Run locally

Use Node.js 24 and npm.

```sh
npm ci
npm run dev
```

Open the local address printed by Vite. To test, type-check, build, and preview the production app, run the following commands.

```sh
npm test
npm run build
npm run preview
```

## How it finds the shortest game

The search starts with an empty board and tries every legal standard move, working through all one-move games before two-move games and so on. After every attempted move, it compares legality and outcomes under both rulesets. A blocked move, a different winner, or a game that ends on just one board completes the replay.

Before a disagreement, both boards contain the same marks. The joint search also tracks which solo games can still follow those moves. It can skip a repeated position when the board and those solo statuses match. Squares are tried from top left to bottom right to choose a repeatable example when several shortest games exist.

Game logic and the versioned share format live in `src/game/`, the interpreter and its labeled examples in `src/language/`, and replay controls in `src/ui/`. The tests cover shortest lengths, individual moves, rules with no reachable difference, language interpretation, and shared-rule validation.

## License

[MIT](LICENSE)
