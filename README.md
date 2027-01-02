# quest-player — browser PWA for versioned location-based scavenger hunts

<!-- markdownlint-disable MD033 -->
<p align="center">
  <img src="docs/assets/wisps-lost-lanterns-readme-banner.svg" alt="Wisp's Lost Lanterns — a six-checkpoint story hunt from ZQM Labs" width="100%" />
</p>

<!-- ZQM-START -->
<p align="center">
  <strong>ZQM Labs — Z's Quests &amp; Mischief</strong><br>
  <a href="https://zqmlabs.com">zqmlabs.com</a> ·
  <a href="https://github.com/ZQM-Labs">ZQM Labs</a> ·
  <a href="https://github.com/ZQM-Computing">ZQM Computing</a>
</p>
<!-- ZQM-END -->
<!-- markdownlint-enable MD033 -->

## Purpose and scope

A static browser PWA for demonstrating versioned location-based quest content, checkpoint puzzles, hints, story variants, and local progress. The standalone demo does not establish hosted services, paid checkout, event booking, or fulfillment.

**A browser-based player for location-based scavenger hunts.** The app runs as a vanilla HTML/CSS/JavaScript PWA and presents versioned quest content, checkpoint puzzles, hint ladders, story variants, and local progress.

## Status

**Status:** Active · public source.

## Prerequisites

- A modern browser with JavaScript, service-worker, and (for GPS checkpoints) geolocation support.
- Python 3 for the documented local static-file server.
- Node.js 20 or later, npm, and Playwright Chromium for the full automated test suite; the lockfile pins Playwright 1.65.0.

## Quickstart

Run the embedded Wisp's Lost Lanterns demo locally. It does not require a backend or a paid kit.

```bash
git clone https://github.com/ZQM-Labs/quest-player.git
cd quest-player
python3 -m http.server 8080
```

Open [http://localhost:8080/?demo=1](http://localhost:8080/?demo=1).

The demo is an exploratory, self-guided browser experience. It does not reserve an event, provide a paid kit, or establish venue availability or event fulfillment. Paid kit checkout is currently unavailable; the demo finale directs interested organizers to contact ZQM Labs about possible future arrangements.

## Usage

Open the demo at [http://localhost:8080/?demo=1](http://localhost:8080/?demo=1) after starting the local server in Quickstart, or open an authorized kit link if a host provided one. Choose one of the four story/scare variants, then follow the map and stop list to each checkpoint and use the configured arrival/unlock method (QR/sign code, typed code, GPS geofence, or observation-answer fallback). Up to three progressively stronger hints are available per checkpoint, and progress is saved locally in the browser. See "How a hunt works" below for the full flow and its limitations.

## What the player includes

- Six-stop Wisp's Lost Lanterns demo format.
- Checkpoint arrival/unlock paths using QR/sign codes, typed codes, GPS geofences, and an observation-answer fallback where configured.
- Four story/scare variants: Cozy Glow, Spooky, After Dark, and Overdrive.
- Three-step hint ladders for puzzle assistance.
- Local progress persistence and a service-worker app shell intended to support offline play.
- Locale files for English, Spanish, French, German, Portuguese, Italian, and Russian. Translation coverage is experimental and incomplete; locale availability does not mean the full interface, story, puzzles, and hints are professionally translated.
- Optional backend-connected features are separate from the standalone demo. Do not infer hosted leaderboard, analytics, entitlement, or organizer-service availability from this repository alone.

The player is built with vanilla HTML, CSS, and JavaScript, with Leaflet vendored under `vendor/`. There is no application build step. The browser app can be served as static files.

## Examples / Patterns

- **Self-guided demo:** run the embedded six-stop Wisp's Lost Lanterns pack with the documented `?demo=1` query.
- **Checkpoint arrival:** use a configured QR/sign code, typed code, GPS geofence, or observation-answer fallback.
- **Puzzle assistance:** use the configured three-step hint ladder and local progress persistence.
- **Offline scenario:** test the cached app shell and demo content; remote map tiles and cross-origin resources may remain unavailable.

## How a hunt works

1. A team opens a demo or authorized kit link and enters the relevant access information.
2. The team chooses one of the four story/scare variants.
3. The map and stop list guide the team through the quest.
4. At a checkpoint, the team uses the configured arrival/unlock method and solves the puzzle. An observation fallback can provide an alternative where the pack defines one.
5. The team can request up to three progressively stronger hints.
6. Progress is saved locally. Backend synchronization, leaderboards, and other hosted behavior require the separately configured service and are not established by the local demo.

Wisp's Lost Lanterns is written as quest-pack content and loaded by the player. The embedded `DEMO_PACK` in `app.js` is a local example, not the canonical authoring location for new story content.

## Validation

The player itself has no runtime package installation step. The repository's automated test suite uses Node.js, Playwright, and Chromium.

**Prerequisites for the full test suite:** Node.js 20 or later, npm, and the Playwright Chromium browser. The lockfile pins Playwright 1.65.0, whose package metadata requires Node.js 20 or later.

```bash
npm ci
npx playwright install chromium
npm run check
npm test
npm run audit:pwa
```

- `npm run check` runs JavaScript syntax checks on the player modules.
- `npm test` runs the Node and Playwright regression suite, including pack validation, localization checks, PWA shell checks, browser startup, QR query handling, and simulated offline-play scenarios.
- `npm run audit:pwa` reports the byte footprint of files listed in the service-worker shell.

These commands describe the repository's test entry points; they are not a claim that the current commit has passed them in this environment. A browser test against a local fixture is not field validation on a particular phone, route, GPS receiver, or hosting provider.

## QR codes, access codes, and privacy

Start posters can carry `kit` and `ac` query parameters; stop signs can carry `kit`, `stop`, and `code`. The player captures the relevant values for the join/unlock flow and removes `ac` and `code` from the visible URL and current history entry using `history.replaceState`.

This reduces later exposure but does **not** prevent the initial URL from reaching the serving host, reverse proxy, HTTP request logs, QR scanner app, screenshots, browser/network history outside the current entry, or authorized API calls. Treat printed codes as private bearer material. Hosts should avoid logging or publishing query-string credentials and should use secure hosting. If a browser blocks history replacement, the original URL may remain visible.

The document declares a `no-referrer` policy. That policy is not a substitute for secure transport, careful log handling, or short-lived/revocable access codes.

## Offline behavior and limitations

The service worker precaches an app shell on a best-effort per-file basis and can serve cached same-origin assets when offline. The repository includes automated browser tests that simulate offline reload and quest completion with the embedded demo content.

Offline behavior still depends on a successful initial visit/install, the assets actually being cached, browser storage/service-worker support, and the host environment. Cross-origin resources are not intercepted by this service worker. Map tiles and other remote services may be unavailable without connectivity; the player must not be described as providing universally offline maps or GPS.

For physical use, test the exact route, devices, printed signs, GPS behavior, accessible alternatives, and recovery process before an event. GPS and QR checkpoints are game mechanics, not identity verification or secure authorization.

## Content packs and related repositories

Quest content is maintained separately from the player:

- [quest-authoring](https://github.com/ZQM-Labs/quest-authoring) — content format, authoring guidance, validator, and generator.
- [quest-packs](https://github.com/ZQM-Labs/quest-packs) — structured quest-pack content and examples.
- [organizer-toolkit](https://github.com/ZQM-Labs/organizer-toolkit) — host-facing setup and event-operation materials.
- [playtests](https://github.com/ZQM-Labs/playtests) — playtest protocols and evidence.

The player consumes JSON quest-pack content. A repository link is not proof that every pack, validator version, or organizer workflow is currently compatible; use the documented compatibility checks and validate the exact pack against the exact player version.

## Deployment

This repository is the source for the player embedded at [zqmlabs.com/games/hunt-for-wisps/play/](https://zqmlabs.com/games/hunt-for-wisps/play/). **Changes here do not deploy automatically.**

The production path is a composite build in the private `ZQM-Computing/zqm-labs` repository. That build syncs this repository at the pinned `PLAYER_SOURCE_SHA`. The documented release sequence is:

1. Merge an approved change to this repository's `main` branch.
2. Open and review a pin-bump change in the composite repository, setting `PLAYER_SOURCE_SHA` to the full 40-character commit SHA.
3. Merge the pin-bump change and verify the resulting deployment against the expected source commit.
4. Bump the `lantern-vNN` cache name in `sw.js` when player assets or behavior change.

Do not deploy this repository independently to a different Pages project or edit a copied player bundle expecting the production site to change. See [deployment instructions](docs/deployment.md) for the release procedure and prohibited alternate paths.

## Release and field-validation boundary

A successful unit test, browser regression, local demo, deployment, and field-ready paid event are different states. Before describing a release as field-ready, record the exact player commit and content-pack version, tested browser/device matrix, offline/update results, asset and language review, QR/GPS behavior, physical route safety, accessibility alternatives, and checkout-to-fulfillment evidence where applicable.

Use the [playtest protocol](https://github.com/ZQM-Labs/playtests) and keep automated test results separate from physical observations. Do not claim a paid booking, event, entitlement, successful delivery, complete localization, or safe route without the corresponding evidence.

## Repository files

- `index.html` — application shell and screens.
- `app.js` — game state, checkpoint and puzzle behavior, hints, and embedded demo pack.
- `styles.css` — layout and story/scare themes.
- `sw.js` — service-worker cache and offline fallback behavior.
- `manifest.webmanifest` — installable PWA metadata.
- `i18n/` — locale files.
- `tests/` — Node and browser regression tests.
- `docs/` — deployment and PWA documentation.

## Coordinate reference systems and spatial semantics

The player supports configured GPS/geofence arrival in addition to QR/sign codes, typed codes, and observation-answer fallbacks. Browser geolocation reports latitude, longitude, accuracy, and a timestamp; keep those fields distinct from screen/map coordinates and preserve their source semantics. Verify coordinate order and the pack's location format before interpreting a checkpoint. Browser location is device-reported and can be inaccurate or fabricated; it is not proof of presence. Published sample coordinates are not a verified route for every neighborhood or venue.

## Data provenance and licensing

Quest content is versioned and authored in [quest-packs](https://github.com/ZQM-Labs/quest-packs); the embedded `DEMO_PACK` is a local example, not the canonical authoring location. Locale availability is experimental and translation coverage is incomplete, as stated above. Treat access codes as private bearer material. Do not add real player records, precise private locations, or active access codes to public fixtures. Repository code is MIT-licensed; Leaflet and other vendored/third-party assets retain their own licenses.

## Performance and operational limits

The player has no application build step and serves static files. The service worker precaches an app shell on a best-effort per-file basis; offline behavior depends on a successful initial visit, assets actually cached, browser storage/service-worker support, and the host environment. Cross-origin resources and remote map tiles may remain unavailable offline. Automated browser tests do not establish behavior on every phone, route, GPS receiver, browser, or hosting provider.

## Security

The existing QR/access-code privacy warning remains critical: removing query parameters from the visible URL/history does not prevent the initial request from reaching host, proxy, or HTTP logs, scanner apps, screenshots, or authorized API calls. Treat printed codes as private bearer material, avoid logging query-string credentials, use secure hosting, and prefer short-lived/revocable codes. Client-side geofence and puzzle state must not authorize paid content, entitlements, prizes, or durable leaderboard updates; validate protected actions server-side. The standalone demo does not prove backend-connected services are available.

## Relationships

- **Content format and authoring:** [quest-authoring](https://github.com/ZQM-Labs/quest-authoring) defines the pack specification and validator; [quest-packs](https://github.com/ZQM-Labs/quest-packs) stores public samples and release editions.
- **Organizer operations:** [organizer-toolkit](https://github.com/ZQM-Labs/organizer-toolkit) documents QR-kit preparation, print safety, and event-day procedures.
- **Field evidence:** [playtests](https://github.com/ZQM-Labs/playtests) records version-specific device and venue tests; CI or the browser demo alone does not replace that evidence.
- **Backend patterns:** [PocketBase cookbook](https://github.com/ZQM-Labs/pocketbase-cookbook) and [Stripe cookbook](https://github.com/ZQM-Labs/stripe-cookbook) document separate backend/payment patterns; this local demo does not establish their deployment or integration.

## Maintenance

Maintained independently by ZQM Labs. The app is vanilla HTML/CSS/JavaScript with no build step; package metadata requires Node.js 18+, while the documented test prerequisites and CI runtime are Node.js 20+ / Node.js 24 respectively, with Playwright 1.65.0 pinned by the lockfile. Recheck browser-test and service-worker behavior when changing player code, quest-pack contracts, or vendored assets. Keep release/field-validation status separate from passing automated tests.

## Contributing

Read the repository's contribution and security guidance before proposing changes. For defects, include reproduction steps, browser/device, expected behavior, observed behavior, and the exact commit. Do not publish credentials, private kit codes, or sensitive route information in issues.

## License

MIT — see [LICENSE](LICENSE).

---

*Play more. Plan less.*
