# Siebdruck

Build graphics as React components and export them from a local preview studio. Requires Node 22.12+.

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

For an existing project, run `npx siebdruck init` or `pnpm dlx siebdruck init` in its root. This adds missing dependencies, a studio script, directories and an `AGENTS.md` pointer. An existing `dev` script is preserved; in that case run `npm run siebdruck` or `pnpm run siebdruck`. Use `--no-install` to skip installing dependencies. A starter appears only when there are no artboards.

Open the studio URL. In another terminal in the project, run `npx siebdruck render poster@square` or `pnpm exec siebdruck render poster@square` to save the starter variant to `out/`. For PDF, select PDF in the studio and choose Save as PDF in the print dialog.

See [the agent guide](docs/index.md) for artboard conventions, variants and export instructions.

Press **G** or use the grid button beside Fit to overlay an alignment grid on the artwork. The adjacent arrow opens grid settings. The grid only appears in the studio.

Press **?** for shortcuts. Use **I** to inspect an element and copy its details, **M** to measure, **C** to sample a color, and **V** to return to preview. **O** opens the artboard overview. **P** presents the artwork; use the arrow keys to switch boards. Take a snapshot before editing, then compare with a slider, side by side, or in difference mode.

See [Checking](docs/checking.md) for snapshot history, safe areas, export presets and headless CLI commands.

Group alternate titles, images or layouts in one [artboard with variants](docs/artboards.md#props-and-variants). Use **Shift + ← / →** to switch variants. **Compare** opens a live grid or a synchronized side-by-side view. Equal-size variants also support a draggable divider and pixel differences.

## Develop the core

```sh
pnpm install
pnpm build
cd ../siebdruck-sommerfest
pnpm install
pnpm dev
```

Build the core before installing the separate project so pnpm can link the compiled CLI. Rebuild after core changes and restart the dev server after CLI or plugin changes. Project artwork updates live. Run `pnpm test` in the core to rebuild and check sizing and file metadata.

For a local scaffold use `node dist/cli/index.js init ../my-poster`. A source checkout links the local core; the published CLI installs its npm version.
