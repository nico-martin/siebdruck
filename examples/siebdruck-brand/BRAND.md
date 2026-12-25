# Siebdruck

Siebdruck is a local studio for making graphics in code, on your own or with a coding agent. Write **Siebdruck** in prose and **`siebdruck`** in commands. The wordmark is always lowercase.

The identity shows two moments in screen printing: the screen and the print it leaves behind. The same lowercase **s** appears in both. A deliberate offset makes the two inks visible.

## Choose one mark

### The print

![Violet and yellow print mark](assets/print.svg)

Use `PrintMark` for the everyday identity: the application header, favicon, and alongside the name. Use `Logo` for the complete horizontal lockup. The [logo artboard](artboards/logo.tsx) includes light, dark and yellow versions.

### The screen

![Violet screen lifted above a yellow sheet](assets/screen.svg)

Use `ScreenMark` for app icons, avatars and large standalone graphics. It also represents the finished state of the loading sequence.

Use one logo per placement. The only reason to show the two marks together is to explain the printing process. Keep the same **s** path, rounded strokes, square proportions and offset of **3 units right and 3 down on a 24 × 24 grid**. Preserve the padding in the SVG viewBox.

## Artwork and backgrounds

| Background | Screen color | Ink | Wordmark | Transparent SVGs |
| --- | --- | --- | --- | --- |
| Light | Violet `#3B2A8C` | Yellow `#F5C842` | Violet | [Print](assets/print.svg) · [Screen](assets/screen.svg) |
| Dark | Bright violet `#6D5FDB` | Yellow `#F5C842` | White | [Print](assets/print-on-dark.svg) · [Screen](assets/screen-on-dark.svg) |
| Yellow | Violet `#3B2A8C` | White | Violet | [Print](assets/print-on-yellow.svg) · [Screen](assets/screen-on-yellow.svg) |

Use the [print](artboards/print.tsx) and [screen](artboards/screen.tsx) artboards to check each mark against its intended background. For application icons, use the [adaptive SVG favicon](assets/favicon.svg), [32 px fallback](assets/favicon-32.png), [Apple touch icon](assets/apple-touch-icon.png) and [512 px icon](assets/icon-512.png).

## Typography and layout

- **Wordmark:** JetBrains Mono 800, `-0.06em` tracking, line height 1. Use the shared `Logo` component. Its mark is 1.3 times the type size, with a gap of 0.4 times that size. The studio uses `<Logo size={20} />`.
- **Headings and primary actions:** Nunito 800. **Body and controls:** Nunito Sans. **Technical values:** JetBrains Mono for filenames, dimensions, zoom, version numbers and code.
- **Graphics:** give the mark a clear field. Use the [social preview](artboards/social-preview.tsx) to check the lockup at thumbnail size. Keep the name readable and supporting details outside the lockup.
- **Voice:** describe a concrete outcome. “Build graphics in React. Export for print and screens.” When describing agents, distinguish the agent editing the source from the studio previewing and exporting it.

## Repository header

The README uses the violet [repository header](artboards/repository-header.tsx) with a yellow wordmark and Screen mark. Its two lines introduce the coding agent workflow and the output formats. After editing, render `repository-header@violet` as a JPG and copy it from `out/` to [the README asset](../../assets/repository-header@violet.jpg).

## Studio

Use the shared [theme tokens](../../src/studio/brand/tokens.css) and set `data-theme="dark"` on the studio root for dark mode. Keep the workspace layout stable between themes. The artwork retains its own colors.

| Element | Light | Dark |
| --- | --- | --- |
| Panels / canvas | `#FFFFFF` / `#F6F6FD` | `#1B1A26` / `#13121B` |
| Canvas dots | `#C3C6EE` | `#3D3A66` |
| Selected artboard or tool | `#EEF0FF` with violet text | `#352B6E` with `#D0D3FF` text |
| Export | Violet with white text and yellow shadow | Yellow with near-black text and periwinkle `#7C82E8` shadow |
| Keyboard focus | Violet | Yellow |

Canvas dots are 2 px squares with a 0.5 px corner radius on a 16 px grid. The primary button casts a hard shadow 4 px right and down. Keep the project name beside the lockup, and the version, nico.dev credit and GitHub link in the footer.

## Motion

The [loader](../../src/studio/brand/loader.css) runs for 2.4 seconds per loop. The squeegee pulls the ink, then the screen lifts from the print. It rests on the Screen mark between 1.5 and 2 seconds.

- Show the animation only after 400 ms of work. Finish immediately when the task completes.
- When opening a project, place a 96 px `PrintLoader` above a short status line.
- During export, use a 20 px `PrintLoader` inside `sd-on-primary` with the format, for example “Exporting PNG”. On success briefly show `ScreenMark` and “Exported”.
- Keep the drawing decorative, announce the text with `role="status"` and use the static Screen mark when reduced motion is requested.

The studio and this example share [the React artwork](../../src/studio/brand/Logo.tsx) through [shared/Logo.tsx](shared/Logo.tsx). Earlier explorations are kept in `archive/`. Use the assets above for new work.
