![MathForge — Interactive calculus in Danish](docs/images/mathforge.svg)

<p align="center">
  <a href="#run-locally">Run locally</a> ·
  <a href="docs/curriculum.md">Curriculum</a> ·
  <a href="docs/mathematics-engine.md">Math engine</a> ·
  <a href="ROADMAP.md">Roadmap</a> ·
  <a href="CONTRIBUTING.md">Contribute</a>
</p>

**Where does the tangent go flat?** Open **Udforsk** and drag the mint point along the sine wave. Watch the amber dot on the derivative curve. Each time the tangent levels out, the dot crosses the x-axis.

![MathForge’s function lab in dark mode. A mint tangent touches the sine curve at x = 1, and an amber dot marks its slope on the dashed derivative curve.](docs/images/function-lab.png)

MathForge teaches differential calculus through interactive graphs, short exercises and worked solutions. The app and lessons are in **Danish**. Everything runs in your browser, with no account or backend.

## From a graph to a worked answer

<p align="center">
  <img src="docs/images/dashboard.png" width="32%" alt="The dashboard pairs the first lesson with a draggable tangent on the graph of x squared.">
  <img src="docs/images/calculator.png" width="32%" alt="The derivative calculator applies the product rule to x squared times sin(x).">
  <img src="docs/images/practice.png" width="32%" alt="Practice accepts the exact fraction 15/2 for a difference quotient.">
</p>

- **Lær · Learn** — Predict what happens as two points on a curve move closer together. Then try it on the graph and see the secant approach the tangent.
- **Formler · Formulas** — Search 14 formulas or enter a function. The calculator explains each differentiation rule and links to exercises that use it.
- **Øv · Practice** — Find derivatives, evaluate them at a point, write tangent equations and calculate difference quotients. Check intermediate steps, ask for a hint or share the URL to give someone the same problem.
- **Fremskridt · Progress** — See which skills are due for review. Your study history stays in this browser and you can export it as JSON.

### How does MathForge check your work?

Suppose the expected derivative is `2(x + 1)` and you enter `2x + 2`. MathForge can prove the difference is zero. When it can only check sample points, it labels the result as numerical. To mark an expression wrong, it needs a point where the two answers disagree.

[Read how the checker works and where it has limits →](docs/mathematics-engine.md)

## Run locally

Use Node.js 24.12 or newer and pnpm.

```sh
git clone https://github.com/LalleSX/mathforge.git
cd mathforge
corepack enable pnpm
pnpm install
pnpm dev
```

Open [localhost:5173](http://localhost:5173/) and choose **Udforsk** to try the graph above. Press <kbd>?</kbd> for keyboard shortcuts.

<details>
<summary><strong>Development, testing and deployment</strong></summary>

| Command | Purpose |
| --- | --- |
| `pnpm typecheck` | Check TypeScript without writing build files. |
| `pnpm lint` | Run ESLint with zero warnings allowed. |
| `pnpm test src/engine/validation/answer.test.ts` | Run the answer checker tests. |
| `pnpm test` | Run the unit tests with up to two workers. |
| `pnpm test:e2e` | Run browser tests with one worker. |
| `pnpm build` | Typecheck and build the static site in `dist/`. |
| `pnpm preview` | Serve the production build locally. |

For browser tests, run `pnpm exec playwright install chromium` once or set `PW_CHROMIUM_PATH` to an existing Chromium executable. Playwright reuses a running development server. Set `E2E_BASE_URL` if it uses a different address.

Deploy the contents of `dist/` to a static host. Relative assets and hash routing support subdirectories without server rewrites.

</details>

## Contributing

The [architecture guide](ARCHITECTURE.md) maps out the React app, TypeScript math engine and browser storage. The [authoring guide](docs/content-authoring.md) explains how to write lessons, formulas and exercise generators.

Read the [contributing guide](CONTRIBUTING.md) before opening a pull request. Write original explanations and exercises. Keep third-party course materials, slides, exam papers and PDFs out of the repository. Coding agents should also read [AGENTS.md](AGENTS.md).
