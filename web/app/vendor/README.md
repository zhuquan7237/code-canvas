# Pinned local preview dependencies

These files are required only for the PDF and Mermaid preview adapters. Neither
adapter depends on a CDN at runtime. `viewer-cache.json` lists all runtime files
relative to `web/app/` and can be used to pre-cache their full offline closure.

| Source NPM distribution | License | Distribution SHA-512 (hex) |
| --- | --- | --- |
| [pdfjs-dist 6.5.438](https://registry.npmjs.org/pdfjs-dist/-/pdfjs-dist-6.5.438.tgz) | Apache-2.0, with separately licensed CMaps, fonts, ICC data and fallback codecs included beside those assets | `be0f0fc35c7e0052b2e00303be1b9697970e615f1debdf14a0400da0516173bf61a970e7650aa7397a31c371c6f74ed61ce8352583af2e13fbe7a6e875d171a4` |
| [mermaid 12.4.1](https://registry.npmjs.org/mermaid/-/mermaid-12.4.1.tgz) | [MIT](mermaid-12.4.1/LICENSE); third-party notices preserved in the bundled script | `f2e08b0927a8c3e37a0ab373001e7895b3458a90b50ce3d765e39379295fbc968d528860d00f5e79b989371b38224fcec840ea985dad86fc82ce4c2498d9d3b6` |

- `pdfjs-6.5.438/`: unmodified `legacy/build/pdf.min.mjs` and
  `legacy/build/pdf.worker.min.mjs`, local CMaps, standard fonts, color data and
  no-WASM JBIG2/OpenJPEG fallbacks. The adapter passes bytes rather than a URL
  and paints a bounded, single visible page to Canvas. No annotation layer,
  actions, forms, XFA, scripting sandbox, file attachment actions or links.
  This is a visual preview, not a PDF editor, a text-selection layer or a
  complete PDF-reader replacement. Download the original for protected files.
- Mermaid: the first script in `../diagram-viewer.html` is exactly
  `package/dist/mermaid.min.js`, SHA-256
  `9b5293fd4b93ee841010d1089147c585d2a29a7f9605070d2a0d8d3c32f90820`.
  The second is `../diagram-viewer-frame.js`, retained separately for review.
  The frame is sandboxed without same-origin permission; network, navigation
  features and SVG live execution are intentionally not provided. The page
  allows just the two fixed inline script hashes, avoiding a CORS dependency
  for externally-loaded scripts in the opaque sandbox. No user content enters
  these script blocks. Source init directives/frontmatter, links or embedded
  HTML are not supported. Flowchart, sequence, state and pie were smoke-tested.
  Future changes to either script must also update its CSP hash in the frame.

Local browser smoke: `CHROMIUM_PATH=/path/to/chromium python web/tests/viewer_adapters.py`
(with Python Playwright installed). The smoke verifies bundle integrity, PDF
paging pixels and original bytes, ignored PDF link/action, typical Mermaid
types, sandbox behavior, blocked unsafe configuration and no external fetches.
