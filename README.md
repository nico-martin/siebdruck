# Siebdruck

Build graphics as React components and export them from a local preview studio. Requires Node 22.12+.

## Start a project

```sh
npx siebdruck init my-poster
cd my-poster
npm run dev
```

For an existing project, run `npx siebdruck init` in its root. This adds missing dependencies, a studio script, directories and an `AGENTS.md` pointer. An existing `dev` script is preserved; in that case run `npm run siebdruck`. Use `--no-install` to skip installing dependencies. A starter appears only when there are no artboards.

Open the studio URL. In another terminal in the project, run `npx siebdruck render poster@square` to save the starter variant to `out/`. For PDF, select PDF in the studio and choose Save as PDF in the print dialog.

See [the agent guide](docs/index.md) for artboard conventions, variants and export instructions.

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

## Release from a source checkout

Use `npm run release -- --dry-run` to test, bump the patch version, pack the public files, simulate publication and restore the original version. With npm authentication and publish access, `npm run release` publishes that tarball to the public npm registry. The new version remains in `package.json` on success. The script creates no Git commit or tag.
