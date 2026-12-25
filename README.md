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

MathForge teaches first-year calculus through interactive graphs, short exercises and worked solutions. Its 30 lessons run from derivatives and complex numbers to differential equations, numerical methods and modelling, and 13 of them repeat the algebra, functions, trigonometry and integrals the rest builds on. The app and lessons are in **Danish**. Everything runs in your browser, with no account or backend.

## From a graph to a worked answer

<p align="center">
  <img src="docs/images/dashboard.png" width="32%" alt="The dashboard pairs the first lesson with a draggable tangent on the graph of x squared.">
  <img src="docs/images/calculator.png" width="32%" alt="The derivative calculator applies the product rule to x squared times sin(x).">
  <img src="docs/images/practice.png" width="32%" alt="Practice accepts the exact fraction 15/2 for a difference quotient.">
</p>

<p align="center">
  <img src="docs/images/exam.png" width="32%" alt="The result of a mock exam: 7 of 8 points, with the points for each topic.">
  <img src="docs/images/integral-calculator.png" width="32%" alt="The integral calculator finds an antiderivative of 3x² − 2/x and the exact integral from 1 to 2.">
  <img src="docs/images/unit-circle.png" width="32%" alt="The unit circle with a draggable point, and the sine and cosine curves it draws below.">
</p>

- **Lær · Learn** — Predict what happens as two points on a curve move closer together. Then try it on the graph and see the secant approach the tangent.
- **Formler · Formulas** — Search 109 formulas in 14 chapters or enter a function. One calculator differentiates it and explains each rule. Another integrates it, shows the steps and checks the result by differentiating.
- **Øv · Practice** — Choose from 44 kinds of exercise, including tangent equations, complex equations, Taylor polynomials, integrals and differential equations. Check intermediate steps, ask for a hint or share the URL to give someone the same problem.
- **Prøveeksamen · Mock exam** — Take a timed exam. Every set has a number, so you can repeat it or share it. Afterwards you see your answers, the solutions and the mistakes MathForge recognised.
- **Fremskridt · Progress** — See which skills are due for review. Your study history stays in this browser. You can export it as JSON and import it in another one.

## Figures you can move

<p align="center">
  <img src="docs/images/slope-field.png" width="32%" alt="A slope field for y′ = x − y with the solution curve through the point (0, 2).">
  <img src="docs/images/complex-roots.png" width="32%" alt="The four solutions of z⁴ = −4 form a square in the complex plane.">
  <img src="docs/images/oscillator.png" width="32%" alt="Two complex roots of a characteristic equation above the damped oscillation they describe.">
</p>

Drag the starting point through a slope field and the solution curve follows. Move *w* around the complex plane and watch the solutions of *zⁿ = w* turn with it. Add damping to an oscillator and see its two characteristic roots meet on the real axis just as the oscillation stops.

## How does MathForge check your work?

Suppose the expected derivative is `2(x + 1)` and you enter `2x + 2`. MathForge can prove the difference is zero. When it can only check sample points, it labels the result as numerical. To mark an expression wrong, it needs a point where the two answers disagree.

A differential equation can have many correct answers. MathForge therefore substitutes your function into the equation instead of comparing it with a model answer, so you can name the constants as you like.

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
| `pnpm worktree <path> -b <branch>` | Make a second checkout with packages and warm caches. |

For browser tests, run `pnpm exec playwright install chromium` once or set `PW_CHROMIUM_PATH` to an existing Chromium executable. Playwright reuses a running development server. Set `E2E_BASE_URL` if it uses a different address.

Deploy the contents of `dist/` to a static host. Relative assets and hash routing support subdirectories without server rewrites.

</details>

## Contributing

The [architecture guide](ARCHITECTURE.md) maps out the React app, TypeScript math engine and browser storage. The [authoring guide](docs/content-authoring.md) explains how to write lessons, formulas and exercise generators.

Read the [contributing guide](CONTRIBUTING.md) before opening a pull request. Write original explanations and exercises. Keep third-party course materials, slides, exam papers and PDFs out of the repository. Coding agents should also read [AGENTS.md](AGENTS.md).
