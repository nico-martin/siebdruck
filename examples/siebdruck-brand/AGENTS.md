# Siebdruck brand project

Design the Siebdruck logo and graphics for the repository, releases and social posts here. This private example uses the local core. Keep design experiments in this directory. Changing the studio itself requires a separate request.

Read [BRAND.md](BRAND.md) and the [Siebdruck guide](../../docs/index.md) before editing artwork. Check the existing artboards for related formats.

For identity work, read [IDEATION.md](IDEATION.md) for the product brief and open questions. Keep it standalone and independent of specific design proposals.

- `artboards/` holds one TSX file per graphic. Keep IDs stable and use variants for alternatives that share a layout.
- `shared/Logo.tsx` exposes the same logo components used in the studio. Use the supplied paths and color roles. For an approved change to the shared identity, update [the studio source](../../src/studio/brand/) and verify both the studio and all affected artboards.
- `assets/` holds the official SVG and PNG files. Keep them in sync with the components. `archive/` holds earlier proposals for reference only.
- `out/` holds generated exports. Regenerate them from source.

From the repository root, run `pnpm install` and `pnpm example`. For checks, build the core with `pnpm build`, then run `pnpm check` and `pnpm exec siebdruck check` in this directory. Inspect the logo on both backgrounds, at small sizes and in the social preview. Render a requested file with `pnpm exec siebdruck render <id> --headless` and check the result.

Keep proposals as variants until a direction is chosen. Record approved design decisions in [BRAND.md](BRAND.md).
