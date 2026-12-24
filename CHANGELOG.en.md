# Antigravity Context Changelog

[简体中文](CHANGELOG.md) · **English**

- **Plugin ID**: `antigravity-context` (Display name: `Antigravity Context`)
- **Current Version**: `1.0.14` (forked from the open-source `antigrative-dashboard` / `antigravity-pulse` `0.8.20` baseline)
- **Updated**: `2026-12-24`

---

## v1.0.14 (`2026-12-24`)

- **Follow Native Antigravity Language Switching**:
  - Removed the standalone `#locale` button and `mountLanguagePicker` menu from the usage modal header in [compat/usage-ui.cjs](compat/usage-ui.cjs);
  - Removed `localStorage('ag-pulse-language')` and `preferences.language` overrides in [compat/inline-widget.cjs](compat/inline-widget.cjs) (preserving `usageGuideDismissed`) and switched to live `MutationObserver` tracking of `document.documentElement.lang` (`en` / `zh-CN` / `zh-TW`, falling back to `en`) so both the inline strip and open usage modal update immediately when Antigravity changes language;
  - Added Simplified/Traditional Chinese fallback selectors for `Message input` and `Select Model` aria labels.

---

## v1.0.13 (`2026-12-21`)

- **Improve Custom Dark/Light Theme Synchronization**:
  - Added `#rgba` / `#rrggbbaa` alpha-hex compositing in `parseRgba` inside [compat/theme.cjs](compat/theme.cjs) so translucent custom theme borders (e.g. `#a9bee080`, `#32243f88`) render accurately instead of falling back to neutral gray;
  - Updated `success`, `warning`, and `danger` tokens to read host custom theme CSS variables (`--success`, `--warning`, `--error`, `--destructive`) while maintaining `>= 4.5:1` contrast readability guards;
  - Added `data-agy-theme` to the `MutationObserver` attribute filter for instant custom-theme switching.

---

## v1.0.12 (`2026-11-21`)

- **Fix Infinite Retry Loop & Misleading Copy on Oversized Conversations (#1)**:
  - Preserved background `collection` failure details and introduced `retryable` state tracking in [background-statistics.mjs](sidecars/panel/background-statistics.mjs) and [store.mjs](sidecars/panel/store.mjs): permanent failures (`budget-exceeded`, `unsupported-runtime`, `disk-budget`) and 3 consecutive failures on an unchanged revision now halt automatic polling retries until the conversation changes or the user triggers a manual force refresh;
  - Updated [background-worker.mjs](sidecars/panel/background-worker.mjs) to restart cleanly when a conversation grows mid-acquisition (`steps > expected`, up to 3 revisions) and report `code: 'budget-exceeded'` accurately on budget failures;
  - Added localized `collectionBackgroundHalted` copy in [i18n.cjs](compat/i18n.cjs) and [inline-widget.cjs](compat/inline-widget.cjs) so paused states no longer claim background collection will retry automatically.
- **Configurable Foreground Collection Budget (`8`–`64 MiB`)**: Kept the safe `8 MiB` default while allowing optional tuning via `settings.json` (`collectionBudgetMb`) or `ANTIGRAVITY_CONTEXT_BUDGET_MB` in [client.mjs](sidecars/panel/client.mjs) and [main.mjs](sidecars/panel/main.mjs).
- **Antigravity `2.33.0+` Compatibility & Launch Flag Docs (#2)**: Updated [README.md](README.md) and [README.en.md](README.en.md) with `2.33.0+` `--remote-debugging-port=0` launch instructions (Windows / macOS / Linux), `2.34.0+` credential notes, and `collectionBudgetMb` configuration.

---

## v1.0.11 (`2026-11-21`)

- **Support Host-Injected Credentials in Antigravity `2.34.0+`**: Added and exported `serverFromEnv()` in [client.mjs](sidecars/panel/client.mjs) to consume `ANTIGRAVITY_LS_ADDRESS` and the scoped `ANTIGRAVITY_CSRF_TOKEN` injected by the host when `language_server` omits `--csrf_token` from its CLI args; enforces strict loopback HTTP (`127.0.0.1` / `localhost` / `[::1]`) and token validation, preserves legacy `--csrf_token` discovery, prevents cross-generation port mismatches, and disambiguates multiple instances.
- **Sidecar Keep-Alive & Diagnostics Without CDP**: Enabled `integration.start({ keepAlive: true })` in [main.mjs](sidecars/panel/main.mjs) so the sidecar stays alive when Antigravity `2.33.0+` launches without `--remote-debugging-port=0` instead of cycling every 60s; refined `cdp-port-missing` health reporting in [runtime-ui.mjs](compat/runtime-ui.mjs).

---

## v1.0.10 (`2026-11-18`)

- **Preserve Custom Theme & Survive Consecutive Dual Restarts**: Switched in-place modal parking to per-property layout styling and handed over host `theme` and `--pulse-font` cleanly; added a `15s` post-reload grace window and fixed `lastConversation` initialization so consecutive host/sidecar restarts never close the open usage modal or drop custom colors.
- **Zero-Flicker Seamless Handover**: Bypassed `#update-menu` `@starting-style` pop-in transitions on parking and swap, restored `#version-tag` and `usageGuideDismissed` on frame 1 (eliminating the brief flash of the dismissed usage intro banner), preserved modal scroll position, date range, and model filters, and kept the `reloaded` state sticky across a second restart.
- **Calm, Single-Source Update Popover Copy**: Pinned the popover header permanently to **"Plugin update"**, kept action button labels steady during checks/installs, simplified progress labels to **Downloading… / Installing…**, and consolidated all dynamic status, completion, and error messages into the single bottom-left feedback line.
- **Loopback-Only Local Update Source for Development**: Added optional `AG_PULSE_UPDATE_ORIGIN` / `settings.json` (`updateOrigin`) support in [update-worker.py](compat/update-worker.py) strictly restricted to `127.0.0.1` / `localhost` with an explicit port (disabled by default, leaving production GitHub HTTPS validation unchanged).

---

## v1.0.9 (`2026-11-18`)

- **Seamless In-Place Modal Swap Across Update Reload (Zero Close/Reopen Flicker)**: When an update triggers a reload while the usage modal (and update popover) is open, the outgoing instance parks the modal safely in-place instead of tearing it down during the 1–2s sidecar restart gap, and the incoming instance swaps in the new modal DOM in the exact same synchronous frame (still allowing manual close/cancel at any time).
- **Compact Success State Inside Update Popover**: Removed the extra full-width banner inside the usage modal and now surfaces the green **"Update complete; reloaded"** / **"Now running latest version"** status directly inside the top-right update popover (`#update-menu`).

---

## v1.0.8 (`2026-11-18`)

- **Preserve Usage Modal & Show Success Notice Across Update Reload**: When updating from inside the usage analytics modal, the newly loaded plugin automatically reopens the modal instead of letting it vanish mid-reload, displaying a dismissible top banner (**"Update complete — plugin reloaded automatically · Now running vX.Y.Z"** across `en` / `zh-CN` / `zh-TW`); if the modal was closed before reload, it stays closed.
- **Crisp SVG Context Progress Ring**: Replaced the CSS `conic-gradient + mask` ring (`#context-ring`) with a dual-circle SVG gauge (`15px × 15px`, `overflow: visible`, `r="5.6"`, `stroke-width: 2.7`, `pathLength="100"`), eliminating both the 12 o'clock seam notch and rectangular viewport clipping while preserving the original outer diameter and stroke weight.
- **Seamless Session Snapshot Handover & Cold-Start Skeleton**: Preserves real inline metrics across reloads via `window.__agPulseHandover` and a 10-minute `sessionStorage` LRU snapshot (keeping prior values on transient offline states, and showing a quiet 3-pill skeleton only on true snapshot-less cold starts).
- **Frameless Transparent-Canvas Logo**: Redesigned [logo.svg](assets/logo.svg) without the dark square tile into layered blue/indigo window cards with a white `tok/s` pulse waveform and segmented context bar for crisp contrast on both Light and Dark themes.

---

## v1.0.7 (`2026-11-18`)

- **Native Context Breakdown & Three-Tier Fallback**: Added read-only SQLite protobuf reader [context-breakdown.mjs](sidecars/panel/context-breakdown.mjs) to decode host `contextWindowMetadata.breakdown` into **Core prompt & tool defs**, **Rules, skills & MCP**, **Tool calls & results**, and **Chat & thinking** aligned cleanly to active window tokens, with compaction-pending detection and smooth fallback to transcript estimation or a solid usage bar when native breakdown is unavailable.
- **Row Hover Highlighting & Popover Polish**: Hovering any breakdown row highlights the row pill, focuses the matching segment in the progress bar, and swaps the single-line bottom explanation in place without recalculating popover geometry (eliminating bottom-edge flicker); unified new and historical sessions to always show 4 rows, tightened bottom card spacing, and removed redundant `tok/s` calculation footnotes.
- **Seamless Auto-Reload After Update**: Automatically enters `reloading` and falls back to `scheduleReload(800)` right after verified package commit, removing the redundant reload button and clearing the update notification dot immediately.
- **Documentation & Real Light/Dark Screenshots**: Updated [README.md](README.md) and [README.en.md](README.en.md) with refreshed Light/Dark screenshots captured directly from rendered UI components.

---

## v1.0.6 (`2026-11-16`)

- **Usage Modal Header/Footer Cleanup & Version Pill**: Added a monospace current-version tag next to the usage modal title, removed redundant "Local Antigravity" and bottom-right storage/import status copy, unified the language toggle button to match the transparent toolbar style (highlighting only on hover/press/open), and moved initial dialog focus off the language button onto `.page` so its tooltip no longer pops up on open.
- **Continuous Progress & Clean Reopen Reset**: Improved in-flight progress bar interpolation to advance smoothly per active item instead of stalling at a fixed `78%` ceiling, immediately engaged `250ms` polling when opening into an active sync, and reset progress animations/stale sync flags across `close()` and `open()` so reopening never replays completed progress.
- **Instant Refresh Unlock & Synthetic Hover Suppression**: Removed the `600ms` post-sync turn-completion lock and decoupled the `250ms` inline press indicator delay from `onRefresh()` so `#refresh` unlocks immediately upon completion; suppressed Chromium synthetic `pointerleave`/`pointerenter` bursts across `disabled` transitions so stationary pointers neither re-trigger the "Refresh" tooltip nor keep a sticky hover fill until real movement.

---

## v1.0.5 (`2026-11-16`)

- **Smart Background Sync on Open & Refresh**: Unified opening the usage modal and clicking manual refresh behind `syncSmart()`—automatically running a full historical import before a backfill checkpoint exists, and fast incremental verification thereafter.
- **Flush Top-Edge Real Progress Bar & Continuous Refresh Spin**: Added a 60fps `requestAnimationFrame` theme-accented progress bar flush with the top edge of the usage modal card, kept the refresh icon spinning until sync genuinely finishes, removed technical "full/incremental" labels and the `Asia/Shanghai · ` prefix in favor of clean `Importing data…` / `Local only` copy.
- **Eliminate Permanent False Alerts & Progress Flicker**: Separated historical `partialRequests` from real unreadable-file/persistence errors so healthy ledgers no longer show a permanent warning banner, suppressed `summaryStale` live-write flashes during chat polling, and removed the redundant activity subtitle.
- **Performance & First-Load Improvements**: Added stat-validated per-file JSON ledger caching in `UsageLedger.summary()`, added a fast-path in inline `mount()` to skip redundant full-DOM composer scans, bypassed the `1800ms` summary cooldown for unseen conversation IDs, and auto-detected the host OS timezone for daily buckets.

---

## v1.0.4 (`2026-11-16`)

- **Always Re-Check Latest on Opening Update Popover**: Clicking the top-right update button now triggers a fresh GitHub check even when an older update notice was already cached.
- **Automatic Cleanup of Update Backups**: After a committed installation succeeds, `compat/update-worker.py` now automatically removes `updates/backup-*` directories in addition to the downloaded zip and staging transaction directory.
- **Light & Dark Theme Screenshots**: Added crisp Light and Dark mode screenshots across all 5 views (inline bar, context breakdown, token popover, usage modal, and update popover) in [README.md](README.md) and [README.en.md](README.en.md).

---

## v1.0.3 (`2026-11-16`)

- **Restore 6-Hour Auto-Check Schedule**: Restored the silent background update check interval to startup + every 6 hours and removed the extra check on opening the usage modal.
- **Themed Hover Tooltips in Usage Modal**: Replaced browser-native `title` tooltips on the top-right action buttons (`Language`, `Check for updates`, `Refresh`, `Close`) and summary metric cards with custom tooltips synced to the host theme and font tokens.
- **Cleaner Plugin Overview Layout & Manifest Metadata**: Replaced oversized external badge images in `README` with clean inline version/license links and completed `displayName`, `author`, `license`, and repository fields in `plugin.json`.

---

## v1.0.2 (`2026-11-16`)

- **Faster Auto-Update Detection**: Shortened the background silent check interval from 6 hours to 30 minutes and triggered a silent update check whenever the usage modal opens so the red-dot indicator appears promptly.
- **Cleaner Update Modal Notes & Footer**: Stripped raw Markdown syntax and `**Full Changelog**` links from release notes in the update modal, and removed the "Settings & history preserved" footer text.
- **GitHub Release Notes Automation**: Updated the release workflow to extract matching version entries directly from `CHANGELOG.md`.

---

## v1.0.1 (`2026-11-16`)

- **Compact Inline Speed Chip**: Hid the turns and steps prefix (`#rounds`) before `tok/s` on the inline composer bar, keeping only `tok/s` visible (turns & steps remain inside the hover details card).

---

## v1.0.0 (`2026-11-16`)

- **Auto Update Check & Online Install in Usage Modal**: Re-enabled `AppUpdater` in [main.mjs](sidecars/panel/main.mjs) with silent startup and 6-hour periodic GitHub Releases checks; added a top-right update button in the usage analytics modal with a red-dot notification badge, release notes, download progress bar, SHA-256 verified online install, and plugin reload; updated [update-worker.py](compat/update-worker.py) for `antigravity-context-{version}.zip` and added `.github/workflows/release.yml`.
- **Unified Plugin ID to `antigravity-context`**: Updated `plugin.json`, `sidecars/panel/package.json`, `main.mjs`, `history.mjs`, `compat/platform.mjs`, `compat/ipc-host.cjs`, `compat/update-worker.py`, `updater.mjs`, and unit tests to `antigravity-context` so users can clone directly into `~/.gemini/config/plugins/antigravity-context`.
- **Removed Right-Pane Auxiliary Dashboard**: Set `has_web_ui: false` and removed `ui_config` in `sidecars/panel/sidecar.json`; deleted right-pane frontend assets (`index.html`, `styles.css`, `app.js`, `panel-source.mjs`, `toolbar-preview.html`, `sdk.mjs` and their tests) and updated [main.mjs](sidecars/panel/main.mjs) to run purely as a headless background collector and inline CDP injector.
- **Branding & Versioning**: Renamed display name to **Antigravity Context**, bumped version to `1.0.0` across manifests, and redesigned [logo.svg](assets/logo.svg) with a segmented context-ring and pulse motif.
- **Open-Source Release Cleanup**: Removed unused `compat/update-ui.cjs`, added [LICENSE](LICENSE) (MIT with upstream attribution), bilingual [README.md](README.md) / [README.en.md](README.en.md), [.gitignore](.gitignore), and [LONG_CONVERSATIONS.md](docs/LONG_CONVERSATIONS.md), and replaced dead 404 upstream URLs and local machine paths.

---

## Prior Self-Maintained Iterations (`2026-11-14`)

### 1. Heatmap Simplification & Unified Date Filters
Files: [usage-ui.cjs](compat/usage-ui.cjs), [custom-ui.test.mjs](sidecars/panel/tests/custom-ui.test.mjs)

- **Streamlined Activity Heatmap**: Removed the weekly heatmap toggle (`#heat-controls`) and weekly grid view, keeping the yearly daily contribution heatmap and year selector (`#year`).
- **Streamlined Model Breakdown**: Removed the `By Model | By Composition` toggle (`#chart-mode-controls`), keeping the 9-column model breakdown table (Model, Share, Total, Uncached, Cache read, Cache write, Output, Requests, Hit rate).
- **Unified Segmented Filter (`#date-filter`)**: Added `Last 7 days` (`7d`), `Last 30 days` (`30d`), `YYYY-MM ▾` (`month`), `{year}` (`year`), and `Custom ▾` (`custom`) with an active range badge (`#range-display`).
- **Cross-Linked Drilldown**: Linked year selector `#year`, heatmap month headers/day cells, bar chart columns, and the model breakdown table.

### 2. Host Visual Integration & Cleanup
Files: [theme.cjs](compat/theme.cjs), [main.mjs](sidecars/panel/main.mjs), [inline-widget.cjs](compat/inline-widget.cjs), [i18n.cjs](compat/i18n.cjs)

- **Host Theme & Font Sync**: Adopted Antigravity `--background`, `--card`, `--foreground`, `--primary`, `--card-border`, `--secondary`, `--editor-font-family`, and `theme-light`/`theme-dark` classes; removed hardcoded `Microsoft YaHei`.
- **Disabled Self-Updater**: Passed `updater: null` to `RuntimeUi` and omitted `__agPulseUpdateFactory`.
- **UI Cleanup**: Removed quota-group UI blocks (`quota-group` / `quota-overview` / `five-details` / `week-details`) and the context-popover language switcher while retaining `zh-CN` / `en` / `zh-TW` switching in the usage modal.
- **Empty-Chat & Context Details**: Displayed `0` / `0%` on empty new conversations, responsive `compact -> tight -> icons-only` collapse on narrow composers, and segmented context bars (`ctx-seg-sys` / `ctx-seg-tools` / `ctx-seg-msg` / `ctx-seg-other`).

### 3. Metrics, Context & Transcript Calibration
Files: [metrics.mjs](sidecars/panel/metrics.mjs), [context.mjs](sidecars/panel/context.mjs), [usage.mjs](sidecars/panel/usage.mjs), [transcript.mjs](sidecars/panel/transcript.mjs)

- **Usage Ledger Calibration**: Bucketed by request time (falling back to planner timestamp), deduplicated across conversations, counted thinking tokens once, weighted cache hit rate by input tokens (excluding cache writes from hits), and isolated IDE vs desktop ledgers.
- **Context Occupancy & Capacity Calibration**: Used the latest request snapshot rather than cumulative usage, prioritized server-reported actual usage over `estimatedTokensUsed`, and normalized Antigravity 2.x/4.x model aliases.
- **Transcript Breakdown Parsing**: Excluded pre-compaction history, handled undo/revisions via explicit step indexes, and avoided reading or retaining tool arguments or media payloads.

---

### Verification Reference
```bash
node --check sidecars/panel/main.mjs
node --test sidecars/panel/tests/custom-ui.test.mjs sidecars/panel/tests/runtime-ui.test.mjs sidecars/panel/tests/startup.test.mjs sidecars/panel/tests/usage.test.mjs sidecars/panel/tests/i18n.test.mjs sidecars/panel/tests/context.test.mjs sidecars/panel/tests/transcript.test.mjs
```
> Note: `sidecars/panel/tests/entry-usage.test.mjs` includes an IDE entrypoint check (`ide/main.mjs`) that only runs when the IDE package is present alongside the desktop plugin; on Windows, 1 Unix socket probe test in `platform.test.mjs` is skipped.
