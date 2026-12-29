# Market scanner verification

- The stock scanner uses the same Yahoo Finance ranked-list mechanism as Stock King (most active, gainers, losers, small-cap and penny stocks). Name/ticker lookup covers supported US listings beyond the scanned list.
- Screen data refreshes every 60 seconds while visible. A browser test advances the clock by 61 seconds and asserts that a new scan request occurs. Market timestamps can reflect the last trading session.
- All 19 API/database tests and four Edge screen sizes passed. The browser test uses controlled stock-market fixture data and checks the advanced filter, quote search and simulated broker-profile trading.
- The genuine market smoke test scanned actual listed companies, opened a supported result, bought and sold one unit and checked the final account balance. It passed without a Finnhub API key.
- Android and iOS bundles exported successfully. Independent beginner testing is still outstanding.
