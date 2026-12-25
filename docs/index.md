# Siebdruck

## Project guidance

Keep two guides in the project root. Read both before creating or changing an artboard.

- **`AGENTS.md`** describes the project's purpose, file layout, constraints, commands and delivery checks. Link to the brand guide and to this file (`node_modules/siebdruck/docs/index.md`).
- **`BRAND.md`** describes the audience, voice, logo usage, typography, color roles and layout. Link to approved assets, shared styles and example artboards. Keep exact values in one place. If the project already uses `BRANDING.md`, follow that guide.

`siebdruck init` creates missing guides. Replace the starter prompts with project decisions. See [Siebdruck's own example](https://github.com/nico-martin/siebdruck/tree/main/examples/siebdruck-brand).

## Working on artwork

Edit React and CSS in the project. The studio previews and exports the files; it has no design state. Keep shared components outside `artboards/` and source assets in `assets/`. Never edit generated output or the installed package to change a design.

1. Read [Artboards](artboards.md) for file structure, units and resolution.
2. Read [Styling](styling.md) and [Design](design.md) before laying out a graphic.
3. Follow [Checking](checking.md) before delivery.

Use `variants` for alternate versions of the same layout. Preserve existing variant IDs, edit only the requested overrides, and check siblings when touching shared code. See [Props and variants](artboards.md#props-and-variants).

Run the project's `dev` script at the project root. Optional `siebdruck.config.ts` exports `defineConfig({ outDir: 'out', vite: {} })` from `siebdruck`. Restart after changing this file.
