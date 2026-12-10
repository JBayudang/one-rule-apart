# One Rule Apart

What’s the shortest tic-tac-toe game where a house rule changes what happens? Pick **No diagonals** and watch the same five moves on two boards. X completes a diagonal. One board declares a winner. The other hands the turn to O.

[Try the live demo](https://jbayudang.github.io/one-rule-apart/)

![A confirmed house rule and two boards at the first disagreement](docs/replay.png)

## Try a replay

Choose a preset to jump to the first difference. Press **Replay** to watch from the opening, pause, or step through the moves with the arrows or slider. **Copy link** saves the confirmed rules, search mode, and selected move in the URL. Earlier preset and single-rule links still work.

| Preset | First difference |
| --- | --- |
| No diagonals | On move 5, X can complete a diagonal. Only the standard game ends. |
| Three loses | On move 5, X can complete a line. Standard rules award X the win. The house rule awards O the win. |
| No center opening | On move 1, standard rules let X take the center. The house board stays empty. The restriction applies to each player’s own first turn. |

## Interpret a house rule with AI

Open **Interpret a house rule with AI**, type one rule or join two with “and,” and select **Interpret rule**. Read the proposed meaning before selecting **Use this rule** or **Use both rules**. Your wording stays in the browser. The interpreter runs locally without an account or API key.

| Try typing | Earliest difference |
| --- | --- |
| O must open in a corner and two in a row wins. | Move 2. X takes the top-left corner and O tries the top-middle edge. Only the opening rule blocks O’s move. |
| X cannot use the center on their second turn. | Move 3. X can take the center after both players have placed once. |
| Two in a row wins. | Move 3. A pair of adjacent X marks ends the house game. |
| Claim all four corners to win. | Move 7. X can own the corners while standard play continues. |
| Three in a row wins. | Every reachable game agrees with standard play. |

The interpreter supports square restrictions for X, O, or both players, on every turn or a particular personal turn. It also supports winning or losing by owning named squares, or by completing a horizontal, vertical, or diagonal run of two or three. A small supervised classifier uses TF-IDF and cosine similarity to recognize the intent behind a phrase. It asks for a rephrase when the wording is unfamiliar or ambiguous. Extra turns, dice, and moving existing marks fall outside the supported rules.

## Which rule caused the split?

With two rules, the replay tries the same moves under each rule alone. It shows whether the first rule explains the result, the second explains it, either rule would be enough, or both are needed. A solo game that ends earlier is shown at the move where it ended.

Both placement restrictions apply to each move. If X has no legal opening, the house game draws before move 1. A direction restriction also applies to its companion line rule. A collection can take priority over a standard line of three. When two confirmed scoring rules trigger on the same move and award opposite winners, the house game draws.

Select **Require both rules for the split** to search past earlier differences that one rule explains. Try “Taking the center loses the game and two in a row wins” in both modes.

| Search | Shortest replay |
| --- | --- |
| [Ordinary search](https://jbayudang.github.io/one-rule-apart/?rule=v2~v1.collect.both.16.one.lose~v1.line.2.7.win&move=1) | **Move 1.** X takes the center and loses. The center rule alone explains the result. |
| [Require both rules](https://jbayudang.github.io/one-rule-apart/?rule=v2~v1.collect.both.16.one.lose~v1.line.2.7.win&mode=joint&move=3) | **Move 3.** X takes the center while completing a pair. The center rule awards O the win, the line rule awards X the win, and together they produce a draw. |

**No reachable difference** means standard and house play agree throughout the search. **No replay needs both rules** means the joint search found no result that required both rules. Clearing the checkbox returns to ordinary search.

## How it finds the shortest game

The engine uses breadth-first search from the empty board. It checks every one-move game before any two-move game, and so on. A blocked move, a different winner, or a game ending on just one board can separate the two games. Squares are tried from top left to bottom right so ties between equally short replays resolve consistently.

The joint search also tracks which solo games can still follow each move sequence. Two paths can reach the same board even though one solo game has already ended. The search merges those paths only when their solo statuses also match.

## Project updates

| Version | What changed |
| --- | --- |
| 0.1.0 | Introduced the three presets, side-by-side boards, shortest-replay search, playback controls, and shareable links. |
| 0.2.0 | Added the browser-based AI interpreter, custom rule confirmation, and links that restore custom games. |
| 0.3.0 | Added paired rules, combined scoring and placement restrictions, shared two-rule replays, and detection of draws before the first move. |
| 0.4.0 | Added per-rule explanations at the split. Follow-up cleanup simplified the interpreter and replay types and removed redundant comments. |
| 0.5.0 | Added the search for replays that require both rules, including shared search mode and explicit results when no qualifying replay exists. |

## Run and test locally

Use Node.js 24 and npm.

```sh
npm ci
npm run dev
```

Open the local address printed by Vite. To run the tests, type-check, build, and preview the production app, use the following commands.

```sh
npm test
npm run build
npm run preview
```

The v0.5.0 suite has 89 tests covering game logic, interpretation, shared-rule validation, shortest replays, and attribution. Joint-search tests also enumerate move sequences independently to check that a shorter qualifying replay does not exist for the tested examples. The game engine lives in `src/game/`, the interpreter in `src/language/`, and replay controls in `src/ui/`.

## License

[MIT](LICENSE)
