![Siebdruck — Design with your coding agent. Export for print and screens. By nico.dev.](assets/repository-header@violet.jpg)

Siebdruck is a local studio for creating graphics with your coding agent. Edit React components, compare designs in the browser and export the version you choose. Requires Node 22.12+.

## Start a project

With npm:

```sh
npx siebdruck init my-poster
cd my-poster
npm run dev
```

With pnpm:

```sh
pnpm dlx siebdruck init my-poster
cd my-poster
pnpm dev
```

For an existing project, run `npx siebdruck init` or `pnpm dlx siebdruck init` in its root. This adds missing dependencies, a studio script, directories and project guides. An existing `dev` script is preserved; in that case run `npm run siebdruck` or `pnpm run siebdruck`. Use `--no-install` to skip installing dependencies. A starter appears only when there are no artboards.

Customize `AGENTS.md` with the project brief, workflow and checks. Put visual guidelines and references in `BRAND.md` and link it from `AGENTS.md`. Existing brand guides named `BRANDING.md` are also recognized.

Open the studio URL. In another terminal in the project, run `npx siebdruck render poster@square` or `pnpm exec siebdruck render poster@square` to save the starter variant to `out/`. For PDF, select PDF in the studio and choose Save as PDF in the print dialog.

See [the agent guide](docs/index.md) for artboard conventions, variants and export instructions.

Press **G** or use the grid button beside Fit to overlay an alignment grid on the artwork. The adjacent arrow opens grid settings. The grid only appears in the studio.

Press **?** for shortcuts. Use **I** to inspect an element and copy its details, **M** to measure, **C** to sample a color, and **V** to return to preview. **O** opens the artboard overview. **P** presents the artwork; use the arrow keys to switch boards. Take a snapshot before editing, then compare with a slider, side by side, or in difference mode.

See [Checking](docs/checking.md) for snapshot history, safe areas, export presets and headless CLI commands.

Group alternate titles, images or layouts in one [artboard with variants](docs/artboards.md#props-and-variants). Use **Shift + ← / →** to switch variants. **Compare** opens a live grid or a synchronized side-by-side view. Equal-size variants also support a draggable divider and pixel differences.

## Example: Siebdruck's own brand

[examples/siebdruck-brand](examples/siebdruck-brand/) is a private workspace project using the local core. See its [agent instructions](examples/siebdruck-brand/AGENTS.md) and [brand guide](examples/siebdruck-brand/BRAND.md). From a checkout:

```sh
pnpm install
pnpm example
```

`pnpm example` builds the core and starts the example studio. Project artwork updates live. The example stays out of the published package.

## Develop the core

Rebuild after core changes and restart the dev server after CLI or plugin changes. Run `pnpm test` in the core to rebuild and run tests.

For a local scaffold use `node dist/cli/index.js init ../my-poster`. A source checkout links the local core; the published CLI installs its npm version.
