# Knowledge base

The documentation site: protocol, commands, state and display, lists and menus, analysis and
streams, files and the card, operating the radio, hidden and debug modes, errata, sources, and
one page per model. Command pages under `commands/` are generated from `src/data` by
`scripts/gen-docs.mjs`; do not edit them by hand. The rest is Markdown with a source tag and a
confidence mark on every claim (see `sources.md`).

Built with VitePress. From the repository root:

```sh
npx vitepress dev docs     # local preview
npx vitepress build docs   # static site in docs/.vitepress/dist
```
