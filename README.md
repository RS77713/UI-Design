# StockStart Personal

A practice account starts with $1,000 in simulated funds. Market instruments use dated provider quotes and historical candles. Offline examples use fixed practice prices and illustrative candles. Buy and sell orders default to a $1 simulated commission and 1:1 leverage. In Profile configure a broker name and independent leverage, commission per order/unit and percentage for stocks, futures and indices. Leverage affects margin and the full position exposure. Discover includes movement filters and sorting, and Trading calculators explore hypothetical profit/loss and splits. There are no deposits, broker connections or real orders.

## Copyright and permission

Copyright © 2026 Edgars Mihailovskis. All rights reserved. StockStart's original application code, design and assets are proprietary. Unauthorized reuse, copying, distribution or sale of this release is prohibited. Access to the authorized live educational demonstration is permitted. See [LICENSE](LICENSE) for the full notice. Third-party dependencies and earlier releases retain their applicable licenses.

## Run locally

Use Node.js 24.7 or a newer 24.x release. From the project root run `npm ci` once and then `npm start`. On Windows you can also double-click **Start StockStart.cmd**. Wait for the ready message and open **http://127.0.0.1:4400/** in the browser. Keep the terminal open. Stop with Ctrl+C. Run only one local server against the embedded database. Use this exact address, including 127.0.0.1, for the origin check.

Open Discover to browse as a guest. Create a test account with a sample email address and a unique password of 12–128 characters. There is no password recovery or verification mail. Select NVIDIA, add it to the watchlist, and practise buying two shares. Look for $759 cash, $240 in holdings and $1 in commission. Sell one share to see $878 in cash, $120 in holdings and $2 cumulative commissions. From the company page save a $130 price target. In Profile configure 2:1 stocks, 5:1 futures and 10:1 indices, then verify the commission and margin preview. Changes apply to new orders and never change reserved collateral on existing positions. Check Alerts, pause it and sign out. Sign in again to check that the holding remains.

## Market prices and simulated leverage

Discover runs a server-side Yahoo Finance scanner with most-active, gainers, losers and small-cap lists. Market search finds supported US listings by ticker or name. Scan results, watchlists, instrument details, positions and alerts refresh every 60 seconds while their screens are visible; the quoted timestamp remains visible. Market data can be delayed or show the last closed session. The market-priced and fixed example versions use distinct instruments, so their positions cannot mix. Market orders are revalidated against the server quote and the reviewed profile version. If data is unavailable, the last saved value is marked and new orders are blocked. A stock is valued at the dated quote.

The practice futures and index contracts use one dollar per point. Positions are long-only. Initial margin equals the gross trade value divided by leverage, rounded up to cents. Selling releases allocated margin plus the change in notional value and deducts broker commission. Equity includes available cash, reserved margin and unrealised profit or loss. The simulation permits negative cash following a loss but does not model forced liquidation, financing charges, contract expiry, or real brokerage execution.

## Price analysis and learning guide

Open a market instrument from Discover to use interactive OHLC candles, Heikin-Ashi, OHLC bars, line or area charts. Choose a history range and candle interval, adjust the price scale, zoom and pan, and add up to 30 technical studies. Real historical market candles and volume are fetched from Yahoo Finance and checked every minute. The fixed offline examples are marked as illustrative and have no genuine volume.

Sign in to save chart style, range, interval, scale, grid and indicator parameters to your account. Horizontal price levels are saved for individual instruments. Clear chart removes all studies and the current instrument's levels; reset layout restores the default display. The website uses the Apache-2.0-licensed TradingView Lightweight Charts library with attribution. The native app uses the same chart data and calculations.

The portfolio displays each position's unrealised P/L in dollars and percentage of entry notional, with a separate return on margin for leveraged positions. Account net return includes paid commissions. Information buttons open contextual explanations of account values, trading, charts and indicators. The Trading guide includes practical tips and explanations of the 30 technical studies. Strategies has 30 structured exercises, with precise entry and exit functions, study parameters, examples, limitations, and chart presets. The chart evaluates historical triggers on completed candidate candles and draws markers for them. The selected strategy is stored alongside chart settings.

The Strategies page also includes an interactive calculator. Search one strategy or combine up to five, select a ticker and use AND/OR entry and exit conditions, capital allocation and commission settings. It displays the selected technical studies, combined historical signals, simulated next-candle fills and account performance. Signed-in users can save the calculator settings.

The home dashboard and portfolio display account value history with day, week, month and all-time ranges. The database records observed account values at minute resolution while the app is in use, and history uses the recorded values and the starting practice balance. It does not reconstruct market valuations before tracking began.

## Deploy on Render

The full-stack app lives at the root of branch `stockstart-fullstack` in `RS77713/UI-Design`. The existing static site can continue running on `main`.

1. Create a dedicated Render Postgres database and a Node Web Service in the same region and workspace. Select `stockstart-fullstack` in the Web Service and leave the root directory blank.
2. Set the build command to `npm ci --omit=dev` and the start command to `npm start`. The Node version range is in `package.json`.
3. Set `NODE_ENV=production` and set `DATABASE_URL` privately in Render to the database's Internal Database URL. Never commit it. On Render the server always listens on `0.0.0.0` using the assigned `PORT`. No manual HOST or PORT is needed. Leave `APP_ORIGIN` unset to use `RENDER_EXTERNAL_URL` unless using a custom HTTPS domain. For an HTTP health check use `/healthz`, which also tests database connectivity.
4. Deploy. The app creates or migrates its tables on startup. Earlier purchase records keep their zero commission. Visit the new public URL, register a practice account, buy two NVIDIA shares, sign out, then sign in again to check that both shares, $759 cash and the $1 commission remain.

See [Render Postgres connections](https://render.com/docs/postgresql-creating-connecting) and [Web Services](https://render.com/docs/web-services).

## Configuration

The optional .env file follows .env.example. Keep it and data/ private. Local PGlite stores files in data/postgres. Keep one service instance while request limits use memory. Review production network settings, retention, backups and account recovery before inviting users.

Frankfurter supplies a dated USD to EUR reference. Yahoo Finance supplies the scanner and market quotes without a key. FINNHUB_API_KEY is an optional server-side fallback for supported US searches and quotes and supplemental fundamentals. Keep it on the server. The six original examples remain in a separate offline practice section with fixed demo prices. Futures and indices use illustrative contracts with a one-dollar point value, without expiry, funding or automatic liquidation. Never put secrets in client variables. SESSION_MINUTES defaults to 60. Users can change lesson storage at any time using Cookie preferences.

## Clients and verification

The website uses server-rendered HTML with small JavaScript enhancements. The Expo client uses the same server API. To develop for a phone, set EXPO_PUBLIC_API_URL to the reachable HTTPS origin of your backend, then run npm run mobile. The default development hosts target an Android emulator or iOS simulator. Bundling is separate from testing on hardware.

- npm test runs HTTP, database and persistence checks with disposable data.
- npm run check:web runs the Edge walkthrough at four viewport sizes. Add -- --preview to refresh the public sharing image.
- npm run audit:web measures three guest sessions and saves HTML reports in tmp and a summary in docs. Internet access is needed for the real currency service.
- npm run audit:web -- --live repeats the Lighthouse measurements on the public Render home page. To audit Strategies separately, use npm run audit:web -- --live --path=/strategies --output=docs/calculator/live/strategies. It replaces the three HTML audits and measurements in docs/live. Archive previous evidence before repeating a run.
- node test/live.js --create-test-account runs the public Edge journey. Each run creates a persistent synthetic account and two simulated orders on the deployed site. Use it only with permission to test this deployment. The test generates its own credentials in memory, signs out at the end and saves screenshots and a summary without credentials in docs/live. It does not erase the test account.
- npm run build:mobile exports the Android and iOS bundles. No installable packages are supplied.
- For the illustrated PDF use Python with ReportLab, Windows Segoe UI fonts and the saved figures. Run `python docs/build_report.py` from the project root. The report describes the original local test runs. Update the narrative if you replace the measurements or screenshots.

See docs/USABILITY.md for the participant protocol. Do not mix participant observations with automated test results.

The scanner is based on provider-ranked lists of up to 50 stocks per run, with price, movement, volume, market cap, P/E and available sector/country data. It is not a full-market simultaneous scan. Name and ticker search covers supported listings beyond the current scan.
