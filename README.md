# One Rule Apart

What’s the shortest tic-tac-toe game where a house rule changes what happens? Pick **No diagonals** and watch the same five moves on two boards. X completes a diagonal. One board declares a winner. The other hands the turn to O.

![Side-by-side boards at the first disagreement under the no-diagonals rule](docs/replay.png)

| House rule | First difference |
| --- | --- |
| Diagonals don’t count. | On move 5, X can complete a diagonal. Only the standard game ends. |
| Whoever gets three in a row loses. | On move 5, X can complete a line. Standard rules award X the win. The house rule awards O the win. |
| You can’t take the center on your first move. | On move 1, X can open in the center under standard rules. The house board stays empty. The restriction applies to each player’s own first turn. |

## Try a replay

Select a rule to jump to the first difference. Press **Replay** to watch from the beginning, or step through the moves using the arrows or slider. **Copy link** shares the rule and current move. Replay links work under the repository’s GitHub Pages path.

Open **Type a house rule** to enter one of the phrases above or a preset name. The browser matches supported phrases locally and shows the interpretation for confirmation. No model, account, or API key is required.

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

Before a disagreement, both boards contain the same marks. Those marks determine whose turn it is and whether that player has moved before. The search can therefore skip positions it has already seen. Squares are tried from top left to bottom right to choose a repeatable example when several shortest games exist.

Game logic lives in `src/game/`, the phrase matcher in `src/language/`, and replay controls in `src/ui/`. The tests check the rules, the shortest lengths, the legality of each replayed move, and the phrases players can enter.

## Publish on GitHub Pages

1. Create an empty GitHub repository and push this project to its `main` branch, including the hidden `.github` directory.
2. In **Settings → Pages → Build and deployment**, set **Source** to **GitHub Actions**.
3. In **Actions → Deploy demo**, choose **Run workflow** on `main` if the initial push happened before Pages was enabled. Later pushes to `main` run it automatically.
4. Open the deployment URL shown in the workflow summary. You can add that address to the repository’s **About → Website** field.

Pull requests run the test suite and production build. Deployment runs both checks again before publishing the static files. [Vite’s GitHub Pages deployment guide](https://vite.dev/guide/static-deploy#github-pages)

## License

[MIT](LICENSE)
