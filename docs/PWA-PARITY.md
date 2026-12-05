# Code Canvas web and Android

The website at `/app/` is a local-first browser app. It does not sync with the Android installation. This iteration uses Android v0.7.2 as the reference; it is not a build of Android running in the browser.

| Workflow | Web implementation | Boundary |
| --- | --- | --- |
| Open and organize files | Batch file picker; desktop drag/drop; library filters and directory; supported installed-browser file association is declared | No Android `PROCESS_TEXT` menu. Paste in the web app instead. Incoming system shares aren't registered because an unavailable service worker could send the POST to the site. Browser/OS file association has to be offered by the browser. |
| Text workspace | Import Unicode and GB18030, choose a fenced code block or keep the full reply, editor with line numbers, search/replace, go to line, copy, undo/redo and symbol bar | The editor does not reproduce the native editor's syntax-highlighting engine. Edited text exports as UTF-8; unedited imports can export the original bytes, including original encoding. |
| Preview | HTML and SVG (isolated); CSS-based animation and supported SVG animation; Markdown, Mermaid, CSV/TSV, JSON/JSONL, XML, YAML outline, images and PDF; read-only saved notebook outputs | User JavaScript is disabled, so HTML games requiring scripts don't run here. Markdown and YAML are bounded previews, not full Markdown/YAML processing. Notebook code never runs. Some image codecs depend on the browser. Remote content is not fetched by the document. |
| Compare and keep a copy | Read-only line comparison including final newline and trailing whitespace; swap directions; download or supported outgoing file share | Browser share support varies. Large comparisons use the same line and character limits as Android. |
| Local data and settings | IndexedDB, pinned app-shell cache, light/dark/system preferences and Coral Brush install icon | Older drafts are migrated once and a rollback copy is retained in browser storage. Clearing site data removes local drafts. The OS controls when it refreshes an installed icon. |

Checks: `node --test scripts/pwa/formats.test.cjs scripts/pwa/workbench.test.cjs`, `node scripts/check-web-library.mjs`, and `node scripts/pwa/core-browser-test.cjs` with Playwright and Chromium available. Additional adapter checks live in `web/tests`. Validate the service worker in a real same-origin browser before deployment; its cache is an application allowlist and does not contain the user's work.
