# Siebdruck

Edit React and CSS in the project. The studio previews and exports the files; it has no design state. Keep shared components outside `artboards/` and source assets in `assets/`. Never edit generated output or the installed package to change a design.

1. Read [Artboards](artboards.md) for file structure, units and resolution.
2. Read [Styling](styling.md) and [Design](design.md) before laying out a graphic.
3. Follow [Checking](checking.md) before delivery.

Use `variants` for alternate versions of the same layout. Preserve existing variant IDs, edit only the requested overrides, and check siblings when touching shared code. See [Props and variants](artboards.md#props-and-variants).

Run the project's `dev` script at the project root. Optional `siebdruck.config.ts` exports `defineConfig({ outDir: 'out', vite: {} })` from `siebdruck`. Restart after changing this file.
