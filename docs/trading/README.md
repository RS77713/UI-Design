# Broker profile and market trading verification

The updated build was checked locally on 29 December 2026.

- 18 database and API regression tests passed, including profile isolation, commissions, original collateral release after a profile change, and profits or losses after a quote changes.
- Four Edge browser journeys passed at 320 x 640, 390 x 844, 768 x 1024 and 1440 x 900 pixels. The browser test uses controlled stock quote data so its arithmetic is reproducible.
- A separate genuine Finnhub smoke test searched AMD, obtained a dated positive USD quote, bought and sold one unit at 2:1 leverage with a $1 commission each way, and confirmed $998 cash and no open positions. It used a disposable in-memory database.
- The three local unthrottled Lighthouse runs reached 100 in all four audited categories. The individual reports and measured LCP and CLS results are included.
- Android and iOS bundles exported successfully. The private market provider credential is absent from both bundles.
- The broker profile screenshot shows example inputs, not a connected brokerage account. Futures and indices use one-dollar-per-point hypothetical contracts. Stock search is restricted to supported US listings.

Reproduce with npm test, npm run check:web, npm run audit:web and npm run build:mobile. The live provider smoke test requires the private server key and can be run with node --use-system-ca --env-file-if-exists=.env test/market-smoke.js. It creates no permanent account. The public Render deployment and independent usability results have not been repeated for this build.
