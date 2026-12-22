# Checking a result

Run the studio script (`npm run dev` or `pnpm dev`) and use the printed URL. Open `/artboard/flyer` for `artboards/flyer.tsx` at 100% without controls. Check edges, wrapping, fonts and image loads after every change. Use Fit to see the whole layout and click the zoom percentage for 100%.

Press **G** or click the grid beside Fit to check alignment. Use the adjacent arrow to choose columns, rows and opacity. The grid follows the artwork at every zoom and stays out of exports and standalone previews.

Choose PNG for transparency or crisp type. JPG flattens onto white. WebP supports transparency and adjustable quality. Transparent export preserves uncovered areas; it cannot remove a background painted by the component.

Click Export. The browser downloads a copy and the server replaces `out/<id>.<ext>` (unless `outDir` changed). Inspect the actual file at full size and check dimensions. PNG and JPG include density. Browser capture can differ from the preview for advanced effects; simplify the effect in source and re-export if necessary.

## Preview and presets

```tsx
import { defineArtboard } from 'siebdruck'
import { youtubeCover } from 'siebdruck/presets'

export const config = defineArtboard({
  ...youtubeCover,
  exports: [{ name: 'Proof', format: 'jpg', quality: 85 }],
})
```

Other starting points: `linkedinHeader`, `xHeader`, `instagramStory`, `instagramPost`. For print use `safeAreas: [printMargin(size, 5)]` in the board's units. A custom area like `{ name: 'Title', size: [900, 300], position: [40, 20] }` starts at the given top-left offset. Omit `position` to center. Verify platform crops on target devices.

Variants inherit these settings and can replace them. The preview background and safe-area shading stay out of exports. Press **C** to sample a pixel, then click the color row to copy the HEX value.

## Snapshot history

For a quick screenshot, press **S** and drag a rectangle on the artboard. Release to copy the selection as a PNG at 1× output resolution. Press **Esc** during the drag to cancel. This excludes studio overlays and leaves snapshot history unchanged.

Click **Take snapshot** before editing. Each capture adds a dated thumbnail to that artboard's history, newest first. Select a thumbnail to compare it with the artwork as it looks when you open the comparison. Switch saved versions in the dropdown or delete individual snapshots with the trash icon.

Snapshots stay in this browser's IndexedDB for the project's studio address, including its port. Clearing site data removes them. They contain images only; use version control to restore source files.

## Export from a terminal

Leave the full studio open. From the project root run `npx siebdruck render flyer` or `pnpm exec siebdruck render invitation@story --format webp --scale 2 --quality 95 --transparent`. The command uses one connected studio tab, writes the file without downloading a second copy and prints the saved path. A standalone preview tab cannot handle requests.

Options: `--format png|jpg|webp` (default png), `--scale 1|2|3` (px only), `--quality 1` through `100` (default 90, JPG/WebP), `--transparent` (PNG/WebP).

Use `--preset Proof` instead of individual options. Each render writes one file.

## Headless checks

These commands launch an installed Chrome or Chromium (`CHROME_PATH` overrides discovery) without requiring an open studio. Add `--json` for machine-readable results. `render --json` also uses headless mode.

```sh
pnpm exec siebdruck list
pnpm exec siebdruck inspect flyer --json
pnpm exec siebdruck check
pnpm exec siebdruck check flyer
pnpm exec siebdruck render flyer --headless --preset Proof
```

Errors such as broken HTML images or unavailable primary fonts set a failing exit status. Review warnings about resolution, scrollbars, overflow and safe areas visually: SVG text bounds can include empty space above or below glyphs. Add `data-safe` to check additional elements, `data-bleed` on intentionally cropped decorations to skip boundary checks, or `data-siebdruck-ignore` to omit a subtree from element inspection.

## PDF

Select PDF and set bleed in millimetres per edge. Print boards default to 3 mm and pixel boards to zero. Click Print to PDF and use Save as PDF, 100% scale, zero margins, no headers or footers, and background graphics enabled. The browser chooses the save location. Check the saved page size; A5 plus 3 mm on each edge requests 154 × 216 mm. Browser rounding can vary slightly.
