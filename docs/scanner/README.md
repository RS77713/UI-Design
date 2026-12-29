# Market scanner verification

- The stock scanner uses the same Yahoo Finance ranked-list mechanism as Stock King (most active, gainers, losers, small-cap and penny stocks). Name/ticker lookup covers supported US listings beyond the scanned list.
- Screen data refreshes every 60 seconds while visible. A browser test advances the clock by 61 seconds and asserts that a new scan request occurs. Market timestamps can reflect the last trading session.
- All 19 API/database tests and four Edge screen sizes passed. The browser test uses controlled stock-market fixture data and checks the advanced filter, quote search and simulated broker-profile trading.
- The genuine market smoke test scanned actual listed companies, opened a supported result, bought and sold one unit and checked the final account balance. It passed without a Finnhub API key.
- Android and iOS bundles exported successfully. Independent beginner testing is still outstanding.

## Live Render verification (29 December 2026)

- Release 951600e enabled the market scanner; release 29b065e reserved dashboard space while market rows load.
- Real listed-stock scan returned 50 results and AMD lookup succeeded. An actual USA Rare Earth (USAR) quote was $6.90 at the captured timestamp. At 2:1, the simulated order used $3.45 margin and $1 commission. After selling, the test account held $998 cash with no position, paid $2 fees, and recovered two orders after a fresh login.
- Final live Lighthouse scores were 100 in Performance, Accessibility, Best Practices and SEO on all three screen sizes. The tablet CLS fell from 0.237 to 0.018 after reserving the market-list layout. Earlier results are archived in pre-layout.
- Re-run the live test only with explicit permission for its synthetic account using node test/live-scanner.js --create-test-account. Run npm run audit:web -- --live --output=docs/scanner/live to regenerate the deployed audits.
