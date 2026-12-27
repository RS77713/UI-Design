# StockStart Personal testing

Run `npm test` for the HTTP and database integration tests. Run `npm run check:web` in a Windows environment with Edge for isolated browser sessions. Run `npm run audit:web` for local Lighthouse reports. These local tests use disposable databases.

The dated evidence in `live/` is from https://stockstart-app-rhut.onrender.com on 27 December 2026. The deployed code was commit `2da5856` on `stockstart-fullstack`. The current report uses these live images and measurements. The earlier local comparison remains in `measurements.json` and `figures/`.

Open the three Lighthouse HTML files locally to inspect individual diagnostics. Each audit used a separate guest navigation on the public homepage, Edge in headless mode, scale factor 1 and no added throttling. The 390 and 768 pixel runs used mobile emulation. The 1440 pixel run used desktop emulation.

`journey.json` records a separate automated account walkthrough. All amounts are simulated USD. Recorded times are UTC. The owner pilot is separate from this automation and the independent study outlined in USABILITY.md.

`lessons.json` contains a separate guest check of opt-in and withdrawal on the live service. Run `node test/live-lessons.js` to repeat it. The account walkthrough requires explicit opt-in and creates one synthetic account per run. See the project README for details.

See [owner pilot notes](live/owner-pilot.md) for what the project owner demonstrated during the remote session.

See [simulator evidence](simulators/README.md) for the later cross-browser tests. The timestamps in the JSON files use UTC. Local dates in the report use Riga time.
