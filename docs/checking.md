# Checking a result

Run the studio script (`npm run dev` or `pnpm dev`) and use the printed URL. Open `/artboard/flyer` for `artboards/flyer.tsx` at 100% without controls. Check edges, wrapping, fonts and image loads after every change. Use Fit to see the whole layout and click the zoom percentage for 100%.

Choose PNG for transparency or crisp type. JPG flattens onto white. WebP supports transparency and adjustable quality. Transparent export preserves uncovered areas; it cannot remove a background painted by the component.

Click Export. The browser downloads a copy and the server replaces `out/<id>.<ext>` (unless `outDir` changed). Inspect the actual file at full size and check dimensions. PNG and JPG include density. Browser capture can differ from the preview for advanced effects; simplify the effect in source and re-export if necessary.

## Export from a terminal

Leave the full studio open. From the project root run `npx siebdruck render flyer` or `pnpm exec siebdruck render invitation@story --format webp --scale 2 --quality 95 --transparent`. The command uses one connected studio tab, writes the file without downloading a second copy and prints the saved path. A standalone preview tab cannot handle requests.

Options: `--format png|jpg|webp` (default png), `--scale 1|2|3` (px only), `--quality 1` through `100` (default 90, JPG/WebP), `--transparent` (PNG/WebP).

## PDF

Select PDF and set bleed in millimetres per edge. Print boards default to 3 mm and pixel boards to zero. Click Print to PDF and use Save as PDF, 100% scale, zero margins, no headers or footers, and background graphics enabled. The browser chooses the save location. Check the saved page size; A5 plus 3 mm on each edge requests 154 × 216 mm. Browser rounding can vary slightly.
