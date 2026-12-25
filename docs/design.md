# Design checks

Start with the project's brand guide and its reference artwork. Use the approved assets and shared styles. Keep experiments separate from approved guidance until the project owner chooses a direction.

Start with the reading order: make the main message legible at thumbnail size, then establish a consistent alignment and spacing rhythm. Check long lines, diacritics and line breaks with the actual font. Review contrast at the intended viewing size.

For print, keep important content inside a safe margin and verify image resolution at the final physical size. Check the printer's trim and colour requirements. Output uses RGB; there is no CMYK conversion.

PDF printing preserves the trim layout and expands the paper around it. Extend backgrounds or images into the bleed area yourself. For example, on an absolutely positioned background inside a positioned full-size component, use `inset: calc(-1 * var(--siebdruck-bleed, 0px))`. Avoid clipping the background on intermediate elements. The root allows overflow on the print page. Confirm that there are no white edges. The browser does not set professional TrimBox or BleedBox metadata.
