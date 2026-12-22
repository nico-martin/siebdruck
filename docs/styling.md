# Styling

The root clips at its edges and establishes a size container. Use `cqw` and `cqh` (1% of board width or height), container queries, or physical CSS units. `vw`, `vh` and width media queries follow the browser window.

All boards share the page. Scope selectors under a unique class or use CSS Modules. Global selectors like `h1` affect other loaded boards. The studio controls have a separate shadow root. Inline styles, SVG and CSS-in-JS work too. Configure tooling such as Tailwind through `vite.plugins` in the project config.

Import local images from `assets/` or use `/assets/photo.jpg`. Declare local font files with `@font-face` and the correct weights. Remote assets can fail CORS checks during capture.
